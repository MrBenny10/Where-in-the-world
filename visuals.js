import { mapViewBox, worldView } from './map-navigation.js?v=state-zoom';

const paths = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5Z"/>',
  book: '<path d="M12 6v15m0-14c-3-3-7-3-10-2v14c4-1 7-1 10 2 3-3 6-3 10-2V5c-3-1-7-1-10 2Z"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15"/>',
  plane: '<path d="m17 21-4-7-4 3v3l-2 1-2-4-4-2 1-2h3l3-4-7-4 2-2 9 2 4-4a2 2 0 0 1 3 3l-4 4 2 9Z" transform="translate(2 1) scale(.92)"/>',
  chart: '<path d="M4 3v17h17M9 15v-4m5 4V7m5 8V4"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-12-2 2-3 4-3 7-1-1-2-2-2-4-2 3-4 6-4 9 0 4 3 7 7 7Z"/><path d="M10 19c-1-2 0-4 2-6 0 2 3 3 2 6"/>',
  spark: '<path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6ZM5 3v4M3 5h4"/>',
  gamepad: '<path d="M7.5 6h9c2.4 0 3.9 1.6 4.5 4l1 4.4c.5 2.2-.9 3.6-2.6 3.6-1.6 0-2.8-1.1-4.1-2.5a1.6 1.6 0 0 0-1.2-.5h-4.2a1.6 1.6 0 0 0-1.2.5C7.4 16.9 6.2 18 4.6 18c-1.7 0-3.1-1.4-2.6-3.6L3 10c.6-2.4 2.1-4 4.5-4Z"/><path d="M7.5 9v5M5 11.5h5m5 .8h.1m3-2h.1"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',
  waves: '<path d="M2 7c2 0 2-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 13c2 0 2-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2M2 19c2 0 2-2 5-2s3 2 5 2 3-2 5-2 3 2 5 2"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  flag: '<path d="M5 22V3m0 1c5-5 9 5 15 0v12c-6 5-10-5-15 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.7 2.4-1.8 1-2.4-.6-2 3.4 1.7 1.8v2l-1.7 1.8 2 3.4 2.4-.6 1.8 1L10 21h4l.7-2.4 1.8-1 2.4.6 2-3.4-1.7-1.8v-2l1.7-1.8-2-3.4-2.4.6-1.8-1L14 3Z"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0Zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-4 1h8"/>',
  repeat: '<path d="M20 8a8 8 0 1 0 0 8m0-13v5h-5"/>',
  bulb: '<path d="M8 16c0-2-3-3-3-7a7 7 0 1 1 14 0c0 4-3 5-3 7Zm1 3h6m-5 3h4"/>',
};

export function icon(name, size = 22) {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    paths[name] + '</svg>';
}

export function project(lon, lat) {
  const latitude = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * Math.PI / 180));
  const squared = latitude ** 2;
  const sixth = latitude ** 6;
  const x = 2 * Math.sqrt(3) * lon * Math.PI / 180 * Math.cos(latitude) /
    (3 * (1.340264 - .24378 * squared + sixth * (.00606 + .031006 * squared)));
  const y = latitude * (1.340264 - .08126 * squared + sixth * (.000893 + .003796 * squared));
  return [480 + x * 170, 230 - y * 170];
}

export const escape = value => String(value).replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function mapControls(resetLabel = 'Reset to world view') {
  const actions = [
    ['out', 'Zoom out', '<span aria-hidden="true">−</span>'],
    ['in', 'Zoom in', '<span aria-hidden="true">+</span>'],
    ['reset', resetLabel, icon('globe', 19)],
  ];
  return '<div class="map-controls" role="group" aria-label="Map controls">' + actions.map(([action, label, content]) =>
    '<button type="button" data-map-action="' + action + '" aria-label="' + label + '" title="' + label + '">' +
    content + '</button>').join('') + '</div>';
}

