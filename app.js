import { continents, countries, lessons, oceans } from './geography.js';
import {
  achievements, blankProgress, collections, dailyKeys, lessonKeys, localDay, optionsFor,
  questions, quickKeys, readProgress, recordAnswer, repeatMiss, reviewKeys, saveProgress, shiftDay, streak,
} from './learning.js';
import { escape, icon, project, worldMap } from './visuals.js';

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
let mapSelection = '';
let mapZoom = false;
let mapTab = 'country';

const routes = [
  ['quick', 'Quick', 'bolt'], ['learn', 'Learn', 'book'], ['explore', 'Explore', 'compass'],
  ['travel', 'Travel', 'plane'], ['progress', 'Progress', 'chart'],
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
    '</span><span class="lesson-description"><strong>' + lesson.title + '</strong><span>' + lesson.subtitle +
    '</span></span><span class="lesson-meta">' + (complete ? '<span class="completed">' + icon('check', 17) + ' Done</span>' :
      '<span>' + count + (lesson.kind === 'ocean' || lesson.kind === 'continent' ? ' places' : ' countries') + '</span>') +
    icon('chevron', 17) + '</span></a>';
}

function renderLearn() {
  const next = lessons.find(lesson => !progress.lessons[lesson.id]) ?? lessons[0];
  const due = reviewKeys(progress).length;
  const dailyDone = progress.daily[localDay()];
  return '<div class="intro"><h1>Learn the world.</h1><p>Build your geography confidence, one small lesson at a time.</p></div>' +
    '<div class="dashboard-grid"><div class="learning-column"><section class="hero">' +
    '<div class="hero-art">' + worldMap(atlas, { mode: 'hero' }) + '</div>' +
    '<div class="hero-content"><span class="hero-label">' + icon('compass', 17) + ' YOUR LEARNING PATH</span><h2>' + next.title +
    '</h2><p>' + next.subtitle + '</p>' + button('Start learning', '#lesson/' + next.id, 'arrow', 'lime') + '</div></section>' +
    '<section class="course-section"><div class="section-heading"><h2>Start with the basics</h2><span>' +
    lessons.slice(0, 5).filter(lesson => progress.lessons[lesson.id]).length + ' of 5 complete</span></div>' +
    '<div class="lesson-list">' + lessons.slice(0, 5).map(lessonCard).join('') + '</div></section>' +
    '<section class="course-section"><div class="section-heading"><h2>Explore by region</h2></div><div class="lesson-list">' +
    lessons.slice(5).map(lessonCard).join('') + '</div></section></div>' +
    '<aside class="dashboard-side"><section class="side-card daily-card"><div class="side-top"><span class="tile-icon yellow">' + icon('bolt', 26) +
    '</span><span class="time-chip">' + icon('clock', 15) + ' ~5 min</span></div>' +
    '<h2>Daily challenge</h2><p>' + (dailyDone ? 'You’ve finished today’s challenge. Come back tomorrow for a fresh set.' :
      'A short mix of map, capital and flag questions to keep what you learn fresh.') +
    '</p>' + button(dailyDone ? 'View progress' : 'Start challenge', dailyDone ? '#progress' : '#practice/daily', 'arrow', 'primary block') + '</section>' +
    '<section class="side-card review-card"><div class="side-top"><span class="tile-icon mint">' + icon('repeat', 25) +
    '</span><span class="review-count">' + due + ' due</span></div><h2>Review practice</h2><p>' +
    (due ? 'Revisit the places you missed or are due to practice again.' : 'Questions you miss or need to see again will appear here.') + '</p>' +
    (due ? button('Review now', '#practice/review', 'arrow', 'secondary block') : '') + '</section>' +
    '<section class="side-card travel-teaser"><div class="side-top"><span class="tile-icon peach">' + icon('plane', 24) +
    '</span></div><h2>Going somewhere?</h2><p>Get to know your destination before you go.</p>' +
    button('Travel mode', '#travel', 'arrow', 'secondary block') + '</section></aside></div>';
}

function flagImage(place, alt, className = 'flag') {
  return '<img class="' + className + '" src="./data/flags/' + place.id.toLowerCase() +
    '.svg" width="64" height="48" alt="' + escape(alt) + '">';
}

