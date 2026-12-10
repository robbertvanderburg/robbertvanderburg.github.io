// Enable fades before the first paint. The unenhanced and print layouts are fully visible.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches) return;

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motion.matches && !target.matches(':focus-within, :target')) target.dataset.reveal = 'entering';
      else target.removeAttribute('data-reveal');
    }
  }, { rootMargin: '0px 0px -28px 0px' });
  document.documentElement.classList.add('reveal-ready');
  document.addEventListener('DOMContentLoaded', () => {
    for (const segment of document.querySelectorAll('[data-reveal]')) observer.observe(segment);
  });
  function finish(event) {
    if (event.animationName === 'text-arrival') event.target.removeAttribute('data-reveal');
  }
  document.addEventListener('animationend', finish);
  document.addEventListener('animationcancel', finish);
})();
