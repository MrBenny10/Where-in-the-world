import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { capitalCoordinates, capitalDistractors, continents, countries, lessons, oceans } from '../geography.js';
import {
  achievements, blankProgress, dailyKeys, lessonKeys, localDay, optionsFor, orderQuiz,
  questions, quickKeys, readProgress, recordAnswer, repeatMiss, reviewKeys, saveProgress, shiftDay, streak,
} from '../learning.js';
import { project, worldMap } from '../visuals.js';

import { constrainView, focusMap, mapViewBox, worldView, zoomMap } from '../map-navigation.js';

const day = '2026-12-07';

test('all lessons reference valid questions with four distinct answers', () => {
  assert.equal(continents.length, 7);
  assert.equal(oceans.length, 5);
  for (const lesson of lessons) {
    for (const [index, key] of lessonKeys(lesson).entries()) {
      const question = questions[key];
      assert.ok(question, key);
      const options = optionsFor(question, index);
      assert.equal(new Set(options).size, 4);
      assert.ok(options.includes(question.answer));
    }
  }
});

test('each curriculum country has a Natural Earth geometry and a local flag', () => {
  const atlas = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url)));
  assert.equal(atlas.countries.length, 242);
  assert.equal(countries.length, 195);
  assert.equal(new Set(countries.map(country => country.id)).size, 195);
  const countriesInLessons = new Set(lessons.filter(lesson => lesson.groupRegion).flatMap(lesson => lesson.ids));
  assert.equal(countriesInLessons.size, 195);
  assert.ok(countries.every(country => countriesInLessons.has(country.id)));
  assert.ok(lessons.filter(lesson => lesson.groupRegion).every(lesson => lesson.ids.length <= 5));
  assert.equal(new Set(atlas.countries.map(([code]) => code)).size, 242);
  for (const country of countries) {
    assert.ok(capitalCoordinates[country.id].every(Number.isFinite));
    assert.ok(questions['country:' + country.id] && questions['flag:' + country.id]);
    assert.ok(atlas.countries.some(([code, shape]) => code === country.id && shape.startsWith('M')), country.id);
    assert.match(readFileSync(new URL('../data/flags/' + country.id.toLowerCase() + '.svg', import.meta.url), 'utf8'), /<svg/);
  }
  assert.deepEqual(project(0, 0), [480, 230]);
  assert.match(worldMap(atlas, { mode: 'quiz', markers: [oceans[0]] }), /aria-label="Map marker 1"/);
});

test('mistakes and hinted answers are due now, then graduate to spaced intervals', () => {
  const progress = blankProgress();
  const key = 'country:CA';
  recordAnswer(progress, key, false, false, day);
  assert.deepEqual(reviewKeys(progress, day), [key]);
  recordAnswer(progress, key, true, true, day);
  assert.deepEqual(reviewKeys(progress, day), [key]);
  recordAnswer(progress, key, true, false, day);
  assert.deepEqual(reviewKeys(progress, day), []);
  assert.deepEqual(reviewKeys(progress, shiftDay(day, 1)), [key]);
  recordAnswer(progress, key, true, false, shiftDay(day, 1));
  assert.equal(progress.cards[key].due, shiftDay(day, 4));
  assert.equal(progress.cards[key].errors, 1);
  assert.equal(progress.xp, 25);
  assert.equal(progress.correct, 3);
  assert.equal(progress.answered, 4);
});

test('missed cards repeat once per session, including on the last question', () => {
  const queue = ['a', 'b', 'c', 'd'];
  const repeated = new Set();
  repeatMiss(queue, 0, repeated);
  assert.deepEqual(queue, ['a', 'b', 'c', 'a', 'd']);
  repeatMiss(queue, 3, repeated);
  repeatMiss(queue, 4, repeated);
  assert.deepEqual(queue, ['a', 'b', 'c', 'a', 'd', 'd']);
});

