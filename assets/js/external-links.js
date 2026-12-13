// Links to other websites open in a new tab, and screen readers announce this as
// the link's description. Links within the site, e-mail links and downloads stay
// in the same tab. Without scripting every link opens in the same tab.
(() => {
  const own = new Set([location.origin]);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) own.add(new URL(canonical.href).origin);

  const note = document.createElement('span');
  note.id = 'new-tab-note';
  note.hidden = true;
  note.textContent = 'Opens in a new tab';
  document.body.append(note);

  for (const link of document.querySelectorAll('a[href]')) {
    if (!/^https?:$/.test(link.protocol) || own.has(link.origin)) continue;
    if (!link.target) link.target = '_blank';
    link.relList.add('noopener');
    const described = (link.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!described.includes(note.id)) link.setAttribute('aria-describedby', [...described, note.id].join(' '));
  }
})();