function placeDetails(place, kind) {
  if (kind === 'continent' || kind === 'ocean') return '<p>' + place.fact + '</p>';
  const region = place.region === 'OC' ? 'Oceania' : continents.find(item => item.id === place.region).name;
  return '<div class="place-identity">' + flagImage(place, 'Flag of ' + place.name) +
    '<div><span class="muted">' + region + '</span><h2>' + place.name + '</h2></div></div><dl class="facts"><div><dt>Capital</dt><dd>' +
    place.capital + '</dd></div><div><dt>Find it</dt><dd>' + place.hint + '</dd></div><div><dt>Flag</dt><dd>' + place.flagHint +
    '</dd></div></dl>' + (place.id === 'ZA' ? '<p class="muted">' + place.capitalFact + '</p>' : '');
}

function placeMap(place, kind, zoom = false) {
  let viewBox;
  if (zoom) {
    const [x, y] = project(place.lon, place.lat);
    viewBox = (x - 145) + ' ' + (y - 88) + ' 290 176';
  }
  return worldMap(atlas, { active: kind === 'country' ? place.id : '', markers: [place], viewBox });
}

function renderQuick() {
  const keys = quickKeys(progress.quickCompleted);
  const { kind, place } = questions[keys[studyIndex]];
  const last = studyIndex === keys.length - 1;
  const detail = {
    country: ['Find it on the map', place.hint],
    capital: ['Remember the capital', place.capitalFact],
    flag: ['Recognize the flag', place.flagHint],
  }[kind];
  return '<section class="quick-session">' +
    heading('Quick start', 'Read each card, then answer a short quiz on what you just learned.') +
    '<p class="quick-step"><strong>Training</strong><span>Card ' + (studyIndex + 1) + ' of ' + keys.length + '</span></p>' +
    '<article class="panel quick-card"><div class="panel-body"><p class="quick-skill">' + detail[0] +
    '</p><h2 id="quick-card-title" tabindex="-1">' + place.name + '</h2><p class="quick-fact">' + detail[1] + '</p></div>' +
    (kind === 'flag' ? '<div class="quiz-flag">' + flagImage(place, 'Flag of ' + place.name, 'quiz-flag-image') + '</div>' :
      '<div class="map-frame">' + placeMap(place, 'country') + '</div>') + '</article>' +
    '<div class="action-row quick-actions">' +
    (studyIndex ? '<button class="button secondary" type="button" data-quick-card="' + (studyIndex - 1) + '">' + icon('back', 18) + ' Previous</button>' : '') +
    (last ? button('Start quiz', '#practice/quick-' + progress.quickCompleted, 'arrow', 'primary push') :
      '<button class="button primary push" type="button" data-quick-card="' + (studyIndex + 1) + '">Next card ' + icon('arrow', 18) + '</button>') +
    '</div><a class="text-link" href="#learn">Browse all lessons</a></section>';
}

function renderLesson(lesson) {
  const collection = collections[lesson.kind] ?? countries;
  const place = collection.find(item => item.id === lesson.ids[studyIndex]);
  const country = Boolean(place.capital);
  return '<div class="narrow">' + heading(lesson.title, 'Study each place at your own pace, then try it from memory.', ['Learning path', '#learn']) +
    '<div class="study-top"><strong>Place ' + (studyIndex + 1) + ' of ' + lesson.ids.length + '</strong><div class="study-dots" aria-label="Choose a study card">' +
    lesson.ids.map((_, index) => '<button class="study-dot" type="button" data-study="' + index + '" aria-label="Study place ' + (index + 1) +
      '"' + (index === studyIndex ? ' aria-current="true"' : '') + '>' + (index + 1) + '</button>').join('') + '</div></div>' +
    '<article class="panel study-card"><div class="map-frame">' + placeMap(place, country ? 'country' : lesson.kind, mapZoom) +
    '<button type="button" class="map-toggle" data-zoom>' + (mapZoom ? 'World view' : 'Zoom in') + '</button></div><div class="panel-body">' +
    (country ? '' : '<h2>' + place.name + '</h2>') + placeDetails(place, lesson.kind === 'region' ? 'country' : lesson.kind) +
    '</div></article><div class="action-row">' + (studyIndex ? '<button class="button secondary" type="button" data-study="' + (studyIndex - 1) + '">' + icon('back', 18) + ' Previous</button>' : '') +
    (studyIndex < lesson.ids.length - 1 ? '<button class="button primary push" type="button" data-study="' + (studyIndex + 1) +
      '">Next place ' + icon('arrow', 18) + '</button>' : button('Start practice', '#practice/' + lesson.id)) + '</div>' +
    (studyIndex < lesson.ids.length - 1 ? '<a class="text-link" href="#practice/' + lesson.id + '">I’m ready to practice</a>' : '') + '</div>';
}

