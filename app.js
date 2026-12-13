import { capitalCoordinates, continents, countries, countryRegions, lessons, oceans } from './geography.js?v=us-states';
import {
  achievements, blankProgress, collections, dailyKeys, lessonKeys, localDay, optionsFor, orderQuiz,
  questions, quickKeys, readProgress, recordAnswer, repeatMiss, reviewKeys, saveProgress, shiftDay, shuffle, streak,
} from './learning.js?v=us-states';
import { escape, icon, mapControls, project, worldMap } from './visuals.js?v=play-gamepad';
import { connectMap, focusMap, mapViewBox, readMapView, stateFrame, worldView } from './map-navigation.js?v=state-zoom';

import { setupOnboarding } from './onboarding.js?v=four-tabs';
import { celebrate, clearConfetti } from './confetti.js?v=confetti-fade';

const shareUrl = 'https://mrbenny10.github.io/Where-in-the-world/';

const main = document.querySelector('#content');
const nav = document.querySelector('#nav');
const headerStats = document.querySelector('#header-stats');
let storage;
try { storage = window.localStorage; } catch { storage = null; }
let progress = storage ? readProgress(storage) : blankProgress();
let canSave = Boolean(storage);
let atlas;
let session;
let studyIndex = 0;
let studyLesson;
let mapSelection = '';
let atlasView;
let mapTab = 'country';
let learnTab = 'basics';
let progressTab = 'stats';
let placeTab = 'map';
let listPage = 0;
let factTab = 'capital';
let aboutTab = 'data';

const routes = [
  ['quick', 'Play', 'gamepad'], ['learn', 'Learn', 'book'], ['explore', 'Explore', 'compass'],
  ['progress', 'Progress', 'chart'],
];

function persist() {
  canSave = Boolean(storage && saveProgress(storage, progress));
}

function button(label, href, glyph = 'arrow', variant = 'primary') {
  return '<a class="button ' + variant + '" href="' + href + '">' + label + (glyph ? icon(glyph, 18) : '') + '</a>';
}

function heading(title, description, back) {
  return (back ? '<a class="back-link" href="' + back[1] + '">' + icon('back', 18) + back[0] + '</a>' : '') +
    '<div class="page-heading"><h1>' + title + '</h1><p>' + description + '</p></div>';
}

function lessonCard(lesson) {
  const count = lesson.ids.length;
  const complete = progress.lessons[lesson.id];
  return '<a class="lesson-card" href="#lesson/' + lesson.id + '"><span class="tile-icon ' + lesson.color + '">' + icon(lesson.icon, 28) +
    '</span><span class="lesson-description"><strong>' + escape(lesson.title) + '</strong><span>' + escape(lesson.subtitle) +
    '</span></span><span class="lesson-meta">' + (complete ? '<span class="completed">' + icon('check', 17) + ' Done</span>' :
      '<span>' + count + (lesson.kind === 'ocean' || lesson.kind === 'continent' ? ' places' : ' countries') + '</span>') +
    icon('chevron', 17) + '</span></a>';
}

function tabs(label, action, selected, options) {
  return '<div class="segmented" role="group" aria-label="' + label + '">' + options.map(([id, name]) =>
    '<button type="button" data-tab="' + action + '" data-value="' + id + '" aria-pressed="' +
    (selected === id) + '">' + name + '</button>').join('') + '</div>';
}

function pagedList(items, renderItem, label, size = 3) {
  const count = Math.ceil(items.length / size);
  const itemsShown = items.slice(listPage * size, (listPage + 1) * size);
  return '<div class="lesson-list">' + itemsShown.map(renderItem).join('') + '</div>' +
    (count > 1 ? '<div class="pager" role="group" aria-label="' + label + ' pages">' +
      '<button class="button secondary" type="button" data-page="' + (listPage - 1) + '"' +
      (listPage === 0 ? ' disabled' : '') + '>Previous</button><span tabindex="-1" id="list-position">Page ' +
      (listPage + 1) + ' of ' + count + '</span><button class="button secondary" type="button" data-page="' +
      (listPage + 1) + '"' + (listPage === count - 1 ? ' disabled' : '') + '>Next</button></div>' : '');
}

let countryRegion = 'AF';

function lessonList(items) {
  return '<div class="lesson-list">' + items.map(lessonCard).join('') + '</div>';
}

function countryLessonList() {
  return lessonList(lessons.filter(lesson => lesson.groupRegion === countryRegion));
}

function renderLearn(topic = learnTab) {
  const due = reviewKeys(progress).length;
  const dailyDone = progress.daily[localDay()];
  const practice = '<div class="practice-list"><section class="panel panel-body"><h2>Daily challenge</h2><p>' +
    (dailyDone ? 'You’ve finished today’s challenge.' : 'Seven questions · about five minutes') + '</p>' +
    button(dailyDone ? 'View progress' : 'Start challenge', dailyDone ? '#progress' : '#practice/daily') +
    '</section><section class="panel panel-body"><h2>Review practice</h2><p>' +
    (due ? due + ' due for review' : 'Questions due for review will appear here.') + '</p>' +
    (due ? button('Review now', '#practice/review') : '') + '</section></div>';
  return '<div class="narrow list-view">' + heading('Learn the world.', 'Pick a lesson or practice what you’ve learned.') +
    tabs('Learning topics', 'learn', topic, [['basics', 'Basics'], ['regions', 'Regions'], ['countries', 'Countries'], ['practice', 'Practice']]) +
    (topic === 'practice' ? practice : topic === 'countries' ?
      '<div class="country-lesson-filter"><label for="country-region">Region</label><select id="country-region">' +
      countryRegions.map(([code, label]) => '<option value="' + code + '"' + (code === countryRegion ? ' selected' : '') +
        '>' + label + '</option>').join('') + '</select></div><div id="country-lesson-list">' + countryLessonList() + '</div>' :
      lessonList(topic === 'basics' ? lessons.slice(0, 5) : lessons.filter(lesson => lesson.id.startsWith('region-')))) + '</div>';
}

function flagImage(place, alt, className = 'flag') {
  return '<img class="' + className + '" src="./data/flags/' + place.id.toLowerCase() +
    '.svg" width="64" height="48" alt="' + escape(alt) + '">';
}

const capitalContext = new Set(['BJ', 'CI', 'MC', 'NL', 'SG', 'VA', 'ZA']);
const hasCapitalContext = place => capitalContext.has(place.id) || Boolean(place.capitalQuestion);

