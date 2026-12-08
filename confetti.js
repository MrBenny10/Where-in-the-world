const colors = ['#f5d54d', '#238665', '#397ca1', '#df6339', '#b486d1'];
const range = (min, max) => min + Math.random() * (max - min);
let activeLayer;

export function clearConfetti() {
  activeLayer?.remove();
  activeLayer = undefined;
}

// An origin produces a small burst. Without one, confetti falls across the viewport.
export function celebrate(origin) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  clearConfetti();
  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  activeLayer = layer;

  const count = origin ? 26 : 145;
  const { width, height } = layer.getBoundingClientRect();
  const animations = Array.from({ length: count }, (_, index) => {
    const piece = document.createElement('span');
    const size = origin ? range(8, 13) : range(10, 19);
    const pieceHeight = size * (index % 3 === 0 ? 1 : .58);
    const x = origin ? origin.x : range(4, width - 4);
    const y = origin ? origin.y : range(-height * .18, height * .18);
    const angle = index / count * 2 * Math.PI + range(-.13, .13);
    const spread = origin ? Math.cos(angle) * range(65, 155) : range(-105, 105);
    const landingX = Math.max(size, Math.min(width - size, x + spread));
    const landingY = height - pieceHeight - range(1, origin ? 19 : 27);
    const lift = origin ? Math.sin(angle) * range(36, 90) - 32 : range(22, 90);
    const spin = range(-500, 500);
    const flight = origin ? range(850, 1250) : range(2300, 3100);
    const rest = origin ? 420 : 1700;
    const duration = flight + rest + (origin ? 280 : 650);
    const frame = (dx, dy, rotation, offset, opacity = 1) => ({
      transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rotation + 'deg)',
      offset, opacity,
    });
    const landing = [landingX - x, landingY - y, spin];
    Object.assign(piece.style, {
      left: x + 'px', top: y + 'px', width: size + 'px', height: pieceHeight + 'px',
      borderRadius: index % 3 === 0 ? '50%' : '1px', background: colors[index % colors.length],
    });
    layer.append(piece);
    return piece.animate([
      { ...frame(-size / 2, -pieceHeight / 2, 0, 0, origin ? 1 : 0), easing: 'ease-out' },
      { ...frame(landing[0] * .56, lift, spin * .35, flight * .24 / duration), easing: 'ease-in' },
      frame(...landing, flight / duration),
      frame(...landing, (flight + rest) / duration),
      frame(...landing, 1, 0),
    ], { duration, delay: origin ? 0 : range(0, 460), fill: 'both' });
  });
  Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    if (activeLayer === layer) clearConfetti();
  });
}