function renderExplore() {
  const places = mapTab === 'country' ? countries : collections[mapTab];
  const place = places.find(item => item.id === mapSelection);
  const known = atlas?.countries.find(([code]) => code === mapSelection);
  const options = mapTab === 'country' && atlas
    ? atlas.countries.map(([code, , name]) => ({ id: code, name })).sort((a, b) => a.name.localeCompare(b.name)) : places;
  let viewBox;
  if (mapZoom && place) {
    const [x, y] = project(place.lon, place.lat);
    viewBox = (x - 145) + ' ' + (y - 88) + ' 290 176';
  }
  return heading('Explore the world', 'Pick a place to see where it is. You can also tap countries directly on the map.') +
    '<div class="segmented" aria-label="Map category">' + [['country','Countries'], ['continent','Continents'], ['ocean','Oceans']].map(([id, label]) =>
      '<button type="button" data-map-tab="' + id + '" aria-pressed="' + (mapTab === id) + '">' + label + '</button>').join('') +
    '</div><div class="explore-grid"><section class="panel"><div class="panel-body atlas-controls"><label for="place-select">Find a place</label>' +
    '<select id="place-select"><option value="">Choose a place</option>' + options.map(item =>
      '<option value="' + item.id + '"' + (item.id === mapSelection ? ' selected' : '') + '>' + escape(item.name) + '</option>').join('') +
    '</select></div><div class="map-frame">' + worldMap(atlas, {
      mode: mapTab === 'country' ? 'atlas' : 'study', active: mapTab === 'country' ? mapSelection : '',
      markers: place ? [place] : [], viewBox,
    }) + (place ? '<button type="button" class="map-toggle" data-zoom>' + (mapZoom ? 'World view' : 'Zoom in') + '</button>' : '') +
    '</div></section><aside class="panel panel-body atlas-details" aria-live="polite">' +
    (place ? (mapTab === 'country' ? placeDetails(place, 'country') : '<h2>' + place.name + '</h2><p>' + place.fact + '</p>') :
      known ? '<h2>' + escape(known[2]) + '</h2><p>Highlighted on the world map.</p>' :
        '<span class="tile-icon mint">' + icon('compass', 28) + '</span><h2>Choose a place</h2><p>See its location and read a short guide for places covered in the lessons.</p>') +
    '</aside></div>';
}

function renderTravel() {
  const place = countries.find(item => item.id === progress.selected);
  return heading('Travel mode', 'Get familiar with a destination’s location, capital and flag.') +
    '<div class="explore-grid"><section class="panel"><div class="panel-body atlas-controls"><label for="destination">Your destination</label>' +
    '<select id="destination"><option value="">Choose a country</option>' + [...countries].sort((a, b) => a.name.localeCompare(b.name)).map(item =>
      '<option value="' + item.id + '"' + (place?.id === item.id ? ' selected' : '') + '>' + escape(item.name) + '</option>').join('') +
    '</select></div><div class="map-frame">' + (place ? placeMap(place, 'country', mapZoom) : worldMap(atlas)) +
    (place ? '<button type="button" class="map-toggle" data-zoom>' + (mapZoom ? 'World view' : 'Zoom in') + '</button>' : '') +
    '</div></section><aside class="panel panel-body atlas-details">' +
    (place ? placeDetails(place, 'country') + button(progress.destinations[place.id] ? 'Practice again' : 'Practice this destination', '#practice/travel-' + place.id) :
      '<span class="tile-icon peach">' + icon('plane', 28) + '</span><h2>Pick a destination</h2><p>Choose from ' + countries.length + ' countries to open a short guide and a practice session.</p>') +
    '</aside></div>';
}

