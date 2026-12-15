// Wide layouts show the projects as tabs with one always open. Single-column
// layouts start with both closed, and each button opens or closes its project.
// Without scripting the picker links lead to two consecutive project sections.
(() => {
  const picker = document.querySelector('.project-picker');
  if (!picker) return;

  const tabs = Array.from(picker.querySelectorAll('a[href^="#"]'));
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  if (!tabs.length || panels.some(panel => !panel)) return;

  const headings = panels.map(panel => panel.getAttribute('aria-labelledby'));
  // Matches the width at which _portfolio.scss stacks each photograph and its text.
  const stacked = matchMedia('(max-width: 56rem)');
  // The project the reader or the address asked for, or -1 for neither.
  let chosen = -1;

  function render() {
    const open = stacked.matches ? chosen : Math.max(chosen, 0);
    picker.setAttribute('role', stacked.matches ? 'group' : 'tablist');
    tabs.forEach((tab, i) => {
      const panel = panels[i];
      const selected = i === open;
      panel.hidden = !selected;
      if (stacked.matches) {
        tab.setAttribute('role', 'button');
        tab.setAttribute('aria-expanded', String(selected));
        tab.removeAttribute('aria-selected');
        tab.removeAttribute('tabindex');
        panel.removeAttribute('role');
        panel.removeAttribute('tabindex');
        panel.setAttribute('aria-labelledby', headings[i]);
      } else {
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(selected));
        tab.removeAttribute('aria-expanded');
        tab.tabIndex = selected ? 0 : -1;
        panel.setAttribute('role', 'tabpanel');
        panel.tabIndex = 0;
        panel.setAttribute('aria-labelledby', tab.id);
      }
    });
  }

  function followFragment() {
    const target = document.getElementById(location.hash.slice(1));
    chosen = panels.findIndex(panel => panel.contains(target));
    const wasHidden = chosen >= 0 && panels[chosen].hidden;
    render();
    if (wasHidden) target.scrollIntoView();
  }

  function select(index) {
    chosen = index;
    render();
    if (location.hash !== tabs[index].hash) history.pushState(null, '', tabs[index].hash);
  }

  // Keep the address shareable without making Back step through every open and close.
  function toggle(index) {
    chosen = chosen === index ? -1 : index;
    render();
    history.replaceState(null, '', chosen < 0 ? location.pathname + location.search : tabs[chosen].hash);
  }

  tabs.forEach((tab, index) => {
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].classList.add('is-panel');

    tab.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (stacked.matches) toggle(index);
      else select(index);
    });

    tab.addEventListener('keydown', event => {
      if (stacked.matches) {
        // Enter already activates a link; a button also answers to Space.
        if (event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) toggle(index);
        return;
      }
      let next = index;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        case ' ': break;
        default: return;
      }
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });

  followFragment();
  window.addEventListener('hashchange', followFragment);
  stacked.addEventListener('change', render);
})();
