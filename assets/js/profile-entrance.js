// Reveal the existing text in place so line breaks and accessible names stay stable.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches || !window.Highlight || !window.CSS?.highlights) return;

  const root = document.documentElement;
  root.classList.add('profile-pending', 'profile-writing');
  document.addEventListener('DOMContentLoaded', () => {
    const identity = document.querySelector('.portfolio .profile-identity');
    const unwritten = new Highlight();
    const runs = [];
    let duration = 0;
    let frame;

    function finish() {
      cancelAnimationFrame(frame);
      CSS.highlights.delete('profile-unwritten');
      root.classList.remove('profile-pending', 'profile-writing', 'profile-links-arriving');
      motion.removeEventListener('change', finish);
      identity?.removeEventListener('focusin', finish);
    }
    if (!identity || !motion.matches) return finish();

    for (const [selector, interval] of [['h1', 42], ['.storm-affiliation', 21]]) {
      const walker = document.createTreeWalker(identity.querySelector(selector), NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const range = document.createRange();
        range.selectNodeContents(node);
        unwritten.add(range);
        runs.push({ node, range, start: duration, interval });
        duration += node.length * interval;
      }
      duration += 90;
    }

    CSS.highlights.set('profile-unwritten', unwritten);
    root.classList.remove('profile-pending');
    identity.addEventListener('focusin', finish);
    motion.addEventListener('change', finish);
    const start = performance.now();
    function write(now) {
      const elapsed = now - start;
      for (const run of runs) {
        if (!unwritten.has(run.range)) continue;
        const offset = Math.min(run.node.length, Math.max(0, Math.floor((elapsed - run.start) / run.interval)));
        if (offset === run.node.length) {
          unwritten.delete(run.range);
        } else if (offset !== run.range.startOffset) {
          run.range.setStart(run.node, offset);
        }
      }
      if (elapsed < duration) {
        frame = requestAnimationFrame(write);
      } else {
        CSS.highlights.delete('profile-unwritten');
        root.classList.replace('profile-writing', 'profile-links-arriving');
        setTimeout(finish, 650);
      }
    }
    frame = requestAnimationFrame(write);
  });
})();