function renderProgress() {
  const studied = Object.values(progress.cards).filter(card => card.box > 0).length;
  const accuracy = progress.answered ? Math.round(progress.correct / progress.answered * 100) + '%' : '—';
  const today = localDay();
  const week = Array.from({ length: 7 }, (_, index) => shiftDay(today, index - 6));
  const stats = [['flame', streak(progress), 'Day streak'], ['bolt', progress.xp, 'Total XP'], ['check', accuracy, 'Answer accuracy'],
    ['globe', studied, 'Cards remembered'], ['book', Object.keys(progress.lessons).length + ' / ' + lessons.length, 'Lessons completed'],
    ['spark', Object.keys(progress.daily).length, 'Daily challenges']];
  return heading('Your progress', 'See what you’ve learned and build a rhythm that works for you.') +
    '<div class="stat-grid">' + stats.map(([glyph, value, label]) =>
      '<div class="panel stat"><span class="tile-icon mint">' + icon(glyph) + '</span><strong>' + value + '</strong><span>' + label + '</span></div>').join('') +
    '</div><section class="panel panel-body activity"><h2>Last seven days</h2><div class="week">' + week.map(day => {
      const date = new Date(day + 'T12:00:00');
      return '<div class="weekday"><span>' + date.toLocaleDateString('en', { weekday: 'short' }) +
        '</span><span class="day-mark' + (progress.days[day] ? ' practiced' : '') + '" aria-label="' + (progress.days[day] ? 'Practice completed' : 'No completed practice') +
        '">' + (progress.days[day] ? icon('check', 19) : date.getDate()) + '</span></div>';
    }).join('') + '</div><p class="muted">Finish a lesson, review, travel session or daily challenge to mark a practice day.</p></section>' +
    '<section class="course-section"><div class="section-heading"><h2>Achievements</h2><span>' + achievements.filter(item => item.earned(progress)).length +
    ' of ' + achievements.length + ' earned</span></div><div class="achievement-grid">' + achievements.map(item => {
      const earned = item.earned(progress);
      return '<article class="panel achievement"><span class="tile-icon ' + (earned ? 'yellow' : 'neutral') + '">' + icon(item.icon) +
        '</span><div><h3>' + item.title + '</h3><p>' + item.description + '</p><small>' + (earned ? 'Earned' : 'Locked') + '</small></div></article>';
    }).join('') + '</div></section>';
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
  } else if (lesson) {
    title = lesson.title;
    keys = lessonKeys(lesson);
    home = '#lesson/' + lesson.id;
  } else if (destination) {
    title = 'Travel practice · ' + destination.name;
    keys = ['country', 'capital', 'flag'].map(kind => kind + ':' + destination.id);
    home = '#travel';
  } else if (id === 'daily') {
    title = 'Daily challenge';
    keys = progress.daily[day] ? [] : dailyKeys(progress, day);
  } else if (id === 'review') {
    title = 'Review practice';
    keys = reviewKeys(progress, day).slice(0, 10);
  } else {
    return null;
  }
  return { id, day, title, home, lesson, destination, quick, quickNumber, keys, index: 0, repeated: new Set(), correct: 0, xp: 0 };
}

