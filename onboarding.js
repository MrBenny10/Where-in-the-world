const key = 'where-in-the-world.tour.v1';
const steps = [
  ['quick', '.brand', 'Find your way around', 'Learn geography in short rounds at your own pace. You can skip this tour or replay it from Settings.'],
  ['quick', '.quick-training .quick-copy, #nav a[href="#quick"]', 'Start with Play', 'Study three cards, then take a short map, flag, and capital quiz. There’s no timer.'],
  ['learn', '.list-view .segmented, #nav a[href="#learn"]', 'Pick a lesson', 'Browse Basics, Regions, and Countries. Each place card combines a map, flag, capital, and clue, followed by a quick recall.'],
  ['daily', '.daily-link, #nav a[href="#quick"]', 'Practice a little each day', 'Start the daily challenge from Play. For questions due for review, open Learn → Practice. Missed answers can come back in the same quiz.'],
  ['quick-quiz', '#question-title, #nav a[href="#quick"]', 'Get help and review answers', 'In a quiz, tap the map or use text clues. Hints are there if you get stuck. Quick results let you review each answer or share your score and streak.'],
  ['explore', '.explore-options, #nav a[href="#explore"]', 'Choose how to explore', 'Open World Atlas to browse the map, or choose Travel Mode to learn about a destination.'],
  ['atlas', '.atlas-toolbar, #nav a[href="#explore"]', 'Explore the atlas', 'Drag the map, pinch or use + and − to zoom, and tap the globe icon to zoom out. Pick a country, continent, or ocean to learn about it.'],
  ['travel', '.travel-picker, #nav a[href="#explore"]', 'Learn before you travel', 'Tap a country on the map or choose a destination from the list, then practice its location, flag, and capital.'],
  ['progress', '.stat-grid .stat, #nav a[href="#progress"]', 'See what you’ve learned', 'Track your streak, XP, accuracy, and completed lessons. Check Activity for your last seven days and Badges for achievements.'],
  ['progress', '[data-open-settings]', 'Find these tips again', 'Open Settings to replay the tour or turn onboarding tips off. Your learning progress is saved on this device.'],
];

export function setupOnboarding(storage, showOnVisit, showPage) {
  const settings = document.querySelector('#settings');
  const tour = document.querySelector('#onboarding');
  if (!tour.showModal) return;

  const enabled = settings.querySelector('#onboarding-enabled');
  const replay = settings.querySelector('[data-tour-replay]');
  const card = tour.querySelector('.tour-card');
  const spotlight = tour.querySelector('.tour-spotlight');
  const featureCutout = tour.querySelector('.tour-feature-cutout');
  const navCutout = tour.querySelector('.tour-nav-cutout');
  const navigation = document.querySelector('#nav');
  const back = tour.querySelector('[data-tour-back]');
  const next = tour.querySelector('[data-tour-next]');
  let preference;
  try { preference = storage?.getItem(key); } catch { /* Storage is optional. */ }
  let index = 0;

  function save(value) {
    preference = value;
    try { storage?.setItem(key, value); } catch { /* Keep the preference for this visit. */ }
  }

  function position() {
    if (!tour.open) return;
    const target = steps[index][1].split(", ").map(selector => document.querySelector(selector)).find(Boolean);
    const rect = target?.getBoundingClientRect();
    const width = tour.clientWidth;
    const height = tour.clientHeight;
    const visible = rect && rect.bottom > 0 && rect.top < height && rect.width > 0;
    const nav = navigation.getBoundingClientRect();
    const cutout = (element, x, y, w, h) => {
      element.setAttribute('x', x);
      element.setAttribute('y', y);
      element.setAttribute('width', w);
      element.setAttribute('height', h);
    };
    cutout(navCutout, nav.left, nav.top, nav.width, nav.height);
    spotlight.hidden = !visible;
    if (visible) {
      const left = Math.max(2, rect.left - 4);
      const top = Math.max(2, rect.top - 4);
      const w = Math.min(rect.width + 8, width - left - 2);
      const h = Math.min(rect.height + 8, height - top - 2);
      cutout(featureCutout, left, top, w, h);
      Object.assign(spotlight.style, {
        left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px',
      });
    } else {
      cutout(featureCutout, 0, 0, 0, 0);
    }
    const navAtBottom = nav.top > height / 2 && nav.top < height;
    const minTop = navAtBottom ? 8 : Math.max(8, nav.bottom + 8);
    const bottom = navAtBottom ? nav.top : height;
    card.style.maxHeight = Math.max(0, bottom - minTop - 8) + 'px';
    const maxTop = bottom - card.offsetHeight - 8;
    const gap = 14;
    const above = visible && rect.bottom + gap > maxTop;
    const desired = visible ? above ? rect.top - card.offsetHeight - gap : rect.bottom + gap :
      (bottom - card.offsetHeight) / 2;
    card.style.top = Math.max(minTop, Math.min(desired, maxTop)) + 'px';
  }

  function showStep() {
    const [page, , title, description] = steps[index];
    showPage(page);
    tour.querySelector('#tour-title').textContent = title;
    tour.querySelector('#tour-description').textContent = description;
    tour.querySelector('.tour-count').textContent = 'Quick tour · ' + (index + 1) + ' of ' + steps.length;
    back.hidden = index === 0;
    next.textContent = index === steps.length - 1 ? 'Done' : 'Next tip';
    position();
    tour.querySelector('#tour-title').focus({ preventScroll: true });
  }

  function start() {
    index = 0;
    save('seen');
    tour.showModal();
    showStep();
  }

  document.addEventListener('click', event => {
    if (!event.target.closest('[data-open-settings]')) return;
    enabled.checked = preference !== 'off';
    replay.disabled = !enabled.checked;
    settings.showModal();
  });
  enabled.addEventListener('change', () => {
    save(enabled.checked ? 'seen' : 'off');
    replay.disabled = !enabled.checked;
  });
  replay.addEventListener('click', () => {
    settings.close();
    start();
  });
  tour.addEventListener('close', () => {
    showPage(null);
    document.querySelector('[data-open-settings]')?.focus({ preventScroll: true });
  });
  back.addEventListener('click', () => { index--; showStep(); });
  next.addEventListener('click', () => {
    if (index === steps.length - 1) tour.close();
    else { index++; showStep(); }
  });
  window.addEventListener('resize', position);
  window.visualViewport?.addEventListener('resize', position);
  const observer = new MutationObserver(position);
  observer.observe(document.querySelector('.site-header'), { childList: true, subtree: true });
  observer.observe(document.querySelector('#content'), { childList: true });
  if (showOnVisit && !preference) start();
}
