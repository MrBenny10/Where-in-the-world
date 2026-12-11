const WIDTH = 960;
const HEIGHT = 460;
const MAX_ZOOM = 12;
const TRAVEL_MAX_ZOOM = 24;
const STEP = 1.6;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const worldView = { x: 0, y: 0, zoom: 1 };

export const stateFrame = { width: 1028, height: 612, worldWidth: 1028, worldHeight: 612, margin: 0 };

const standardFrame = { width: WIDTH, height: HEIGHT, margin: 0 };
let mapResizeObserver;

function limitOrigin(value, worldSize, visibleSize, margin) {
  const padding = Math.min(margin, visibleSize / 2);
  if (visibleSize >= worldSize + padding * 2) return (worldSize - visibleSize) / 2;
  return clamp(value, padding ? -padding : 0, worldSize - visibleSize + padding);
}

export function constrainView(x, y, zoom, frame = standardFrame) {
  zoom = clamp(zoom, 1, frame.maxZoom ?? MAX_ZOOM);
  return {
    x: limitOrigin(x, frame.worldWidth ?? WIDTH, frame.width / zoom, zoom === 1 ? 0 : frame.margin),
    y: limitOrigin(y, frame.worldHeight ?? HEIGHT, frame.height / zoom, zoom === 1 ? 0 : frame.margin),
    zoom,
  };
}

export function zoomMap(view, zoom, [anchorX, anchorY], [nextX, nextY] = [anchorX, anchorY], frame = standardFrame) {
  const ratio = view.zoom / clamp(zoom, 1, frame.maxZoom ?? MAX_ZOOM);
  return constrainView(anchorX - (nextX - view.x) * ratio, anchorY - (nextY - view.y) * ratio, zoom, frame);
}

export const focusMap = (x, y, zoom = 3, frame = standardFrame) =>
  constrainView(x - frame.width / (2 * zoom), y - frame.height / (2 * zoom), zoom, frame);
export const mapViewBox = ({ x, y, zoom }, frame = standardFrame) => [x, y, frame.width / zoom, frame.height / zoom].join(' ');

function viewportFrame(svg, margin) {
  const { width, height } = svg.getBoundingClientRect();
  const aspect = width / height;
  return { width: Math.max(WIDTH, HEIGHT * aspect), height: Math.max(HEIGHT, WIDTH / aspect), margin, maxZoom: TRAVEL_MAX_ZOOM };
}

export function readMapView(svg) {
  const { x, y } = svg.viewBox.baseVal;
  return { x, y, zoom: Number(svg.dataset.zoom) };
}

export function connectMap(root, retainedView) {
  mapResizeObserver?.disconnect();
  const svg = root.querySelector('[data-map-surface]');
  if (!svg) return;
  const frame = svg.closest('.map-frame');
  const controls = frame.querySelector('.map-controls');
  const zoomIn = controls.querySelector('[data-map-action="in"]');
  const zoomOut = controls.querySelector('[data-map-action="out"]');
  const fullScreen = frame.classList.contains('travel-map');
  // Fit the camera to the map element before clamping its edges. A tall card
  // otherwise crops off islands even when the nominal viewBox contains them.
  const fitViewport = fullScreen || svg.hasAttribute('data-crop-map');
  const margin = fullScreen ? 200 : Infinity;
  const isStateMap = svg.dataset.mapRegion === 'us-states';
  let dimensions = fitViewport ? viewportFrame(svg, margin) : isStateMap ? stateFrame : standardFrame;
  const resetView = () => constrainView(0, 0, 1, dimensions);
  const markers = svg.querySelectorAll('.map-pin');
  const initialPoint = markers.length === 1 ? markers[0].transform.baseVal.getItem(0).matrix : null;
  let view = readMapView(svg);
  if (fitViewport) {
    const zoom = fullScreen ? clamp(dimensions.height / 128, 3.4, MAX_ZOOM) : view.zoom * dimensions.height / HEIGHT;
    view = retainedView ?? (initialPoint ? focusMap(initialPoint.e, initialPoint.f, zoom, dimensions) : resetView());
  }
  const pointers = new Map();
  let dragged = false;

  function display(next) {
    view = next;
    svg.setAttribute('viewBox', mapViewBox(view, dimensions));
    svg.style.setProperty('--map-inverse-zoom', 1 / view.zoom);
    svg.dataset.zoom = String(view.zoom);
    const detailZoom = view.zoom * HEIGHT / dimensions.height;
    svg.dataset.labelDetail = detailZoom >= 7 ? 'local' : detailZoom >= 3 ? 'regional' : 'world';
    zoomIn.setAttribute('aria-disabled', String(view.zoom >= (dimensions.maxZoom ?? MAX_ZOOM)));
    zoomOut.setAttribute('aria-disabled', String(view.zoom <= 1));
  }

  function toMap(clientX, clientY) {
    const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [x, y];
  }

  function center() {
    return [view.x + dimensions.width / (2 * view.zoom), view.y + dimensions.height / (2 * view.zoom)];
  }

  function changeZoom(factor, anchor = center()) {
    display(zoomMap(view, view.zoom * factor, anchor, anchor, dimensions));
  }

  function stepZoom(factor) {
    if (!initialPoint) {
      changeZoom(factor);
      return;
    }
    const zoom = clamp(view.zoom * factor, 1, dimensions.maxZoom ?? MAX_ZOOM);
    display(zoom === 1 ? resetView() : focusMap(initialPoint.e, initialPoint.f, zoom, dimensions));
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
      toMap(before.x, before.y), toMap(after.x, after.y), dimensions));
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
    if (event.key === '+' || event.key === '=') stepZoom(STEP);
    else if (event.key === '-') stepZoom(1 / STEP);
    else if (event.key === '0' || event.key === 'Home') display(resetView());
    else {
      const shifts = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const shift = shifts[event.key];
      if (!shift) return;
      display(constrainView(view.x + shift[0] * dimensions.width / (7 * view.zoom),
        view.y + shift[1] * dimensions.height / (7 * view.zoom), view.zoom, dimensions));
    }
    event.preventDefault();
  });

  controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.mapAction;
    if (action === 'in') stepZoom(STEP);
    if (action === 'out') stepZoom(1 / STEP);
    if (action === 'reset') display(resetView());
  });

  display(view);
  if (fitViewport) {
    mapResizeObserver = new ResizeObserver(() => {
      const next = viewportFrame(svg, margin);
      if (next.width === dimensions.width && next.height === dimensions.height) return;
      const [x, y] = center();
      const zoom = clamp(view.zoom * next.height / dimensions.height, 1, TRAVEL_MAX_ZOOM);
      dimensions = next;
      display(view.zoom === 1 || zoom === 1 ? resetView() : focusMap(x, y, zoom, dimensions));
    });
    mapResizeObserver.observe(svg);
  }
}