test('daily challenge has seven distinct cards, varies by local day and prioritizes misses', () => {
  const progress = blankProgress();
  const key = 'country:PG';
  recordAnswer(progress, key, false, false, day);
  const keys = dailyKeys(progress, day);
  assert.equal(new Set(keys).size, 7);
  assert.equal(keys[0], key);
  assert.deepEqual(keys, dailyKeys(progress, day));
  assert.notDeepEqual(keys, dailyKeys(progress, shiftDay(day, 1)));
});

test('streak survives until the next local day ends and historical awards remain earned', () => {
  const progress = blankProgress();
  progress.days = { '2024-02-28': 1, '2024-02-29': 2, '2024-03-01': 1 };
  assert.equal(localDay(new Date(2024, 1, 29, 23, 45)), '2024-02-29');
  assert.equal(streak(progress, '2024-03-02'), 3);
  assert.equal(streak(progress, '2024-03-03'), 0);
  assert.ok(achievements.find(award => award.title === 'On a roll').earned(progress));
});

test('progress round-trips and handles unavailable storage', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const progress = blankProgress();
  progress.selected = 'JP';
  recordAnswer(progress, 'flag:JP', true, false, day);
  assert.ok(saveProgress(storage, progress));
  assert.deepEqual(readProgress(storage), progress);
  assert.deepEqual(readProgress({ getItem: () => 'broken' }), blankProgress());
  assert.equal(saveProgress({ setItem() { throw new Error('Unavailable'); } }, progress), false);
});

test('quick sessions use three distinct countries and rotate through the curriculum', () => {
  assert.deepEqual(quickKeys(0), ['country:CA', 'capital:US', 'flag:MX']);
  assert.notDeepEqual(quickKeys(0), quickKeys(1));
  assert.deepEqual(quickKeys(countries.length), quickKeys(0));
  for (let completed = 0; completed < countries.length; completed++) {
    const keys = quickKeys(completed);
    const [, middle] = keys.map(key => questions[key]);
    assert.deepEqual(keys.map(key => questions[key].kind),
      ['country', questions['capital:' + middle.place.id] ? 'capital' : 'flag', 'flag']);
    assert.equal(new Set(keys.map(key => questions[key].place.id)).size, 3);
  }
  assert.equal(readProgress({ getItem: () => '{"version":1,"xp":120}' }).quickCompleted, 0);
  assert.equal(readProgress({ getItem: () => '{"version":1,"quickCompleted":2}' }).quickCompleted, 2);
});

test('map zoom keeps its anchor and clamps the view to the world bounds', () => {
  const view = zoomMap(worldView, 2, [300, 180]);
  assert.deepEqual(view, { x: 150, y: 90, zoom: 2 });
  assert.equal(mapViewBox(view), '150 90 480 230');
  assert.deepEqual(zoomMap(view, 2, [300, 180], [320, 190]), { x: 130, y: 80, zoom: 2 });
  assert.deepEqual(zoomMap(view, .5, [300, 180]), worldView);
  assert.deepEqual(constrainView(-6, 600, 2), { x: 0, y: 230, zoom: 2 });
  assert.deepEqual(focusMap(0, 0), { x: 0, y: 0, zoom: 3 });
  assert.equal(zoomMap(view, 100, [300, 180]).zoom, 12);
});

test('capital choices stay in the same country from warm-up through the last question', () => {
  for (const country of countries) {
    const question = questions['capital:' + country.id];
    if (!question) {
      assert.ok(['MC', 'SG', 'VA'].includes(country.id));
      continue;
    }
    assert.equal(new Set(capitalDistractors[country.id]).size, 4);
    for (const turn of [0, 6]) {
      const options = optionsFor(question, turn, 7);
      assert.equal(new Set(options).size, 4);
      assert.ok(options.includes(country.capital));
      assert.ok(options.every(city => city === country.capital || capitalDistractors[country.id].includes(city)));
    }
  }
});

test('a quiz progresses through map locations, flags, then same-country capital questions', () => {
  const unordered = ['capital:US', 'flag:MX', 'country:GT', 'country:CA', 'continent:NA'];
  assert.deepEqual(orderQuiz(unordered), ['continent:NA', 'country:CA', 'country:GT', 'flag:MX', 'capital:US']);
  assert.equal(unordered[0], 'capital:US');
});
