const WIDTH = 960;
const HEIGHT = 460;
const MAX_ZOOM = 12;
const STEP = 1.6;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const worldView = { x: 0, y: 0, zoom: 1 };

export function constrainView(x, y, zoom) {
  zoom = clamp(zoom, 1, MAX_ZOOM);
  return {
    x: clamp(x, 0, WIDTH - WIDTH / zoom),
    y: clamp(y, 0, HEIGHT - HEIGHT / zoom),
    zoom,
  };
}

export function zoomMap(view, zoom, [anchorX, anchorY], [nextX, nextY] = [anchorX, anchorY]) {
  const ratio = view.zoom / clamp(zoom, 1, MAX_ZOOM);
  return constrainView(anchorX - (nextX - view.x) * ratio, anchorY - (nextY - view.y) * ratio, zoom);
}

export const focusMap = (x, y, zoom = 3) => constrainView(x - WIDTH / (2 * zoom), y - HEIGHT / (2 * zoom), zoom);
export const mapViewBox = ({ x, y, zoom }) => [x, y, WIDTH / zoom, HEIGHT / zoom].join(' ');

export function readMapView(svg) {
  const { x, y } = svg.viewBox.baseVal;
  return { x, y, zoom: Number(svg.dataset.zoom) };
}

export function connectMap(root) {
  const svg = root.querySelector('[data-map-surface]');
  if (!svg) return;
  const frame = svg.closest('.map-frame');
  const controls = frame.querySelector('.map-controls');
  const zoomIn = controls.querySelector('[data-map-action="in"]');
  const zoomOut = controls.querySelector('[data-map-action="out"]');
  let view = readMapView(svg);
  const pointers = new Map();
  let dragged = false;

  function display(next) {
    view = next;
    svg.setAttribute('viewBox', mapViewBox(view));
    if (svg.hasAttribute('data-crop-map')) svg.setAttribute('preserveAspectRatio', view.zoom > 1 ? 'xMidYMid slice' : 'xMidYMid meet');
    svg.style.setProperty('--map-inverse-zoom', 1 / view.zoom);
    svg.dataset.zoom = String(view.zoom);
    svg.dataset.labelDetail = view.zoom >= 7 ? 'local' : view.zoom >= 3 ? 'regional' : 'world';
    zoomIn.setAttribute('aria-disabled', String(view.zoom >= MAX_ZOOM));
    zoomOut.setAttribute('aria-disabled', String(view.zoom <= 1));
  }

  function toMap(clientX, clientY) {
    const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [x, y];
  }

  function center() {
    return [view.x + WIDTH / (2 * view.zoom), view.y + HEIGHT / (2 * view.zoom)];
  }

  function changeZoom(factor, anchor = center()) {
    display(zoomMap(view, view.zoom * factor, anchor));
  }

  function gesture() {
    const [first, second] = pointers.values();
    if (!second) return { x: first.x, y: first.y, distance: 0 };
    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  }

  function capturePointers() {
    for (const id of pointers.keys()) svg.setPointerCapture(id);
  }

  svg.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) dragged = false;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      dragged = true;
      capturePointers();
    }
  });

  svg.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const before = gesture();
    if (!dragged && Math.hypot(event.clientX - before.x, event.clientY - before.y) < 5) return;
    if (!dragged) capturePointers();
    dragged = true;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = gesture();
    display(zoomMap(view, view.zoom * (before.distance && after.distance ? after.distance / before.distance : 1),
      toMap(before.x, before.y), toMap(after.x, after.y)));
  });

  function endPointer(event) {
    pointers.delete(event.pointerId);
  }
  for (const type of ['pointerup', 'pointercancel']) {
    svg.addEventListener(type, endPointer);
  }
  svg.addEventListener('lostpointercapture', event => {
    if (event.target === svg) endPointer(event);
  });
  svg.addEventListener('pointerleave', event => {
    if (!svg.hasPointerCapture(event.pointerId)) endPointer(event);
  });

  svg.addEventListener('click', event => {
    if (dragged && event.detail !== 0) {
      event.stopPropagation();
      dragged = false;
    }
  }, { capture: true });

  svg.addEventListener('wheel', event => {
    // Leave browser magnification available through its usual Ctrl/Command shortcut.
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
    changeZoom(Math.exp(clamp(-delta / 300, -1, 1)), toMap(event.clientX, event.clientY));
  }, { passive: false });

  svg.addEventListener('keydown', event => {
    if (event.target !== svg) return;
    if (event.key === '+' || event.key === '=') changeZoom(STEP);
    else if (event.key === '-') changeZoom(1 / STEP);
    else if (event.key === '0' || event.key === 'Home') display(worldView);
    else {
      const shifts = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const shift = shifts[event.key];
      if (!shift) return;
      display(constrainView(view.x + shift[0] * WIDTH / (7 * view.zoom),
        view.y + shift[1] * HEIGHT / (7 * view.zoom), view.zoom));
    }
    event.preventDefault();
  });

  controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.mapAction;
    if (action === 'in') changeZoom(STEP);
    if (action === 'out') changeZoom(1 / STEP);
    if (action === 'reset') display(worldView);
  });

  display(view);
}
