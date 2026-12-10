// The distance the photograph stays pinned is also the timeline for the model.
(() => {
  const story = document.querySelector('.storm-story');
  const scene = story.querySelector('.storm-scene');
  const question = document.getElementById('storm-question');
  const words = [];
  for (const phrase of question.children) {
    const fragment = document.createDocumentFragment();
    for (const text of phrase.textContent.split(' ')) {
      if (fragment.childNodes.length) fragment.append(' ');
      const word = document.createElement('span');
      word.textContent = text;
      fragment.append(word);
      words.push(word);
    }
    phrase.replaceChildren(fragment);
  }
  const preference = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 34em)');
  let frame = 0;
  let lineCount = 0;
  let lastProgress = -1;
  let completed = false;
  let entered = false;
  const clamp = value => Math.max(0, Math.min(1, value));

  function finish() {
    if (completed) return;
    completed = true;
    const pinned = story.classList.contains('is-scrolling');
    const anchor = story.getBoundingClientRect().bottom <= 0 ? story.nextElementSibling : scene;
    const before = anchor.getBoundingClientRect().top;
    story.classList.remove('is-scrolling');
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', configure);
    preference.removeEventListener('change', configure);
    cancelAnimationFrame(frame);
    // Removing the extra scroll distance should leave the current reading position intact.
    if (pinned && before < window.innerHeight) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    }
  }
  function render() {
    frame = 0;
    const top = parseFloat(getComputedStyle(scene).top) || 0;
    const distance = story.offsetHeight - scene.offsetHeight;
    const bounds = story.getBoundingClientRect();
    const progress = clamp((top - bounds.top) / Math.max(1, distance));
    if (progress < .93 && bounds.top < window.innerHeight && bounds.bottom > top) entered = true;
    if (entered && progress >= .93) {
      finish();
      return;
    }
    if (progress === lastProgress) return;
    lastProgress = progress;
    const model = clamp((progress - .38) / .55);
    story.style.setProperty('--model', model);
    story.style.setProperty('--landscape', 1 - model);
    story.style.setProperty('--zoom', 1 + .12 * progress);
    for (let line = 1; line < lineCount; line++) {
      const phase = progress * (lineCount - 1) / .55 - (line - 1);
      story.style.setProperty('--story-line-' + line, .25 + .75 * clamp(phase));
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function configure() {
    if (completed) return;
    const enabled = preference.matches && scene.scrollHeight <= window.innerHeight;
    story.classList.toggle('is-scrolling', enabled);
    if (enabled) {
      // Text size and available width determine where the actual lines break.
      const tops = words.map(word => Math.round(word.getBoundingClientRect().top));
      const lines = [...new Set(tops)];
      lineCount = lines.length;
      lastProgress = -1;
      words.forEach((word, i) => {
        const line = lines.indexOf(tops[i]);
        word.style.setProperty('--line-ink', line ? 'var(--story-line-' + line + ', .25)' : '1');
      });
      window.addEventListener('scroll', schedule, { passive: true });
      schedule();
    } else {
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  preference.addEventListener('change', configure);
  window.addEventListener('resize', configure);
  document.fonts.ready.then(configure);
  configure();
})();