function answerPrompt(question) {
  if (question.kind === 'capital') {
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

function renderPractice(active) {
  if (!active.keys.length) {
    const daily = active.id === 'daily';
    return '<div class="narrow">' + heading(active.title, daily ? 'Today’s challenge is complete. A new one will be ready tomorrow.' :
      'You’re caught up. Keep learning and come back when more cards are due.', ['Learning path', '#learn']) + '</div>';
  }
  if (active.done) {
    return '<section class="narrow panel panel-body result"><span class="tile-icon yellow">' + icon('trophy', 34) +
      '</span><h1>Practice complete</h1><p>' + active.title + '</p><div class="result-stats"><div><strong>' + active.correct + ' / ' +
      active.keys.length + '</strong><span>Correct answers</span></div><div><strong>+' + active.xp +
      '</strong><span>XP earned</span></div></div><div class="action-row">' + (active.quick ? button('Next quick session', '#quick') : button('Keep learning', '#learn')) +
      button('View progress', '#progress', '', 'secondary') + '</div></section>';
  }
  const question = questions[active.keys[active.index]];
  const options = optionsFor(question, active.index);
  const onMap = ['country', 'continent', 'ocean'].includes(question.kind);
  const markers = options.map(name => collections[question.kind].find(place => place.name === name));
  const mapQuestion = onMap && Boolean(atlas) && !active.textClues;
  const answered = Boolean(active.response);
  const percent = Math.floor(active.index / active.keys.length * 100);
  return '<div class="narrow practice"><a class="back-link" href="' + active.home + '">' + icon('back', 18) + ' Leave practice</a>' +
    '<div class="practice-meta"><strong>' + active.title + '</strong><span>Question ' + (active.index + 1) + ' of ' + active.keys.length +
    '</span></div><div class="progress-track" role="progressbar" aria-label="Questions answered" aria-valuenow="' + percent +
    '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + percent + '%"></span></div>' +
    '<section class="panel quiz-card"><div class="panel-body"><h1 id="question-title" tabindex="-1">' + (onMap && !mapQuestion ? 'Which description fits ' + question.place.name + '?' : answerPrompt(question)) + '</h1>' +
    (mapQuestion ? '<p>Choose a numbered marker or tap its number below.</p>' : '') +
    (onMap && atlas && !answered ? '<button class="hint-button map-mode" type="button" data-map-mode>' +
      (active.textClues ? 'Use the map' : 'Use text clues') + '</button>' : '') + '</div>' +
    (mapQuestion ? '<div class="map-frame' + (answered ? ' map-answered' : '') + '">' + worldMap(atlas, {
      mode: answered ? 'quiz-answered' : 'quiz', active: answered && question.kind === 'country' ? question.place.id : '', markers,
    }) + '</div>' : question.kind === 'flag' ? '<div class="quiz-flag">' +
      flagImage(question.place, question.place.flagHint, 'quiz-flag-image') + '</div>' : '') +
    '<div class="panel-body"><div class="choices' + (mapQuestion ? ' map-choices' : '') + '">' + options.map((option, index) => {
      const result = answered ? option === question.answer ? ' is-correct' : option === active.response.answer ? ' is-incorrect' : '' : '';
      return '<button type="button" class="choice' + result + '" data-answer="' + escape(option) + '"' +
        (answered ? ' disabled' : '') + '>' + escape(mapQuestion ? 'Marker ' + (index + 1) : onMap ? markers[index].hint : option) +
        (result === ' is-correct' ? icon('check', 18) : '') + '</button>';
    }).join('') + '</div>' +
    (answered ? '<div class="feedback ' + (active.response.correct ? 'good' : 'miss') + '" id="answer-feedback" tabindex="-1"><strong>' +
      (active.response.correct ? 'Correct!' : 'The answer is ' + escape(question.answer) + '.') + '</strong><p>' +
      (question.kind === 'capital' ? question.place.capitalFact : question.kind === 'flag' ? question.place.flagHint :
        question.place.fact ?? question.place.hint) + '</p></div><div class="action-row"><button type="button" class="button primary push" data-next>' +
        (active.index + 1 === active.keys.length ? 'See results' : 'Continue') + icon('arrow', 18) + '</button></div>' :
      '<button class="hint-button" type="button" data-hint aria-expanded="' + Boolean(active.hinted) + '">' + icon('bulb', 18) +
      (active.hinted ? 'Hint shown' : 'Show a hint') + '</button>' + (active.hinted ? '<p class="hint-copy" role="status">' + questionHint(question) + '</p>' : '')) +
    '</div></section></div>';
}

function renderAbout() {
  return '<div class="narrow">' + heading('About this app', 'Geography practice at your own pace.', ['Learning path', '#learn']) +
    '<section class="panel panel-body"><h2>Map and data credits</h2><p>The Equal Earth world map uses public-domain Natural Earth boundaries at 1:110 million scale (version 5.1.2). The low-resolution map generalizes borders and coastlines, omits some small islands, and may differ from other sources on disputed areas.</p>' +
    '<p><a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth terms of use</a> · <a href="https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2">Natural Earth source data</a> · <a href="https://github.com/lipis/flag-icons/tree/v7.6.0">flag-icons (MIT)</a></p>' +
    '<h2>Progress storage</h2><p>Your answers and progress are stored in this browser. Clearing site data removes them. There is no account or server-side tracking.</p></section></div>';
}

function currentRoute() {
  const [page, id] = location.hash.slice(1).split('/');
  return [page || 'quick', id];
}

function render() {
  const [page, id] = currentRoute();
  const current = page === 'practice' && id?.startsWith('quick-') ? 'quick' :
    page === 'lesson' || page === 'practice' ? 'learn' : page;
  nav.innerHTML = routes.map(([key, label, glyph]) =>
    '<a href="#' + key + '"' + (current === key ? ' aria-current="page"' : '') + '>' + icon(glyph, 19) + '<span>' + label + '</span></a>').join('');
  headerStats.innerHTML = '<a href="#progress" title="Current streak">' + icon('flame', 20) + '<span>' + streak(progress) +
    '<span class="stat-unit"> days</span></span></a><a href="#progress" title="Total experience">' + icon('bolt', 18) +
    '<span>' + progress.xp + '<span class="stat-unit"> XP</span></span></a>';
  let view;
  if (page === 'lesson') {
    const lesson = lessons.find(item => item.id === id);
    if (lesson) view = renderLesson(lesson);
  } else if (page === 'practice') {
    if (!session || session.id !== id) session = startSession(id);
    if (session) view = renderPractice(session);
  } else {
    const pages = { quick: renderQuick, learn: renderLearn, explore: renderExplore, travel: renderTravel, progress: renderProgress, about: renderAbout };
    if (Object.hasOwn(pages, page)) view = pages[page]();
  }
  main.innerHTML = (!canSave ? '<p class="storage-notice" role="status">Progress will last until you close or reload this page. Browser storage is unavailable.</p>' : '') +
    (view ?? '<div class="narrow">' + heading('Page not found', 'There’s more to explore on the learning path.', ['Learning path', '#learn']) + '</div>');
}

function grade(answer) {
  if (currentRoute()[0] !== 'practice' || !session || session.done || session.response) return;
  const question = questions[session.keys[session.index]];
  if (!question || !optionsFor(question, session.index).includes(answer)) return;
  const correct = answer === question.answer;
  const before = progress.xp;
  recordAnswer(progress, question.key, correct, session.hinted);
  session.correct += Number(correct);
  session.xp += progress.xp - before;
  session.response = { correct, answer };
  if (!correct) repeatMiss(session.keys, session.index, session.repeated);
  persist();
  render();
  document.querySelector('#answer-feedback').focus();
}

function nextQuestion() {
  if (!session?.response || session.done) return;
  session.index++;
  session.response = null;
  session.hinted = false;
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
  render();
  if (session.done) {
    main.focus();
    window.scrollTo(0, 0);
  } else {
    document.querySelector('#question-title').focus();
  }
}

main.addEventListener('click', event => {
  const target = event.target.closest('button, [data-answer], [data-country]');
  if (!target) return;
  if (target.hasAttribute('data-answer')) grade(target.dataset.answer);
  else if (target.hasAttribute('data-next')) nextQuestion();
  else if (target.hasAttribute('data-map-mode')) {
    session.textClues = !session.textClues;
    render();
    main.querySelector('[data-map-mode]').focus();
  }
  else if (target.hasAttribute('data-hint') && !session.hinted) {
    session.hinted = true;
    render();
    main.querySelector('[data-hint]').focus();
  } else if (target.matches('[data-zoom]')) {
    mapZoom = !mapZoom;
    render();
    main.querySelector('[data-zoom]').focus();
  } else if (target.matches('[data-quick-card]')) {
    studyIndex = Number(target.dataset.quickCard);
    render();
    main.querySelector('#quick-card-title').focus();
  } else if (target.matches('[data-study]')) {
    studyIndex = Number(target.dataset.study);
    mapZoom = false;
    render();
    main.querySelector('[aria-current="true"]').focus();
  } else if (target.matches('[data-map-tab]')) {
    mapTab = target.dataset.mapTab;
    mapSelection = '';
    mapZoom = false;
    render();
    main.querySelector('[aria-pressed="true"]').focus();
  } else if (target.matches('[data-country]')) {
    mapSelection = target.dataset.country;
    mapZoom = false;
    render();
    main.querySelector('#place-select').focus();
  }
});

main.addEventListener('keydown', event => {
  if (event.target.matches('g[data-answer]') && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    grade(event.target.dataset.answer);
  }
});

main.addEventListener('change', event => {
  if (event.target.id === 'destination') {
    progress.selected = event.target.value || null;
    persist();
  } else if (event.target.id === 'place-select') {
    mapSelection = event.target.value;
  } else {
    return;
  }
  mapZoom = false;
  render();
  document.getElementById(event.target.id).focus();
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

window.addEventListener('hashchange', () => {
  session = null;
  studyIndex = 0;
  mapZoom = false;
  render();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

render();
fetch('./data/map.json').then(response => {
  if (!response.ok) throw new Error('Map unavailable');
  return response.json();
}).then(data => {
  atlas = data;
  render();
}).catch(() => {
  // Text clues still allow lessons and practice if the map file fails to load.
});
