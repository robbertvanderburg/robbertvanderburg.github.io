(() => {
  const designs = ['Torus', 'Wandeling', 'Route', 'Storm', 'Projecten'];
  const widths = { mobiel: 390, tablet: 820, desktop: 1440 };
  const page = document.getElementById('page');
  const content = document.getElementById('content');
  const viewport = document.getElementById('viewport');
  const frame = document.getElementById('frame');
  const zoom = document.getElementById('zoom');
  const menu = document.getElementById('menu');
  const nav = document.getElementById('nav');
  const theme = document.getElementById('theme');
  const sizes = document.querySelectorAll('#sizes button');
  let number, device, dark;
  let actualSize = false;

  const choices = designs.map((name, index) => {
    const button = document.createElement('button');
    const digit = document.createElement('span');
    const label = document.createElement('b');
    digit.textContent = index + 1;
    label.textContent = name;
    button.append(digit, label);
    button.setAttribute('aria-label', (index + 1) + ' · ' + name);
    button.title = button.getAttribute('aria-label');
    button.onclick = () => select(index + 1, device, dark);
    document.getElementById('choices').append(button);
    return button;
  });

  function fit() {
    const width = widths[device];
    const available = viewport.clientWidth - 2 * parseFloat(getComputedStyle(viewport).paddingLeft);
    const scale = actualSize ? 1 : Math.min(1, available / width);
    zoom.hidden = available >= width;
    zoom.textContent = actualSize ? 'Pas in' : '1:1';
    zoom.setAttribute('aria-label', actualSize ? 'In venster passen' : 'Op ware grootte bekijken');
    page.style.width = width + 'px';
    page.style.transform = 'scale(' + scale + ')';
    frame.style.width = width * scale + 'px';
    frame.style.height = Math.ceil(page.offsetHeight * scale) + 'px';
  }

  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }

  function show(next, size, darkTheme) {
    if (device !== size) actualSize = false;
    device = size;
    dark = darkTheme;
    const name = designs[next - 1];
    const slug = name.toLowerCase();
    page.className = 'pitch-' + slug + (dark ? ' dark' : '');
    if (number !== next) {
      content.replaceChildren(document.getElementById(slug).content.cloneNode(true));
      if (slug === 'wandeling') setupWalk();
    }
    number = next;
    document.getElementById('current').textContent = name;
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === number)));
    sizes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.device === device)));
    theme.setAttribute('aria-pressed', String(dark));
    toggleMenu(false);
    fit();
  }

  function select(next, size, darkTheme) {
    show(next, size, darkTheme);
    history.replaceState(null, '', '#' + next + '-' + size + (dark ? '-donker' : ''));
    viewport.scrollLeft = 0;
    window.scrollTo(0, 0);
  }

  function restore() {
    const match = location.hash.match(/^#([1-5])-(desktop|tablet|mobiel)(-donker)?$/);
    const defaultSize = innerWidth <= 600 ? 'mobiel' : innerWidth <= 1000 ? 'tablet' : 'desktop';
    show(match ? Number(match[1]) : 1, match ? match[2] : defaultSize, Boolean(match && match[3]));
  }

  function setupWalk() {
    const vertices = [[34, 113, 'A'], [165, 38, 'C'], [146, 186, 'D'], [315, 42, 'E'], [336, 184, 'F'], [456, 113, 'B']];
    const edges = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]];
    const drawnEdges = new Set();
    const visited = new Set([0]);
    const step = document.getElementById('step');
    const reset = document.getElementById('reset');
    let position = 0;
    let steps = 0;
    let lastEdge;

    function draw() {
      const lines = edges.map(edge => {
        const [a, b] = edge.map(i => vertices[i]);
        const used = drawnEdges.has(edge);
        return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${used ? '#ffcb94' : '#f3dbcc'}" opacity="${used ? 1 : .45}" stroke-width="${edge === lastEdge ? 4 : used ? 2.5 : 1.5}"/>`;
      });
      const nodes = vertices.map(([x, y, label], i) => {
        const here = i === position;
        const ring = here ? '<circle r="30" fill="none" stroke="#ffd398" stroke-width="1.4"/>' : '';
        return `<g transform="translate(${x},${y})">${ring}<circle r="21" fill="${here ? '#ffdaa7' : '#361a2d'}" stroke="${visited.has(i) ? '#ffdaa7' : '#fbdadc'}" stroke-width="${i === 5 ? 3 : 1.6}"/><text y="7" text-anchor="middle" fill="${here ? '#281526' : '#fff5ee'}">${label}</text></g>`;
      });
      document.getElementById('graph').innerHTML = lines.join('') + nodes.join('');
      const status = position === 5 ? 'Reached B' : vertices[position][2];
      document.getElementById('count').textContent = status + ' · ' + steps + (steps === 1 ? ' step' : ' steps');
      step.textContent = position === 5 ? 'Start again' : 'Take a step';
      reset.disabled = steps === 0;
    }
    function restart() {
      position = steps = 0;
      lastEdge = null;
      drawnEdges.clear();
      visited.clear();
      visited.add(0);
      draw();
    }
    step.onclick = () => {
      if (position === 5) return restart();
      const options = edges.filter(edge => edge.includes(position));
      lastEdge = options[Math.floor(Math.random() * options.length)];
      position = lastEdge.find(i => i !== position);
      drawnEdges.add(lastEdge);
      visited.add(position);
      steps++;
      draw();
    };
    reset.onclick = restart;
    draw();
  }

  sizes.forEach(b => b.onclick = () => select(number, b.dataset.device, dark));
  theme.onclick = () => select(number, device, !dark);
  zoom.onclick = () => { actualSize = !actualSize; fit(); viewport.scrollLeft = 0; };
  menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    } else if (/^[1-5]$/.test(event.key)) {
      select(Number(event.key), device, dark);
    } else if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const offset = event.key === 'ArrowRight' ? 1 : -1;
      select((number - 1 + offset + designs.length) % designs.length + 1, device, dark);
    }
  });
  window.addEventListener('hashchange', restore);
  window.addEventListener('resize', fit);
  restore();
  new ResizeObserver(fit).observe(page);
  document.fonts.ready.then(fit);
})();