function mapTag([x, y], label, className, direction, vertical = -1) {
  return '<g class="map-tag ' + className + '" transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) +
    ')" aria-hidden="true"><g class="map-symbol"><circle r="11"/><text text-anchor="' +
    (direction > 0 ? 'start' : 'end') + '" x="' + direction * 16 + '" y="' + vertical * 15 + '">' +
    escape(label) + '</text></g></g>';
}

function quizReveal({ point, guess, correct }, view) {
  const middle = view.x + 480 / view.zoom;
  const chooseSide = ([x, y], reverse = false) => [
    (x < middle ? 1 : -1) * (reverse ? -1 : 1),
    y < view.y + 55 / view.zoom ? 1 : -1,
  ];
  return (guess ? mapTag(guess, 'Your guess', 'guess-tag', ...chooseSide(guess)) : '') +
    mapTag(point, correct ? 'Correct' : 'Answer', 'answer-tag', ...chooseSide(point, guess && Math.hypot(point[0] - guess[0], point[1] - guess[1]) < 80 / view.zoom));
}

export function worldMap(atlas, { mode = 'study', active = '', markers = [], view = worldView, showLabels = mode === 'atlas', crop = false, markerLabels = crop, areaAnswer, mapFeedback } = {}) {
  if (!atlas) return '<p class="map-unavailable">Map unavailable. You can continue with the text options.</p>';
  const grid = '<path class="graticule" d="' + atlas.grid + '"/>';
  const features = atlas.countries.map((feature, index) => {
    const [code, shape, label] = feature;
    const answer = areaAnswer?.(feature);
    return '<path class="land shade-' + index % 5 + (code === active ? ' active-land' : '') + '" d="' + shape + '"' +
      (mode === 'atlas' ? ' data-country="' + code + '" aria-label="' + escape(label) + '"' : '') +
      (answer ? ' data-map-answer="' + escape(answer) + '"' : '') + '/>';
  }).join('');
  const labels = showLabels ? atlas.countries.filter(([code]) => !markerLabels || code !== active).map(([code, , label, x, y, rank]) =>
    '<g transform="translate(' + x + ',' + y + ')"><text class="map-label rank-' + rank + (active === code ? ' map-label-active' : '') +
    '" text-anchor="middle" aria-hidden="true">' + escape(label) + '</text></g>').join('') : '';
  const pins = (mapFeedback ? [] : markers).map((point, index) => {
    const [x, y] = point.coordinates ?? project(point.lon, point.lat);
    const action = mode === 'quiz' ? ' data-answer="' + escape(point.name) + '" role="button" tabindex="0" aria-label="Map marker ' + (index + 1) + '"' : '';
    return '<g class="map-pin" transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')"' + action + '>' +
      '<g class="map-symbol"><circle class="pin-halo" r="18"/><circle class="pin-dot" r="8"/>' +
      (mode.startsWith('quiz') ? '<text text-anchor="middle" y="4">' + (index + 1) + '</text>' : '') +
      '</g></g>' + (markerLabels ? mapTag([x, y], point.name, 'study-label', x > 780 ? -1 : 1) : '');
  }).join('');
  if (mode === 'review') {
    return '<svg class="world-map map-review" viewBox="' + mapViewBox(view) +
      '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map showing ' + escape(markers[0].name) +
      '" xmlns="http://www.w3.org/2000/svg">' + grid + features + labels + pins + '</svg>';
  }
  return '<svg class="world-map map-' + mode + '" viewBox="' + mapViewBox(view) + '" data-map-surface data-zoom="' + view.zoom +
    (crop ? '" data-crop-map=""' : '"') + ' tabindex="0" role="group" aria-label="' + (mode === 'quiz' ? 'Interactive quiz map with answer markers' : 'Equal Earth world map') +
    '. Use plus and minus to zoom, arrow keys to pan, and Home to reset."' +
    ' xmlns="http://www.w3.org/2000/svg">' + grid + features + labels + pins + (mapFeedback ? quizReveal(mapFeedback, view) : '') + '</svg>' + mapControls();
}