function placeDetails(place, kind) {
  if (kind === 'continent' || kind === 'ocean') return '<p>' + place.fact + '</p>';
  const region = place.region === 'OC' ? 'Oceania' : continents.find(item => item.id === place.region).name;
  const facts = {
    capital: hasCapitalContext(place) ? place.capitalFact : place.capital,
    location: place.hint,
    flag: place.flagHint,
  };
  return '<div class="place-identity">' + flagImage(place, 'Flag of ' + place.name) +
    '<div><span class="muted">' + region + '</span><h2>' + place.name + '</h2></div></div>' +
    tabs('Place facts', 'fact', factTab, [['capital', 'Capital'], ['location', 'Location'], ['flag', 'Flag']]) +
    '<p class="place-fact">' + facts[factTab] + '</p>';
}

function placeMap(place, kind, crop = false) {
  const view = kind === 'country' ? focusMap(...project(place.lon, place.lat)) : undefined;
  return worldMap(atlas, { active: kind === 'country' ? place.id : '', markers: [place], view, showLabels: kind === 'country', crop });
}

function roundProgress(label, index, count) {
  return '<div class="round-progress"><span>' + label + ' · ' + (index + 1) + ' of ' + count + '</span>' +
    '<div class="round-segments" aria-hidden="true">' +
    Array.from({ length: count }, (_, step) => '<span' + (step <= index ? ' class="filled"' : '') + '></span>').join('') +
    '</div></div>';
}

function renderQuick(index = studyIndex) {
  const keys = quickKeys(progress.quickCompleted);
  const { kind, place } = questions[keys[index]];
  const last = index === keys.length - 1;
  const [lon, lat] = capitalCoordinates[place.id];
  const mapPlace = kind === 'capital' ? { ...place, name: place.capital, lon, lat } : place;
  const detail = kind === 'capital' ? place.id === 'ZA' ? place.capitalFact : '' :
    kind === 'flag' ? place.flagHint : place.hint;
  return '<section class="quick-session quick-training quick-' + kind + '">' +
    '<div class="play-toolbar">' + roundProgress('Quick quiz', index, keys.length) +
    '<a class="daily-link" href="#practice/daily">' + icon('spark', 17) + ' Daily challenge</a></div>' +
    '<article class="quick-card"><div class="quick-copy">' +
    (kind === 'capital' ? '<p class="quick-skill">Capital of ' + escape(place.name) + '</p>' : '') +
    '<h1 id="quick-card-title" tabindex="-1">' + escape(kind === 'capital' ? place.capital : place.name) + '</h1>' +
    (detail ? '<p class="quick-fact">' + escape(detail) + '</p>' : '') + '</div>' +
    (kind === 'flag' ? '<div class="quiz-flag">' + flagImage(place, 'Flag of ' + place.name, 'quiz-flag-image') + '</div>' :
      '<div class="map-frame">' + placeMap(mapPlace, 'country', true) + '</div>') + '</article>' +
    '<div class="action-row quick-actions">' +
    (index ? '<button class="button secondary" type="button" data-quick-card="' + (index - 1) + '">' + icon('back', 18) + ' Previous</button>' : '') +
    (last ? button('Start quiz', '#practice/quick-' + progress.quickCompleted, 'arrow', 'primary push') :
      '<button class="button primary push" type="button" data-quick-card="' + (index + 1) + '">Next ' + icon('arrow', 18) + '</button>') +
    '</div></section>';
}

function stateMap(active = '', discover = false, view = worldView) {
  const paths = collections.state.map(state => {
    const action = discover ? ' data-map-answer="' + state.name + '"' : '';
    return '<path class="us-state' + (state.id === active ? ' us-state-active' : '') +
      '" d="' + state.shape + '"' + action + '/>';
  }).join('');
  const label = discover ? 'Map of the 50 U.S. states. Tap a state or choose Use text clues.' :
    (collections.state.find(state => state.id === active)?.name ?? 'United States') + ' highlighted on the U.S. map';
  return '<svg class="world-map us-map' + (discover ? ' us-map-quiz' : '') +
    '" viewBox="' + mapViewBox(view, stateFrame) + '" data-map-surface data-map-region="us-states" data-zoom="' +
    view.zoom + '" tabindex="0" role="group" aria-label="' + label +
    ' Use plus and minus to zoom, arrow keys to pan, and Home to reset.">' +
    '<g transform="translate(64 -4)">' + paths + '</g></svg>' + mapControls('Reset to U.S. view');
}

function renderStates() {
  return '<div class="narrow list-view">' + heading('Learn the U.S. states',
    'Explore all 50 states by region. Learn their locations and capitals, then try a short map quiz.',
    ['Travel', '#travel']) + lessonList(lessons.filter(lesson => lesson.kind === 'state')) +
    '<section class="panel panel-body grand-states"><h2>Grand States Quiz</h2>' +
    '<p>Put it all together with 10 randomly selected states from across the country.</p>' +
    button('Start Grand States Quiz', '#practice/us-states-grand') + '</section></div>';
}

function renderLesson(lesson) {
  if (studyLesson?.id !== lesson.id) studyLesson = { id: lesson.id, ids: shuffle(lesson.ids) };
  const { ids } = studyLesson;
  const collection = collections[lesson.kind] ?? countries;
  const place = collection.find(item => item.id === ids[studyIndex]);
  const state = lesson.kind === 'state';
  const country = Boolean(place.capital) && !state;
  const last = studyIndex === ids.length - 1;
  const clue = lesson.kind === 'flag' ? place.flagHint : country ? place.hint : place.fact || place.hint;
  const capital = country && hasCapitalContext(place) ? place.capitalFact : '';
  const mapPlace = lesson.kind === 'capital'
    ? { ...place, name: place.capital, lon: capitalCoordinates[place.id][0], lat: capitalCoordinates[place.id][1] }
    : place;
  return '<section class="quick-session lesson-journey"><div class="study-top">' +
    '<a class="back-link" href="' + (state ? '#us-states' : '#learn') + '">' + icon('back', 18) + (state ? ' U.S. states' : ' Learning path') + '</a>' +
    '<span>' + escape(lesson.title) + '</span></div>' +
    roundProgress('Place', studyIndex, ids.length) +
    '<article class="panel study-card journey-card"><div class="journey-identity"><div>' +
    '<h1 id="lesson-place-title" tabindex="-1">' + escape(place.name) + '</h1>' +
    (place.capital ? '<p>Capital · <strong>' + escape(place.capital) + '</strong></p>' : '') +
    '</div>' + (country ? flagImage(place, 'Flag of ' + place.name) : '') + '</div>' +
    (state ? '<div class="map-frame">' + stateMap(place.id) + '</div>' :
      atlas ? '<div class="map-frame">' + placeMap(mapPlace, country ? 'country' : lesson.kind, country) + '</div>' : '') +
    '<div class="journey-clue"><p>' + escape(clue) + '</p>' +
    (capital && lesson.kind === 'capital' ? '<p>' + escape(capital) + '</p>' : '') + '</div></article>' +
    '<div class="action-row study-actions">' +
    (studyIndex ? '<button class="button secondary" type="button" data-study="' + (studyIndex - 1) + '">Previous</button>' : '') +
    (last ? button('Try a quick recall', '#practice/' + lesson.id, 'arrow', 'primary push') :
      '<button class="button primary push" type="button" data-study="' + (studyIndex + 1) + '">Next place ' + icon('arrow', 18) + '</button>') +
    '</div></section>';
}

