const colors = ['#f5d54d', '#238665', '#397ca1', '#df6339', '#b486d1'];
const range = (min, max) => min + Math.random() * (max - min);
// Layers inspired by the Realistic Look preset at https://confetti.js.org/#realistic.
const launchBands = [
  { slots: 5, spread: 26, speed: 1.46, drag: .978, scale: .92 },
  { slots: 4, spread: 60, speed: 1.12, drag: .982, scale: 1 },
  { slots: 7, spread: 100, speed: .9, drag: .971, scale: .76 },
  { slots: 2, spread: 120, speed: .62, drag: .975, scale: 1.2 },
  { slots: 2, spread: 120, speed: 1.31, drag: .98, scale: 1 },
];
const MAX_FLOOR_PIECES = 150;
let field;
let frame;

export function clearConfetti() {
  cancelAnimationFrame(frame);
  frame = undefined;
  field?.canvas.remove();
  field = undefined;
}

function createField() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;
  canvas.className = 'confetti-layer';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { width: '100%', height: '100%' });
  document.body.append(canvas);
  return { canvas, context, nav: document.getElementById('nav'), pieces: [], floor: [] };
}

function resizeField() {
  const { canvas, context } = field;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  if (width === field.width && height === field.height && scale === field.scale) return;
  Object.assign(field, { width, height, scale });
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
}

function launch(origin, index, pileDepth) {
  const { width, height } = field;
  let slot = index % 20;
  const band = launchBands.find(({ slots }) => (slot -= slots) < 0);
  const x = origin ? origin.x : width / 2 + range(-width * .07, width * .07);
  const y = origin ? origin.y : height * range(.64, .70);
  const sideways = origin ? Math.max(-28, Math.min(28, (width / 2 - x) / width * 70)) : 0;
  const angle = (sideways + range(-band.spread / 2, band.spread / 2)) * Math.PI / 180;
  const speed = (origin ? range(265, 440) : range(460, 750)) * band.speed;
  const size = (origin ? range(9, 13) : range(12, 18)) * band.scale;
  return {
    x, y, size, vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed * .78,
    drag: band.drag, gravity: range(830, 1140), terminal: range(255, 430),
    rotation: range(-Math.PI, Math.PI), spin: range(-5, 5),
    phase: range(0, Math.PI * 2), flutter: range(20, 65), tumble: range(6, 14),
    depth: size * .58 + range(1, origin ? pileDepth : 24),
    color: colors[index % colors.length], round: index % 3 === 0,
    mini: Boolean(origin), age: 0,
  };
}

function paint(piece, x, y, settled) {
  const { context } = field;
  context.save();
  context.translate(x, y);
  context.rotate(piece.rotation);
  context.scale(settled ? 1 : .22 + .78 * Math.abs(Math.cos(piece.phase + piece.age * piece.tumble)), 1);
  context.fillStyle = piece.color;
  const half = piece.size / 2;
  if (piece.round) {
    context.beginPath();
    context.arc(0, 0, half, 0, Math.PI * 2);
    context.fill();
  } else {
    context.fillRect(-half, -half * .56, piece.size, piece.size * .56);
  }
  context.restore();
}

function draw(now) {
  frame = undefined;
  resizeField();
  const { width, height, context, floor, pieces } = field;
  const navTop = field.nav?.getBoundingClientRect().top;
  const landingLine = navTop > height / 2 && navTop < height ? navTop : height;
  const dt = Math.min(.035, (now - (field.lastFrame ?? now)) / 1000);
  field.lastFrame = now;
  context.clearRect(0, 0, width, height);

  field.pieces = pieces.filter(piece => {
    piece.age += dt;
    if (piece.landedAt === undefined) {
      piece.vx *= piece.drag ** (dt * 60);
      piece.vy = Math.min(piece.terminal, piece.vy + piece.gravity * dt);
      piece.x += (piece.vx + Math.sin(piece.phase + piece.age * 8) * piece.flutter) * dt;
      piece.y += piece.vy * dt;
      piece.rotation += piece.spin * dt;
      if (piece.y >= landingLine - piece.depth && piece.vy > 0) {
        if (piece.x < 0 || piece.x > width) return false;
        if (piece.mini) {
          floor.push({ ...piece, fraction: piece.x / width, landedAt: now });
          if (floor.length > MAX_FLOOR_PIECES) floor.shift();
          return false;
        }
        piece.landedAt = piece.age;
      }
    }
    const settled = piece.landedAt !== undefined;
    if (settled) context.globalAlpha = Math.max(0, 1 - (piece.age - piece.landedAt - 2) / .65);
    if (context.globalAlpha === 0) {
      context.globalAlpha = 1;
      return false;
    }
    paint(piece, piece.x, settled ? landingLine - piece.depth : piece.y, settled);
    context.globalAlpha = 1;
    return true;
  });
  field.floor = floor.filter(piece => {
    const elapsed = now - piece.landedAt;
    if (elapsed >= 3800) return false;
    context.globalAlpha = Math.min(1, (3800 - elapsed) / 800);
    paint(piece, piece.fraction * width, landingLine - piece.depth, true);
    context.globalAlpha = 1;
    return true;
  });
  if (field.pieces.length || field.floor.length) {
    frame = requestAnimationFrame(draw);
  } else {
    clearConfetti();
  }
}

export function celebrate(origin) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  field ??= createField();
  if (!field) return;
  resizeField();
  if (!origin) field.pieces = field.pieces.filter(piece => piece.mini);
  const pileDepth = Math.min(28, 6 + Math.floor(field.floor.length / 30) * 5);
  const count = origin ? 30 : 174;
  for (let index = 0; index < count; index++) field.pieces.push(launch(origin, index, pileDepth));
  frame ??= requestAnimationFrame(draw);
}

window.addEventListener('resize', () => {
  if (field) frame ??= requestAnimationFrame(draw);
});
