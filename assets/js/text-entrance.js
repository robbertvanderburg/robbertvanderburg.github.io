// Text stays readable while loading and when scripting or motion is disabled.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const segments = document.querySelectorAll([
    '.profile-identity', '.intro-copy', '.research-intro > h2', '.research-intro > .prose',
    '.research-project > .prose', '.heading-row > h2', '.academic-timeline li > div',
    '.page-intro > h1', '.page-intro > p', '.record h3', '.paper-body', '.cv-section > article',
  ].join(','));

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motion.matches && !target.matches(':focus-within')) target.classList.add('text-entering');
    }
  });
  for (const segment of segments) observer.observe(segment);

  function finish(event) {
    if (event.animationName === 'text-arrival') event.target.classList.remove('text-entering');
  }
  document.addEventListener('animationend', finish);
  document.addEventListener('animationcancel', finish);
})();