function recallKeys(lesson, ids) {
  const keys = lessonKeys(lesson, ids);
  if (lesson.kind !== 'region') return keys.slice(0, lesson.kind === 'state' ? 5 : 3);
  const seen = new Set();
  return ['country', 'flag', 'capital'].flatMap(kind => {
    const options = keys.filter(key => questions[key].kind === kind);
    const key = options.find(option => !seen.has(questions[option].place.id)) ?? options[0];
    if (!key) return [];
    seen.add(questions[key].place.id);
    return [key];
  });
}

function explorePickerOptions() {
  const places = mapTab === 'country' && atlas
    ? atlas.countries.map(([id, , name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
    : collections[mapTab];
  return '<option value="">Choose a place</option>' + places.map(item =>
    '<option value="' + item.id + '"' + (item.id === mapSelection ? ' selected' : '') + '>' + escape(item.name) + '</option>').join('');
}

function exploreContent() {
  const place = collections[mapTab].find(item => item.id === mapSelection);
  const known = atlas?.countries.find(([code]) => code === mapSelection);
  const point = place ? project(place.lon, place.lat) : known?.slice(3, 5);
  const view = atlasView ?? (point ? focusMap(...point) : undefined);
  return placeTab === 'map' ? '<section class="panel"><div class="map-frame">' + worldMap(atlas, {
    mode: mapTab === 'country' ? 'atlas' : 'study', active: mapTab === 'country' ? mapSelection : '',
    markers: place ? [place] : [], view,
  }) + '</div></section>' : '<section class="panel panel-body atlas-details" aria-live="polite">' +
    (place ? (mapTab === 'country' ? placeDetails(place, 'country') : '<h2>' + place.name + '</h2><p>' + place.fact + '</p>') :
      known ? '<h2>' + escape(known[2]) + '</h2><p>Highlighted on the world map.</p>' :
        '<span class="tile-icon mint">' + icon('compass', 28) + '</span><h2>Choose a place</h2><p>See its location and read a short guide for places covered in the lessons.</p>') +
    '</section>';
}

function updateExplore() {
  const content = main.querySelector('#explore-content');
  content.innerHTML = exploreContent();
  connectMap(content);
}

function renderExplore() {
  return '<div class="narrow explore-menu">' + heading('Explore', 'Browse the world map or learn about a destination.') +
    '<div class="explore-options">' +
    '<a class="panel explore-option" href="#atlas"><span class="tile-icon blue">' + icon('globe', 26) +
    '</span><div><h2>World Atlas</h2><p>Browse countries, continents, and oceans.</p></div>' + icon('chevron', 18) + '</a>' +
    '<a class="panel explore-option" href="#travel"><span class="tile-icon mint">' + icon('plane', 26) +
    '</span><div><h2>Travel Mode</h2><p>Pick a destination and practice its geography.</p></div>' + icon('chevron', 18) + '</a></div></div>';
}

function renderAtlas() {
  return '<div class="narrow atlas-view">' + heading('World Atlas', 'Pinch to zoom or drag to explore. Tap a country to select it.', ['Explore', '#explore']) +
    tabs('Map category', 'map', mapTab, [['country','Countries'], ['continent','Continents'], ['ocean','Oceans']]) +
    '<div class="atlas-toolbar"><div class="atlas-controls"><label for="place-select">Find a place</label>' +
    '<select id="place-select">' + explorePickerOptions() + '</select></div>' +
    tabs('Place view', 'place', placeTab, [['map', 'Map'], ['details', 'Details']]) + '</div>' +
    '<div id="explore-content">' + exploreContent() + '</div></div>';
}

let travelDetails = false;

function selectedTravelPlace() {
  const place = countries.find(item => item.id === progress.selected);
  if (place) return place;
  const feature = atlas?.countries.find(([code]) => code === progress.selected);
  if (!feature) return null;
  const [id, , name, x, y, , continent] = feature;
  return { id, name, coordinates: [x, y], continent };
}

function travelMap(place) {
  return worldMap(atlas, place ? { mode: 'atlas', active: place.id, markers: [place], markerLabels: true } : { mode: 'atlas' });
}

function travelOptions(places) {
  return [...places].sort((a, b) => a.name.localeCompare(b.name)).map(item =>
    '<option value="' + item.id + '"' + (progress.selected === item.id ? ' selected' : '') + '>' + escape(item.name) + '</option>').join('');
}

function atlasTravelOptions() {
  if (!atlas) return '';
  const lessonCodes = new Set(countries.map(place => place.id));
  const places = atlas.countries.filter(([code]) => !lessonCodes.has(code)).map(([id, , name]) => ({ id, name }));
  return '<optgroup label="More on the map" id="travel-atlas-options">' + travelOptions(places) + '</optgroup>';
}

function travelTray(place) {
  if (!place) return '';
  if (!place.capital) {
    const region = place.continent === 'Seven seas (open ocean)' ? 'Island or territory' : place.continent;
    return '<section class="travel-tray travel-atlas-summary panel" aria-label="Destination overview"><h2>' +
      escape(place.name) + '</h2><p>' + escape(region) + ' · Map only</p></section>';
  }
  return '<section class="travel-tray panel" aria-label="Destination overview">' +
    '<div class="travel-summary">' + flagImage(place, 'Flag of ' + place.name) + '<div><h2>' + escape(place.name) +
    '</h2><p>' + (({ ZA: 'Executive capital', NR: 'Seat of government', PS: 'Administrative seat', MC: 'City-state', SG: 'City-state', VA: 'City-state' })[place.id] ?? 'Capital') + ' · ' + escape(place.capital) + '</p></div>' +
    '<button class="button secondary" type="button" data-travel-details aria-expanded="' + travelDetails +
    '" aria-controls="travel-facts">' + (travelDetails ? 'Close details' : 'Details') + '</button></div>' +
    '<div id="travel-facts" class="travel-facts"' + (travelDetails ? '' : ' hidden') + '>' +
    '<p><strong>Location</strong> ' + escape(place.hint) + '</p><p><strong>Flag</strong> ' + escape(place.flagHint) + '</p>' +
    (hasCapitalContext(place) ?
      '<p class="travel-capitals">' + escape(place.capitalFact) + '</p>' : '') + '</div>' +
    (place.id === 'US' ? '<div class="travel-state-actions">' + button('Practice United States', '#practice/travel-US', '', 'secondary') +
      button('Learn U.S. states', '#us-states') + '</div>' :
      button('Practice ' + escape(place.name), '#practice/travel-' + place.id)) + '</section>';
}

function updateTravelDestination(view) {
  const place = selectedTravelPlace();
  const picker = main.querySelector('#destination');
  if (atlas && !picker.querySelector('#travel-atlas-options')) picker.insertAdjacentHTML('beforeend', atlasTravelOptions());
  picker.value = place?.id ?? '';
  const map = main.querySelector('#travel-map');
  map.innerHTML = travelMap(place);
  main.querySelector('#travel-tray').innerHTML = travelTray(place);
  connectMap(map, view);
}

function renderTravel() {
  const place = selectedTravelPlace();
  return '<section class="travel-view" aria-labelledby="travel-title"><h1 class="travel-title" id="travel-title">Travel mode</h1><div id="travel-map" class="map-frame travel-map">' +
    travelMap(place) + '</div><div class="travel-picker"><div class="travel-picker-top">' +
    '<label for="destination">Destination</label><a href="#explore">' + icon('back', 14) + ' Explore</a></div>' +
    '<select id="destination"><option value="">Choose or tap the map</option>' +
    '<optgroup label="Available to practice">' + travelOptions(countries) + '</optgroup>' + atlasTravelOptions() +
    '</select></div><div id="travel-tray" aria-live="polite">' + travelTray(place) + '</div></section>';
}

function renderProgress(topic = progressTab) {
  const studied = Object.values(progress.cards).filter(card => card.box > 0).length;
  const accuracy = progress.answered ? Math.round(progress.correct / progress.answered * 100) + '%' : '—';
  const today = localDay();
  const week = Array.from({ length: 7 }, (_, index) => shiftDay(today, index - 6));
  const stats = [['flame', streak(progress), 'Day streak'], ['bolt', progress.xp, 'Total XP'], ['check', accuracy, 'Answer accuracy'],
    ['globe', studied, 'Cards remembered'], ['book', Object.keys(progress.lessons).length + ' / ' + lessons.length, 'Lessons completed'],
    ['spark', Object.keys(progress.daily).length, 'Daily challenges']];
  const summary = '<div class="stat-grid">' + stats.map(([glyph, value, label]) =>
      '<div class="panel stat"><span class="tile-icon mint">' + icon(glyph) + '</span><strong>' + value + '</strong><span>' + label + '</span></div>').join('') +
    '</div>';
  const activity = '<section class="panel panel-body activity"><h2>Last seven days</h2><div class="week">' + week.map(day => {
      const date = new Date(day + 'T12:00:00');
      return '<div class="weekday"><span>' + date.toLocaleDateString('en', { weekday: 'short' }) +
        '</span><span class="day-mark' + (progress.days[day] ? ' practiced' : '') + '" aria-label="' + (progress.days[day] ? 'Practice completed' : 'No completed practice') +
        '">' + (progress.days[day] ? icon('check', 19) : date.getDate()) + '</span></div>';
    }).join('') + '</div><p class="muted">Finish a quiz or practice session to mark a practice day.</p></section>';
  const badges = () => pagedList(achievements, item => {
    const earned = item.earned(progress);
    return '<article class="panel achievement"><span class="tile-icon ' + (earned ? 'yellow' : 'neutral') + '">' + icon(item.icon) +
      '</span><div class="achievement-copy"><div><h3>' + item.title + '</h3><small>' +
      (earned ? 'Earned' : 'Locked') + '</small></div><p>' + item.description + '</p></div></article>';
  }, 'Achievement');
  return '<div class="narrow list-view">' + heading('Your progress', 'Track your practice and achievements.') +
    tabs('Progress views', 'progress', topic, [['stats', 'Stats'], ['activity', 'Activity'], ['badges', 'Badges']]) +
    (topic === 'stats' ? summary : topic === 'activity' ? activity : badges()) +
    (topic === 'stats' ? '<a class="text-link" href="#about">About &amp; map credits</a>' : '') + '</div>';
}

function startSession(id) {
  const day = localDay();
  const quickNumber = /^quick-(0|[1-9]\d*)$/.test(id) ? Number(id.slice(6)) : null;
  const quick = Number.isSafeInteger(quickNumber) && quickNumber <= progress.quickCompleted;
  const lesson = lessons.find(item => item.id === id);
  const destination = countries.find(item => 'travel-' + item.id === id);
  let keys;
  let title;
  let home = '#learn';
  if (quick) {
    title = 'Quick quiz';
    keys = quickKeys(quickNumber);
    home = '#quick';
  } else if (id === 'us-states-grand') {
    title = 'Grand States Quiz';
    keys = shuffle(collections.state).slice(0, 10).map(state => 'state:' + state.id);
    home = '#us-states';
  } else if (lesson) {
    title = lesson.title + ' · Quick recall';
    keys = recallKeys(lesson, studyLesson?.id === id ? studyLesson.ids : shuffle(lesson.ids));
    home = '#lesson/' + lesson.id;
  } else if (destination) {
    title = 'Travel practice · ' + destination.name;
    keys = ['country', 'capital', 'flag'].map(kind => kind + ':' + destination.id).filter(key => questions[key]);
    home = '#travel';
  } else if (id === 'daily') {
    title = 'Daily challenge';
    home = '#quick';
    keys = progress.daily[day] ? [] : dailyKeys(progress, day);
  } else if (id === 'review') {
    title = 'Review practice';
    keys = reviewKeys(progress, day).slice(0, 10);
  } else {
    return null;
  }
  return { id, day, title, home, lesson, destination, quick, quickNumber, keys: orderQuiz(keys), total: keys.length, index: 0, repeated: new Set(), attempts: [], correct: 0, xp: 0 };
}

function answerPrompt(question) {
  if (question.kind === 'capital') {
    if (question.place.capitalQuestion) return question.place.capitalQuestion;
    return question.place.id === 'ZA' ? 'What is the executive capital of South Africa?' : 'What is the capital of ' + question.place.name + '?';
  }
  if (question.kind === 'flag') return 'Which country uses this flag?';
  return 'Find ' + question.place.name + ' on the map';
}

function questionHint(question) {
  if (question.kind === 'flag') return question.place.flagHint;
  if (question.kind === 'capital') return 'The answer starts with “' + question.answer[0] + '”. ' + question.place.hint;
  return question.place.hint;
}

function renderQuickReview(active) {
  const firstAttempts = new Map();
  const correctKeys = new Set();
  for (const { key, answer } of active.attempts) {
    if (!firstAttempts.has(key)) firstAttempts.set(key, answer);
    if (answer === questions[key].answer) correctKeys.add(key);
  }
  const index = active.reviewIndex;
  const total = firstAttempts.size;
  const [key, guess] = [...firstAttempts][index];
  const { kind, place, answer } = questions[key];
  const correct = guess === answer;
  const recovered = !correct && correctKeys.has(key);
  const status = correct ? 'Correct' : recovered ? 'Correct on retry' : 'Missed';
  const label = kind === 'capital' ? 'Capital of ' + place.name : kind === 'flag' ? 'Flag' : 'Map location';
  const region = countryRegions.find(([code]) => code === place.region)?.[1];
  const marker = kind === 'capital'
    ? { name: answer, coordinates: project(...capitalCoordinates[place.id]) }
    : place;
  const [x, y] = marker.coordinates ?? project(place.lon, place.lat);
  const view = focusMap(x, y, 3.8, { width: 960, height: 460, margin: 120 });
  return '<section class="quick-session answer-review"><div class="review-heading">' +
    '<h1 id="review-title" tabindex="-1">Review answers</h1><span>' + (index + 1) + ' of ' + total + '</span></div>' +
    '<article class="panel review-card" aria-labelledby="review-place">' +
    '<div class="review-meta"><span class="review-topic">' + escape(label) + '</span>' +
    '<span class="review-status ' + (correct || recovered ? 'review-right' : 'review-missed') + '">' +
    (correct || recovered ? icon('check', 15) : '') + status + '</span></div>' +
    '<div class="review-identity"><div><h2 id="review-place" tabindex="-1">' + escape(place.name) +
    '</h2><p>' + escape(region) + '</p></div>' + flagImage(place, 'Flag of ' + place.name) + '</div>' +
    (atlas ? '<div class="map-frame">' + worldMap(atlas, { mode: 'review', active: place.id, markers: [marker],
      view, showLabels: true }) + '</div>' : '') +
    '<div class="review-facts"><p>' + (kind === 'capital' && !correct ? 'Correct answer' : 'Capital') +
    ' <strong>' + escape(place.capital) + '</strong></p>' +
    (correct ? '' : '<p class="review-guess">You guessed ' + escape(guess) + '</p>') +
    '<p>' + escape(place.hint) + '</p></div></article>' +
    '<div class="review-actions"><button class="button secondary" type="button" data-review="back">Back to results</button>' +
    '<button class="button secondary" type="button" data-review-step="-1" aria-label="Previous answer"' +
    (index === 0 ? ' disabled' : '') + '>' + icon('back', 20) + '</button>' +
    '<button class="button primary" type="button" data-review-step="1"' +
    (index === total - 1 ? ' disabled' : '') + '>Next answer ' + icon('arrow', 18) + '</button></div></section>';
}

function stepReview(direction) {
  if (!session?.reviewOpen) return;
  const last = new Set(session.attempts.map(({ key }) => key)).size - 1;
  const index = session.reviewIndex + direction;
  if (index < 0 || index > last) return;
  session.reviewIndex = index;
  render('card');
  main.querySelector('#review-place').focus({ preventScroll: true });
}

function renderQuickResult(active) {
  if (active.reviewOpen) return renderQuickReview(active);
  const days = streak(progress);
  const learned = active.attempts.map(({ key, answer }) => questions[key].answer === answer ? questions[key] : null)
    .find(question => question?.kind === 'country');
  const takeaway = learned ? '<p class="round-takeaway">You found ' + escape(learned.place.name) + ' on the map.</p>' : '';
  return '<section class="quick-session quick-result"><div class="score-sheet"><h1 id="quick-result-title" tabindex="-1">Quick quiz complete</h1>' +
    '<strong class="round-score">' + active.correct + '/' + active.attempts.length + '</strong><span class="round-score-label">Correct answers</span>' +
    '<div class="round-totals"><div><strong>' + active.xp + ' XP</strong><span>This round</span></div><div><strong>' +
    days + (days === 1 ? ' day' : ' days') + '</strong><span>Streak</span></div></div></div>' +
    takeaway + button('Keep learning', '#quick', 'arrow', 'primary round-next') +
    '<div class="result-links"><button class="hint-button review-link" type="button" data-review="open">Review answers</button>' +
    '<button class="hint-button" type="button" data-share-results>' + icon('share', 18) + ' <span>Share results</span></button>' +
    '</div><span class="share-status" role="status"></span></section>';
}

async function shareResults(active, target) {
  const days = streak(progress);
  const result = {
    title: 'Where in the World?',
    text: 'I got ' + active.correct + '/' + active.attempts.length + ' correct in Where in the World? 🌍\n' +
      '🔥 Streak: ' + days + (days === 1 ? ' day' : ' days') + ' · +' + active.xp + ' XP this round',
    url: shareUrl,
  };
  if (navigator.share) {
    try {
      await navigator.share(result);
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  const message = result.text + '\n' + result.url;
  try {
    await navigator.clipboard.writeText(message);
    target.querySelector('span').textContent = 'Copied!';
    const status = target.closest('.quick-result').querySelector('.share-status');
    status.textContent = 'Results copied to clipboard.';
  } catch {
    window.prompt('Copy your results to share them', message);
  }
}

function quizMapView(markers) {
  const coordinates = markers.map(place => project(place.lon, place.lat));
  const xs = coordinates.map(([x]) => x);
  const ys = coordinates.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const zoom = Math.max(1, Math.min(4, 760 / (right - left + 24), 335 / (bottom - top + 24)));
  return focusMap((left + right) / 2, (top + bottom) / 2, zoom);
}

const continentNames = {
  Africa: 'Africa', Asia: 'Asia', Europe: 'Europe', Antarctica: 'Antarctica',
  'North America': 'North America', 'South America': 'South America',
};
const ambiguousContinents = new Set(['RU', 'TR', 'KZ', 'EG', 'AZ', 'GE', 'ID', 'FR']);

function mapAreaAnswer(kind) {
  if (kind === 'country') {
    const names = new Map(countries.map(place => [place.id, place.name]));
    return ([code, , label]) => names.get(code) ?? label;
  }
  if (kind === 'continent') {
    return ([code, , , , , , continent]) => {
      if (code === 'AU' || code === 'PG') return 'Australian continent';
      if (!ambiguousContinents.has(code)) return continentNames[continent];
    };
  }
}

function renderPractice(active) {
  if (!active.keys.length) {
    const daily = active.id === 'daily';
    return '<div class="narrow">' + heading(active.title, daily ? 'Today’s challenge is complete. A new one will be ready tomorrow.' :
      'You’re caught up. Keep learning and come back when more cards are due.', ['Learning path', '#learn']) + '</div>';
  }
  if (active.done) {
    if (active.quick) return renderQuickResult(active);
    return '<section class="narrow panel panel-body result"><span class="tile-icon yellow">' + icon('trophy', 34) +
      '</span><h1>Practice complete</h1><p>' + active.title + '</p><div class="result-stats"><div><strong>' + active.correct + ' / ' +
      active.keys.length + '</strong><span>Correct answers</span></div><div><strong>+' + active.xp +
      '</strong><span>XP earned</span></div></div><div class="action-row">' + button('Keep learning', active.lesson?.kind === 'state' || active.id === 'us-states-grand' ? '#us-states' : '#learn') +
      (active.lesson?.kind === 'state' ? button('Grand States Quiz', '#practice/us-states-grand', '', 'secondary') :
        button('View progress', '#progress', '', 'secondary')) + '</div></section>';
  }
  const question = questions[active.keys[active.index]];
  const options = optionsFor(question, active.index, active.total);
  const onMap = ['country', 'continent', 'ocean'].includes(question.kind);
  const markers = options.map(name => collections[question.kind].find(place => place.name === name));
  const stateQuestion = question.kind === 'state';
  const stateMapVisible = stateQuestion && !active.textClues;
  const textCapital = stateQuestion && active.textClues;
  const revealedAnswer = textCapital ? question.place.capital : question.answer;
  const hint = textCapital ? 'The capital starts with “' + question.place.capital[0] + '”.' : questionHint(question);
  const mapQuestion = onMap && Boolean(atlas) && !active.textClues;
  const answered = Boolean(active.response);
  const defaultView = active.quick && mapQuestion ? quizMapView(markers) : undefined;
  const mapView = active.response?.mapView ?? defaultView;
  const mapFeedback = answered && mapQuestion ? {
    point: (active.response.correct && active.response.point) || project(question.place.lon, question.place.lat),
    guess: active.response.correct ? null : active.response.point,
    correct: active.response.correct,
  } : null;
  const percent = Math.floor(active.index / active.keys.length * 100);
  const prompt = textCapital ? 'Which city is the capital of ' + question.place.name + '?' : onMap && !mapQuestion ? 'Which description fits ' + question.place.name + '?' :
    active.quick && mapQuestion ? 'Find ' + question.place.name + '.' : answerPrompt(question);
  const exit = '<a class="back-link" href="' + active.home + '">' + icon('back', 18) + ' Exit quiz</a>';
  const toolbar = active.quick ? '<div class="quick-quiz-top">' +
    roundProgress('Quiz', active.index, active.keys.length) + exit + '</div>' :
    '<div class="practice-toolbar">' + exit + '<div class="practice-meta"><strong>' + active.title + '</strong><span>Question ' +
    (active.index + 1) + ' of ' + active.keys.length + '</span></div></div>' +
    '<div class="progress-track" role="progressbar" aria-label="Questions answered" aria-valuenow="' + percent +
    '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + percent + '%"></span></div>';
  return '<div class="narrow practice' + (active.quick ? ' quick-session quick-quiz' : '') + '">' + toolbar +
    '<section class="panel quiz-card"><div class="panel-body question-heading"><h1 id="question-title" tabindex="-1">' + prompt + '</h1></div>' +
    (stateMapVisible ? '<div class="map-frame">' + stateMap(answered ? question.place.id : '', !answered, active.response?.mapView) + '</div>' :
      mapQuestion ? '<div class="map-frame' + (answered ? ' map-answered' : '') + '">' + worldMap(atlas, {
      mode: answered ? 'quiz-answered' : 'quiz', active: answered && question.kind === 'country' ? question.place.id : '', markers,
      areaAnswer: answered ? undefined : mapAreaAnswer(question.kind), mapFeedback, view: mapView,
    }) + '</div>' : question.kind === 'flag' ? '<div class="quiz-flag">' +
      flagImage(question.place, question.place.flagHint, 'quiz-flag-image') + '</div>' : '') +
    '<div class="panel-body">' + (answered ? '' : mapQuestion || stateMapVisible ?
      '<p class="map-instruction">' + (question.kind === 'ocean' ? 'Tap a marker on the water.' : 'Tap a place on the map.') + '</p>' :
      '<div class="choices">' + options.map((option, index) => '<button type="button" class="choice" data-answer="' +
        escape(option) + '">' + escape(stateQuestion ? markers[index].capital : onMap ? markers[index].hint : option) + '</button>').join('') + '</div>') +
    (answered ? '<div class="feedback ' + (active.response.correct ? 'good' : 'miss') + '" id="answer-feedback" tabindex="-1"><strong>' +
      (active.response.correct ? 'Correct!' : 'The answer is ' + escape(revealedAnswer) + '.') + '</strong><p>' +
      (question.kind === 'capital' ? question.place.capitalFact : question.kind === 'flag' ? question.place.flagHint :
        question.place.fact ?? question.place.hint) + '</p></div><div class="action-row"><button type="button" class="button primary push" data-next>' +
        (active.index + 1 === active.keys.length ? 'See results' : 'Continue') + icon('arrow', 18) + '</button></div>' :
      '<div class="quiz-tools"><button class="hint-button" type="button" data-hint aria-controls="quiz-hint" aria-expanded="' + Boolean(active.hintVisible) +
      '">' + icon('bulb', 18) + '<span>' + (active.hintVisible ? 'Hide hint' : 'Show a hint') + '</span></button>' +
      ((onMap && atlas || stateQuestion) ? '<button class="hint-button map-mode" type="button" data-map-mode>' +
        (active.textClues ? 'Use the map' : 'Use text clues') + '</button>' : '') + '</div>' +
      '<div role="status"><p class="hint-copy" id="quiz-hint"' + (active.hintVisible ? '' : ' hidden') + '>' +
      escape(hint) + '</p></div>') +
    '</div></section></div>';
}

function renderAbout() {
  return '<div class="narrow">' + heading('About this app', 'Geography practice at your own pace.', ['Progress', '#progress']) +
    tabs('About topics', 'about', aboutTab, [['data', 'Map & flags'], ['storage', 'Progress storage']]) +
    '<section class="panel panel-body">' + (aboutTab === 'data' ?
      '<h2>Data sources</h2><p>The curriculum covers 195 countries. Map boundaries are generalized.</p>' +
      '<p><a href="https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2">Natural Earth (public domain)</a> · ' +
      '<a href="https://github.com/lipis/flag-icons/tree/v7.6.0">flag-icons (MIT)</a> · <a href="./data/COUNTRY-DATA.md">Country data credits</a></p>' :
      '<h2>Progress storage</h2><p>Your progress stays in this browser. Clearing site data removes it.</p>') + '</section></div>';
}

function currentRoute() {
  const [page, id] = location.hash.slice(1).split('/');
  return [page || 'quick', id];
}

let tourPage;
let tourScroll;

function showTourPage(page) {
  if (tourPage === page) return;
  if (!tourPage) tourScroll = window.scrollY;
  tourPage = page;
  render();
  window.scrollTo(0, page ? 0 : tourScroll);
}

function render(transition = '') {
  const [route, id] = currentRoute();
  const page = tourPage === 'daily' || tourPage === 'quick-quiz' ? 'quick' : tourPage ?? route;
  document.body.dataset.route = page;
  const current = (page === 'practice' && (id?.startsWith('quick-') || id === 'daily')) || page === 'review-preview' ? 'quick' :
    ['atlas', 'travel', 'us-states'].includes(page) || id?.startsWith('us-states-') || id?.startsWith('travel-') ? 'explore' :
    page === 'lesson' || page === 'practice' ? 'learn' : page;
  nav.innerHTML = routes.map(([key, label, glyph]) =>
    '<a href="#' + key + '"' + (current === key ? ' aria-current="page"' : '') + '>' + icon(glyph, 19) + '<span>' + label + '</span></a>').join('');
  const days = streak(progress);
  headerStats.innerHTML = '<a href="#progress" title="View progress">' + days + '-day streak</a>' +
    '<button class="settings-trigger" type="button" data-open-settings aria-label="Settings" aria-haspopup="dialog">' + icon('settings', 20) + '</button>';
  let view;
  if (tourPage === 'quick-quiz') {
    view = renderPractice(startSession('quick-' + progress.quickCompleted));
  } else if (tourPage === 'quick' || tourPage === 'daily') {
    view = renderQuick(0);
  } else if (tourPage === 'learn') {
    view = renderLearn('basics');
  } else if (tourPage === 'progress') {
    view = renderProgress('stats');
  } else if (page === 'lesson') {
    const lesson = lessons.find(item => item.id === id);
    if (lesson) view = renderLesson(lesson);
  } else if (page === 'review-preview') {
    session ??= {
      quick: true, done: true, reviewOpen: true, reviewIndex: 0,
      attempts: [
        { key: 'country:BF', answer: 'Burkina Faso' },
        { key: 'flag:KH', answer: 'Cambodia' },
        { key: 'capital:BI', answer: 'Bujumbura' },
        { key: 'capital:BI', answer: 'Gitega' },
      ],
    };
    view = session.reviewOpen ? renderQuickReview(session) :
      '<section class="quick-session"><h1 id="quick-result-title" tabindex="-1">Review preview</h1>' +
      '<p>Try the review cards with sample answers.</p>' +
      '<button class="button primary" type="button" data-review="open">Review answers</button></section>';
  } else if (page === 'practice') {
    if (!session || session.id !== id) session = startSession(id);
    if (session) view = renderPractice(session);
  } else {
    const pages = { quick: renderQuick, learn: renderLearn, explore: renderExplore, atlas: renderAtlas, travel: renderTravel, 'us-states': renderStates, progress: renderProgress, about: renderAbout };
    if (Object.hasOwn(pages, page)) view = pages[page]();
  }
  main.dataset.transition = transition;
  main.innerHTML = (!canSave ? '<p class="storage-notice" role="status">Progress will last until you close or reload this page. Browser storage is unavailable.</p>' : '') +
    (view ?? '<div class="narrow">' + heading('Page not found', 'There’s more to explore on the learning path.', ['Learning path', '#learn']) + '</div>');
  connectMap(main);
}

function grade(answer, target, event) {
  if (currentRoute()[0] !== 'practice' || !session || session.done || session.response) return;
  const question = questions[session.keys[session.index]];
  const mapTarget = target.ownerSVGElement ? target : null;
  if (!question || (!mapTarget?.hasAttribute('data-map-answer') && !optionsFor(question, session.index, session.total).includes(answer))) return;
  const correct = answer === question.answer;
  const bounds = target.getBoundingClientRect();
  const pointer = event?.type === 'click' && event.detail > 0;
  const origin = pointer ? { x: event.clientX, y: event.clientY } :
    { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  const before = progress.xp;
  recordAnswer(progress, question.key, correct, session.hinted);
  session.correct += Number(correct);
  session.xp += progress.xp - before;
  let point;
  let mapView;
  if (mapTarget && question.kind === 'state' && correct) mapView = readMapView(mapTarget.ownerSVGElement);
  if (mapTarget && question.kind !== 'state') {
    const svg = mapTarget.ownerSVGElement;
    if (pointer) {
      const position = new DOMPoint(origin.x, origin.y).matrixTransform(svg.getScreenCTM().inverse());
      point = [position.x, position.y];
    } else {
      const place = collections[question.kind].find(item => item.name === answer);
      if (place) point = project(place.lon, place.lat);
    }
    const current = readMapView(svg);
    const bounds = svg.viewBox.baseVal;
    const [x, y] = (correct && point) || project(question.place.lon, question.place.lat);
    mapView = x > bounds.x + 28 && x < bounds.x + bounds.width - 28 &&
      y > bounds.y + 18 && y < bounds.y + bounds.height - 18 ? current : focusMap(480, 230, 1);
  }
  session.response = { correct, answer, point, mapView };
  if (session.quick) session.attempts.push({ key: question.key, answer });
  if (!correct) repeatMiss(session.keys, session.index, session.repeated);
  persist();
  render('feedback');
  document.querySelector('#answer-feedback').focus({ preventScroll: true });
  if (correct) celebrate(origin);
}

function nextQuestion() {
  if (!session?.response || session.done) return;
  session.index++;
  session.response = null;
  session.hinted = false;
  session.hintVisible = false;
  if (session.index === session.keys.length) {
    session.done = true;
    const day = localDay();
    progress.days[day] = (progress.days[day] ?? 0) + 1;
    if (session.quick && session.quickNumber === progress.quickCompleted) progress.quickCompleted++;
    if (session.lesson) progress.lessons[session.lesson.id] = true;
    if (session.destination) progress.destinations[session.destination.id] = true;
    if (session.id === 'daily') progress.daily[session.day] = true;
    persist();
  }
  render(session.done ? 'result' : 'card');
  if (session.done) {
    main.focus();
    window.scrollTo(0, 0);
    if (session.quick && session.attempts.length === 3 && session.correct === 3) celebrate();
  } else {
    document.querySelector('#question-title').focus();
  }
}

let reviewSwipe;
main.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.pointerType !== 'touch' || !event.target.closest('.review-card')) return;
  reviewSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, card: event.target.closest('.review-card') };
});
main.addEventListener('pointercancel', () => { reviewSwipe = undefined; });
main.addEventListener('pointerup', event => {
  if (reviewSwipe?.id !== event.pointerId) return;
  const { x, y, card } = reviewSwipe;
  reviewSwipe = undefined;
  if (!card.isConnected) return;
  const dx = event.clientX - x;
  if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(event.clientY - y) * 1.35) stepReview(dx < 0 ? 1 : -1);
});
main.addEventListener('keydown', event => {
  if (!event.target.closest('.answer-review') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  stepReview(event.key === 'ArrowRight' ? 1 : -1);
});

main.addEventListener('click', event => {
  const target = event.target.closest('button, [data-answer], [data-country], [data-map-answer]');
  if (!target) return;
  if (target.hasAttribute('data-answer')) grade(target.dataset.answer, target, event);
  else if (target.hasAttribute('data-map-answer')) grade(target.dataset.mapAnswer, target, event);
  else if (target.hasAttribute('data-next')) nextQuestion();
  else if (target.hasAttribute('data-travel-details')) {
    travelDetails = !travelDetails;
    target.setAttribute('aria-expanded', String(travelDetails));
    target.textContent = travelDetails ? 'Close details' : 'Details';
    main.querySelector('#travel-facts').hidden = !travelDetails;
  }
  else if (target.hasAttribute('data-share-results') && session?.done && session.quick) {
    void shareResults(session, target);
  }
  else if (target.hasAttribute('data-review') && session?.done && session.quick) {
    session.reviewOpen = target.dataset.review === 'open';
    session.reviewIndex = 0;
    render();
    main.querySelector(session.reviewOpen ? '#review-title' : '#quick-result-title').focus();
  } else if (target.hasAttribute('data-review-step')) {
    stepReview(Number(target.dataset.reviewStep));
  } else if (target.hasAttribute('data-map-mode')) {
    session.textClues = !session.textClues;
    render();
    main.querySelector('[data-map-mode]').focus();
  }
  else if (target.hasAttribute('data-hint')) {
    session.hinted = true;
    session.hintVisible = !session.hintVisible;
    target.setAttribute('aria-expanded', String(session.hintVisible));
    target.querySelector('span').textContent = session.hintVisible ? 'Hide hint' : 'Show a hint';
    main.querySelector('#quiz-hint').hidden = !session.hintVisible;
  } else if (target.matches('[data-quick-card]')) {
    studyIndex = Number(target.dataset.quickCard);
    render('card');
    main.querySelector('#quick-card-title').focus();
  } else if (target.matches('[data-study]')) {
    studyIndex = Number(target.dataset.study);
    render('card');
    main.querySelector('#lesson-place-title').focus({ preventScroll: true });
  } else if (target.matches('[data-page]')) {
    listPage = Number(target.dataset.page);
    render();
    main.querySelector('#list-position').focus();
  } else if (target.matches('[data-tab]')) {
    const { tab, value } = target.dataset;
    if (tab === 'learn') learnTab = value;
    if (tab === 'progress') progressTab = value;
    if (tab === 'place') {
      const currentMap = main.querySelector('[data-map-surface]');
      if (currentRoute()[0] === 'atlas' && currentMap) atlasView = readMapView(currentMap);
      placeTab = value;
    }
    if (tab === 'fact') factTab = value;
    if (tab === 'about') aboutTab = value;
    if (tab === 'map') {
      factTab = 'capital';
      mapTab = value;
      mapSelection = '';
      atlasView = undefined;
    }
    listPage = 0;
    render();
    main.querySelector('[data-tab="' + tab + '"][aria-pressed="true"]').focus();
  } else if (target.matches('[data-country]')) {
    const view = readMapView(target.ownerSVGElement);
    if (currentRoute()[0] === 'travel') {
      const code = target.dataset.country;
      if (code === progress.selected) return;
      progress.selected = code;
      travelDetails = false;
      persist();
      updateTravelDestination(view);
      return;
    }
    mapSelection = target.dataset.country;
    atlasView = view;
    main.querySelector('#place-select').value = mapSelection;
    updateExplore();
  }
});

main.addEventListener('keydown', event => {
  if (event.target.matches('g[data-answer]') && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    grade(event.target.dataset.answer, event.target);
  }
});

main.addEventListener('change', event => {
  if (event.target.id === 'country-region') {
    countryRegion = event.target.value;
    listPage = 0;
    main.querySelector('#country-lesson-list').innerHTML = countryLessonList();
    return;
  }
  if (event.target.id === 'destination') {
    progress.selected = event.target.value || null;
    travelDetails = false;
    persist();
    // Keep the native picker mounted while iOS dismisses its menu.
    updateTravelDestination();
    return;
  } else if (event.target.id === 'place-select') {
    mapSelection = event.target.value;
    atlasView = undefined;
    updateExplore();
    return;
  } else {
    return;
  }
  render();
  document.getElementById(event.target.id).focus();
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

window.addEventListener('hashchange', () => {
  clearConfetti();
  const [route, id] = currentRoute();
  if (route !== 'practice' || studyLesson?.id !== id) studyLesson = undefined;
  travelDetails = false;
  factTab = 'capital';
  atlasView = undefined;
  listPage = 0;
  placeTab = 'map';
  session = null;
  studyIndex = 0;
  render('card');
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

render();
setupOnboarding(storage, currentRoute()[0] !== 'review-preview', showTourPage);
fetch('./data/map.json?v=quiz-play').then(response => {
  if (!response.ok) throw new Error('Map unavailable');
  return response.json();
}).then(data => {
  atlas = data;
  if (tourPage) {
    render();
    return;
  }
  const [page] = currentRoute();
  if (page === 'travel') updateTravelDestination();
  else if (page === 'atlas') {
    if (mapTab === 'country') main.querySelector('#place-select').innerHTML = explorePickerOptions();
    updateExplore();
  } else render();
}).catch(() => {
  // Text clues still allow lessons and practice if the map file fails to load.
});
