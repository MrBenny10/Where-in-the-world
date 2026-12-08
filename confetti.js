const colors = ['#f5d54d', '#238665', '#397ca1', '#df6339', '#b486d1'];
const range = (min, max) => min + Math.random() * (max - min);
const STEP = 1 / 60;
// Layers inspired by the Realistic Look preset at https://confetti.js.org/#realistic.
const launchBands = [
  { slots: 5, spread: 26, speed: 1.46, drag: .978, scale: .92 },
  { slots: 4, spread: 60, speed: 1.12, drag: .982, scale: 1 },
  { slots: 7, spread: 100, speed: .9, drag: .971, scale: .76 },
  { slots: 2, spread: 120, speed: .62, drag: .975, scale: 1.2 },
  { slots: 2, spread: 120, speed: 1.31, drag: .98, scale: 1 },
];
const MAX_FLOOR_PIECES = 150;
let activeLayer;

export function clearConfetti() {
  activeLayer?.remove();
  activeLayer = undefined;
}

function confettiLayer() {
  if (activeLayer) return activeLayer;
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  activeLayer = layer;
  return layer;
}

function launchBand(index) {
  let slot = index % 20;
  for (const band of launchBands) {
    if (slot < band.slots) return band;
    slot -= band.slots;
  }
}

function trajectory({ x, y, vx, vy, floor, size, drag }) {
  let rotation = range(-180, 180);
  let flip = range(0, 360);
  const spin = range(-240, 240);
  const tumble = range(250, 720) * (Math.random() < .5 ? -1 : 1);
  const phase = range(0, Math.PI * 2);
  const flutter = range(14, 55);
  const gravity = range(510, 815);
  const terminal = range(220, 455);
  let landed = false;
  let touching = false;
  const frames = [];
  const save = time => frames.push({
    time, x, rotation,
    transform: 'translate(' + (x - size / 2).toFixed(1) + 'px,' + (y - size / 2).toFixed(1) +
      'px) rotate(' + rotation.toFixed(1) + 'deg) rotateY(' + (landed ? 0 : flip.toFixed(1)) + 'deg)',
  });
  save(0);
  for (let tick = 1; tick <= 310; tick++) {
    const time = tick * STEP;
    vx *= touching ? .9 : drag;
    vy = Math.min(terminal, vy + gravity * STEP);
    x += (vx + (touching ? 0 : Math.sin(phase + time * 6) * flutter)) * STEP;
    y += vy * STEP;
    rotation += spin * STEP * (touching ? .13 : 1);
    flip += tumble * STEP * (touching ? .22 : 1);
    if (y >= floor && vy > 0) {
      y = floor;
      if (touching) {
        landed = true;
        save(time);
        break;
      }
      touching = true;
      // Paper skitters and lifts a little before coming to rest.
      vy *= -.22;
      vx *= .45;
      save(time);
    } else if (tick % 3 === 0) {
      save(time);
    }
  }
  return frames;
}

function launch(layer, field, origin, index, count, pileDepth) {
  const small = Boolean(origin);
  const { width, height } = field;
  const piece = document.createElement('span');
  const band = launchBand(index);
  const size = (small ? range(9, 13) : range(12, 18)) * band.scale;
  const pieceHeight = size * (index % 3 === 0 ? 1 : range(.42, .68));
  const x = small ? origin.x : width * .5 + range(-width * .07, width * .07);
  const y = small ? origin.y : height * .65 + range(-height * .035, height * .035);
  const sideways = small ? Math.max(-24, Math.min(24, (width / 2 - x) / width * 64)) : 0;
  const angle = (sideways + range(-band.spread / 2, band.spread / 2)) * Math.PI / 180;
  const speed = (small ? range(210, 395) : range(395, 690)) * band.speed;
  const floor = height - size / 2 - range(1, small ? pileDepth : 25);
  const frames = trajectory({ x, y, size, floor, drag: band.drag,
    vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed,
  });
  const last = frames.at(-1);
  const duration = last.time + (small ? 0 : 3.1);
  const keyframes = frames.map(({ time, transform }) => ({ transform, offset: time / duration, opacity: 1 }));
  if (!small) {
    keyframes.push({ transform: last.transform, offset: (last.time + 2.35) / duration, opacity: 1 });
    keyframes.push({ transform: last.transform, offset: 1, opacity: 0 });
  }
  piece.className = small ? 'confetti-mini' : 'confetti-perfect';
  Object.assign(piece.style, {
    left: '0', top: '0', opacity: '0', width: size + 'px', height: pieceHeight + 'px',
    borderRadius: index % 3 === 0 ? '50%' : '1px', background: colors[index % colors.length],
  });
  layer.append(piece);
  const delay = small ? range(0, 80) : index < count * .78 ? range(0, 100) : range(180, 410);
  const animation = piece.animate(keyframes, { duration: duration * 1000, delay, fill: 'forwards' });
  animation.finished.then(() => {
    if (small && piece.isConnected && last.x >= 0 && last.x <= width) {
      Object.assign(piece.style, {
        left: (last.x - size / 2) / width * 100 + '%', top: 'auto', opacity: '1',
        bottom: height - floor + size / 2 - pieceHeight + 'px',
        transform: 'rotate(' + last.rotation.toFixed(1) + 'deg)',
      });
      piece.classList.add('confetti-settled');
    } else {
      piece.remove();
    }
    animation.cancel();
    if (activeLayer === layer && !layer.childElementCount) clearConfetti();
  }, () => piece.remove());
}

// Small bursts stay until the learner leaves the round. A perfect round showers over that pile.
export function celebrate(origin) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  const layer = confettiLayer();
  const field = layer.getBoundingClientRect();
  const count = origin ? 30 : 174;
  const mini = layer.querySelectorAll('.confetti-mini');
  if (origin) {
    for (let index = 0; index < mini.length + count - MAX_FLOOR_PIECES; index++) mini[index].remove();
  } else {
    layer.querySelectorAll('.confetti-perfect').forEach(piece => piece.remove());
  }
  const pileDepth = Math.min(28, 6 + Math.floor(mini.length / count) * 5);
  for (let index = 0; index < count; index++) launch(layer, field, origin, index, count, pileDepth);
}
