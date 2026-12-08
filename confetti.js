const colors = ['#f5d54d', '#238665', '#397ca1', '#df6339', '#b486d1'];
const range = (min, max) => min + Math.random() * (max - min);
const STEP = 1 / 60;
const GRAVITY = 1100;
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

function trajectory({ x, y, vx, vy, floor, width, size }) {
  let rotation = 0;
  let spin = range(-550, 550);
  const frames = [];
  const save = time => frames.push({
    time, x, rotation,
    transform: 'translate(' + (x - size / 2).toFixed(1) + 'px,' + (y - size / 2).toFixed(1) +
      'px) rotate(' + rotation.toFixed(1) + 'deg)',
  });
  save(0);
  for (let tick = 1; tick <= 240; tick++) {
    vx *= .986;
    vy += GRAVITY * STEP;
    x += vx * STEP;
    y += vy * STEP;
    rotation += spin * STEP;
    if (x < size / 2 || x > width - size / 2) {
      x = Math.max(size / 2, Math.min(width - size / 2, x));
      vx *= -.52;
      spin *= .72;
    }
    if (y >= floor && vy > 0) {
      y = floor;
      vy *= -.28;
      vx *= .55;
      spin *= .48;
      if (Math.abs(vy) < 32) {
        save(tick * STEP);
        break;
      }
    }
    if (tick % 3 === 0) save(tick * STEP);
  }
  return frames;
}

function launch(layer, field, origin, index, count, pileDepth) {
  const small = Boolean(origin);
  const { width, height } = field;
  const piece = document.createElement('span');
  const size = small ? range(8, 13) : range(10, 20);
  const pieceHeight = size * (index % 3 === 0 ? 1 : .58);
  const angle = index / count * Math.PI * 2 + range(-.2, .2);
  const speed = small ? range(260, 580) : range(640, 1350);
  const x = small ? origin.x : width * .5 + range(-width * .08, width * .08);
  const y = small ? origin.y : height * .46 + range(-height * .05, height * .05);
  const floor = height - size / 2 - range(1, small ? pileDepth : 25);
  const frames = trajectory({
    x, y, width, size, floor,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed * (small ? .55 : .66) - (small ? 175 : 110),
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
    left: '0', top: '0', width: size + 'px', height: pieceHeight + 'px',
    borderRadius: index % 3 === 0 ? '50%' : '1px', background: colors[index % colors.length],
  });
  layer.append(piece);
  const delay = small || index < count * .7 ? 0 : range(170, 470);
  const animation = piece.animate(keyframes, { duration: duration * 1000, delay, fill: 'forwards' });
  animation.finished.then(() => {
    if (small && piece.isConnected) {
      Object.assign(piece.style, {
        left: (last.x - size / 2) / width * 100 + '%', top: 'auto',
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
