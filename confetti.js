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

  const count = origin ? 16 : 88;
  const { width, height } = layer.getBoundingClientRect();
  const animations = Array.from({ length: count }, (_, index) => {
    const piece = document.createElement('span');
    const size = origin ? range(4, 7) : range(6, 11);
    const x = origin ? origin.x : range(4, width - 4);
    const y = origin ? origin.y : range(-height * .16, height * .28);
    const angle = index / count * 2 * Math.PI + range(-.13, .13);
    const speed = range(23, 74);
    const dx = origin ? Math.cos(angle) * speed : range(-90, 90);
    const dy = origin ? Math.sin(angle) * speed : height + 70 - y;
    const spin = range(-390, 390);
    Object.assign(piece.style, {
      left: x + 'px', top: y + 'px', width: size + 'px',
      height: size * (index % 3 === 0 ? 1 : .56) + 'px',
      borderRadius: index % 3 === 0 ? '50%' : '1px', background: colors[index % colors.length],
    });
    layer.append(piece);
    return piece.animate([
      { transform: 'translate(-50%, -50%)', opacity: 1 },
      { transform: 'translate(' + dx * .78 + 'px,' + (origin ? dy * .95 - 8 : dy * .7) +
        'px) rotate(' + spin * .7 + 'deg)', opacity: 1, offset: .72 },
      { transform: 'translate(' + dx + 'px,' + (origin ? dy + 15 : dy) + 'px) rotate(' + spin + 'deg)', opacity: 0 },
    ], { duration: origin ? range(340, 530) : range(1050, 1700), easing: origin ? 'ease-out' : 'ease-in',
      delay: origin ? 0 : range(0, 340), fill: 'both' });
  });
  Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    if (activeLayer === layer) clearConfetti();
  });
}
