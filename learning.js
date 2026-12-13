import { states } from './data/us-states.js';
import { capitalDistractors, continents, countries, lessons, oceans } from './geography.js?v=us-states';

const STORAGE_KEY = 'where-in-the-world.v1';
export const collections = { continent: continents, ocean: oceans, country: countries, capital: countries, flag: countries, state: states };
export const questions = Object.fromEntries(Object.entries(collections).flatMap(([kind, places]) =>
  places.filter(place => kind !== 'capital' || capitalDistractors[place.id].length > 0).map(place => {
    const key = kind + ':' + place.id;
    return [key, { key, kind, place, answer: kind === 'capital' ? place.capital : place.name }];
  })
));

export function blankProgress() {
  return { version: 1, cards: {}, lessons: {}, days: {}, daily: {}, destinations: {}, answered: 0, correct: 0, xp: 0, quickCompleted: 0, selected: null };
}

export function readProgress(storage) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY));
    if (saved?.version !== 1) return blankProgress();
    const progress = blankProgress();
    for (const key of ['cards', 'lessons', 'days', 'daily', 'destinations']) {
      if (saved[key] && typeof saved[key] === 'object' && !Array.isArray(saved[key])) progress[key] = saved[key];
    }
    for (const key of ['answered', 'correct', 'xp', 'quickCompleted']) {
      if (Number.isSafeInteger(saved[key]) && saved[key] >= 0) progress[key] = saved[key];
    }
    progress.selected = typeof saved.selected === 'string' && /^[A-Z]{2,3}$/.test(saved.selected) ? saved.selected : null;
    return progress;
  } catch {
    return blankProgress();
  }
}

export function saveProgress(storage, progress) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function localDay(date = new Date()) {
  const part = value => String(value).padStart(2, '0');
  return [date.getFullYear(), part(date.getMonth() + 1), part(date.getDate())].join('-');
}

export function shiftDay(day, offset) {
  const [year, month, date] = day.split('-').map(Number);
  return localDay(new Date(year, month - 1, date + offset, 12));
}

export function streak(progress, today = localDay()) {
  let day = progress.days[today] ? today : shiftDay(today, -1);
  let length = 0;
  while (progress.days[day]) {
    length++;
    day = shiftDay(day, -1);
  }
  return length;
}

const interval = [1, 3, 7, 14, 30];

export function recordAnswer(progress, key, correct, hinted, today = localDay()) {
  const previous = progress.cards[key] ?? { box: 0, errors: 0 };
  const clean = correct && !hinted;
  const box = clean ? Math.min(previous.box + 1, interval.length) : 0;
  progress.cards[key] = {
    box,
    errors: previous.errors + (correct ? 0 : 1),
    due: shiftDay(today, clean ? interval[box - 1] : 0),
  };
  progress.answered++;
  if (correct) progress.correct++;
  progress.xp += clean ? 10 : correct ? 5 : 0;
}

export function reviewKeys(progress, today = localDay()) {
  return Object.keys(progress.cards).filter(key => questions[key] && progress.cards[key]?.due <= today)
    .sort((a, b) => progress.cards[a].box - progress.cards[b].box || progress.cards[a].due.localeCompare(progress.cards[b].due) ||
      progress.cards[b].errors - progress.cards[a].errors);
}

export function shuffle(items) {
  const order = [...items];
  for (let index = order.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return order;
}

export function lessonKeys(lesson, ids = lesson.ids) {
  return ids.flatMap(id => (lesson.kind === 'region' ? ['country', 'capital', 'flag'] : [lesson.kind])
    .map(kind => kind + ':' + id)).filter(key => questions[key]);
}

export function quickKeys(completed) {
  const kinds = ['country', 'capital', 'flag'];
  const cycle = completed % countries.length;
  const offset = cycle * kinds.length + Math.floor(cycle / Math.ceil(countries.length / kinds.length));
  return kinds.map((kind, index) => {
    const id = countries[(offset + index) % countries.length].id;
    const key = kind + ':' + id;
    return questions[key] ? key : 'flag:' + id;
  });
}

export function dailyKeys(progress, day = localDay()) {
  const starter = lessons.slice(0, 5).flatMap(lesson => lessonKeys(lesson));
  const number = Number(day.replaceAll('-', ''));
  const rotated = starter.map((_, index) => starter[(index * 7 + number) % starter.length]);
  return [...new Set([...reviewKeys(progress, day).slice(0, 3), ...rotated])].slice(0, 7);
}

export function repeatMiss(queue, index, repeated) {
  const key = queue[index];
  if (repeated.has(key)) return;
  repeated.add(key);
  queue.splice(Math.min(index + 3, queue.length), 0, key);
}

const difficulty = { continent: 0, ocean: 1, country: 2, state: 2, flag: 3, capital: 4 };
const commonPlaces = new Set(['CA', 'US', 'MX', 'BR', 'GB', 'FR', 'ES', 'IT', 'DE', 'EG', 'IN', 'CN', 'JP', 'AU']);

export function orderQuiz(keys) {
  const score = key => {
    const { kind, place } = questions[key];
    return difficulty[kind] * 3 + (place.region && !commonPlaces.has(place.id) ? 1 : 0);
  };
  return [...keys].sort((a, b) => score(a) - score(b));
}

const distance = (a, b) => {
  const lon = Math.abs(a.lon - b.lon);
  return Math.hypot(Math.min(lon, 360 - lon) * Math.cos((a.lat + b.lat) * Math.PI / 360), a.lat - b.lat);
};

export function optionsFor(question, turn, total = 1) {
  const { kind, place, answer } = question;
  const challenging = turn >= (total - 1) / 2;
  let choices;
  if (kind === 'capital') {
    const cities = capitalDistractors[place.id];
    choices = cities.length === 4 && !challenging ? cities.slice(1) : cities.slice(0, 3);
  } else {
    const pool = collections[kind].filter(item => item.id !== place.id);
    if (kind === 'state') {
      pool.sort((a, b) => Number(b.division === place.division) - Number(a.division === place.division));
    } else if (challenging) {
      pool.sort((a, b) => distance(a, place) - distance(b, place));
    }
    const start = challenging ? 0 : turn * 5;
    choices = Array.from({ length: 3 }, (_, index) => pool[(start + index) % pool.length].name);
  }
  choices.splice((turn + place.id.charCodeAt(0)) % (choices.length + 1), 0, answer);
  return choices;
}

export const achievements = [
  { title: 'First steps', icon: 'compass', description: 'Complete your first lesson', earned: p => Object.keys(p.lessons).length > 0 },
  { title: 'On a roll', icon: 'flame', description: 'Build a 3-day streak', earned: p => Object.keys(p.days).some(day => streak(p, day) >= 3) },
  { title: 'World explorer', icon: 'globe', description: 'Complete the continents and oceans lessons', earned: p => p.lessons.continents && p.lessons.oceans },
  { title: 'Daily explorer', icon: 'spark', description: 'Finish three daily challenges', earned: p => Object.keys(p.daily).length >= 3 },
  { title: 'Ready to go', icon: 'plane', description: 'Finish a travel practice session', earned: p => Object.keys(p.destinations).length > 0 },
  { title: 'Getting familiar', icon: 'trophy', description: 'Reach 500 XP', earned: p => p.xp >= 500 },
];
