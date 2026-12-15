const { test, expect } = require('@playwright/test');
const { routes, viewports, settle } = require('./matrix.cjs');
const { layoutIssues } = require('./layout.cjs');

const axeSource = require.resolve('axe-core/axe.min.js');
async function accessibility(page) {
  await page.addScriptTag({ path: axeSource });
  const violations = await page.evaluate(async () => {
    const results = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return results.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(n => n.target) }));
  });
  expect(violations).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') failures.push(msg.text()); });
  page.on('response', r => { if (r.status() >= 400) failures.push(r.status() + ' ' + r.url()); });
  page.qaFailures = failures;
});

test.afterEach(async ({ page }) => expect(page.qaFailures).toEqual([]));

for (const [name, route] of Object.entries(routes)) {
  for (const theme of ['light', 'dark']) {
    test(name + ' at all 15 viewports in ' + theme, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      for (const viewport of viewports) {
        await test.step(viewport.width + ' × ' + viewport.height, async () => {
          await page.setViewportSize(viewport);
          const response = await page.goto(route);
          expect([200, 304]).toContain(response.status());
          await settle(page);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          await expect(page.getByRole('main')).toHaveCount(1);
          await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
          expect(await page.evaluate(layoutIssues)).toEqual([]);
          if ([320, 820, 1440].includes(viewport.width)) await accessibility(page);
          if (name === 'home') {
            const portrait = page.getByRole('img', { name: 'Robbert van der Burg', exact: true });
            await expect(portrait).toBeVisible();
            expect(await portrait.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
          }
        });
      }
    });
  }
}

for (const theme of ['light', 'dark']) {
  test('container-query transitions, split view and 200% default text in ' + theme, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const route of Object.values(routes)) {
      await page.goto(route);
      for (const width of [287, 289, 295, 297, 319, 321, 335, 336, 337, 351, 353, 367, 369, 383, 385, 399, 401, 479, 480, 481, 511, 513, 600, 625, 627, 671, 673, 735, 737, 767, 769, 831, 832, 833, 834, 835, 863, 865, 895, 897, 973, 975, 1023, 1025]) {
        await page.setViewportSize({ width, height: 800 });
        await settle(page);
        expect(await page.evaluate(layoutIssues), route + ' at ' + width).toEqual([]);
      }
      await page.addStyleTag({ content: 'html {font-size: 200% !important}' });
      for (const width of [320, 640]) {
        await page.setViewportSize({ width, height: 800 });
        await settle(page);
        expect(await page.evaluate(layoutIssues), route + ' with enlarged text at ' + width).toEqual([]);
      }
    }
  });
}

test('theme changes reach another open page', async ({ page, context }) => {
  await page.goto('/publications/');
  const cv = await context.newPage();
  await cv.goto('/cv/');
  await cv.getByRole('button', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await expect(cv.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('menu keyboard, dismissal, rotation and stored theme', async ({ page, browserName }) => {
  // macOS Safari uses Option-Tab to include links with its default keyboard preference.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await page.keyboard.press(tab);
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();

  const menu = page.locator('.menu-toggle');
  const panel = page.locator('#more-navigation');
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await page.keyboard.press(tab);
  expect(await panel.evaluate(node => node.contains(document.activeElement))).toBe(true);
  await accessibility(page);
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(panel).toBeHidden();

  await menu.click();
  const panelBox = await panel.boundingBox();
  await page.mouse.click(4, panelBox.y + panelBox.height + 10);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await panel.getByRole('button', { name: /dark theme/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await menu.click();
  // Contact opens the mail client; only check that following a menu link closes the menu.
  const contact = panel.getByRole('link', { name: 'Contact', exact: true });
  await contact.evaluate(link => link.addEventListener('click', event => event.preventDefault()));
  await contact.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.evaluate(() => scrollTo(0, 0));
  await menu.focus();
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(menu).toBeHidden();
  await expect(panel.getByRole('link', { name: 'Publications', exact: true })).toBeFocused();
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(panel).toBeHidden();
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page.setViewportSize({ width: 430, height: 932 });
  await expect(panel).toBeHidden();
});

test('search, filtering and resetting', async ({ page }) => {
  await page.goto('/publications/');
  const search = page.locator('#pub-search');
  const records = page.locator('#pub-container .pub-item');
  const total = await records.count();
  // An empty synchronized bibliography is a supported state.
  if (total) {
    await expect(search).toBeVisible();
    const years = await records.evaluateAll(items => [...new Set(items.map(item => item.dataset.year))]);
    const year = page.locator('#pub-year-filter');
    if (years.length > 1) {
      await year.selectOption(years[0]);
      await expect(page.locator('.pub-item:visible')).toHaveCount(await records.evaluateAll((items, y) => items.filter(item => item.dataset.year === y).length, years[0]));
      await year.selectOption('');
    }
    const query = (await records.first().locator('.paper-title').innerText()).split(/\s+/).slice(0, 3).join(' ');
    await search.fill(query);
    await expect(records.first()).toBeVisible();
    await search.fill('zz-no-such-academic-paper-zz');
    await expect(page.locator('#pub-empty')).toBeVisible();
    await expect(page.getByRole('status').first()).toContainText('0');
    await accessibility(page);
    await page.locator('#pub-reset').click();
    await expect(search).toBeFocused();
    await expect(page.locator('.pub-item:visible')).toHaveCount(total);
  }
});

test('CV index, anchored sections and printer view', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/cv/');
  const toc = page.locator('.contents');
  const disclosure = toc.locator('summary');
  if (await disclosure.isVisible()) await disclosure.click();
  await toc.getByRole('link', { name: 'Teaching' }).click();
  await expect(page).toHaveURL(/#teaching$/);
  await expect(page.getByRole('heading', { name: 'Teaching', exact: true })).toBeInViewport();
  await page.setViewportSize({ width: 1366, height: 1024 });
  await expect(toc.getByRole('link', { name: 'Education' })).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  for (const selector of ['.masthead', '.footer', '.contents', '.cv-tools']) await expect(page.locator(selector)).toBeHidden();
  for (const heading of ['Research', 'Talks & presentations', 'Teaching', 'Education']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
});

test('links to other websites open in a new tab, links within the site do not', async ({ page }) => {
  for (const route of Object.values(routes)) {
    await page.goto(route);
    const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(link => ({
      href: link.href, external: /^https?:$/.test(link.protocol) && link.origin !== location.origin,
      target: link.target, rel: link.rel, described: link.getAttribute('aria-describedby') || '',
    })));
    for (const link of links) {
      if (link.external) {
        expect(link.target, link.href).toBe('_blank');
        expect(link.rel, link.href).toContain('noopener');
        expect(link.described, link.href).toContain('new-tab-note');
      } else {
        expect(link.target, link.href).toBe('');
      }
    }
  }
});

test('internal links, downloads and anchored destinations', async ({ page, request, baseURL }) => {
  const links = new Map();
  for (const route of Object.values(routes)) {
    await page.goto(route);
    const urls = await page.locator('a[href]').evaluateAll(nodes => nodes.map(node => node.href));
    for (const href of urls) {
      const url = new URL(href);
      if (url.origin !== new URL(baseURL).origin) continue;
      const hashes = links.get(url.pathname) || new Set();
      if (url.hash) hashes.add(decodeURIComponent(url.hash.slice(1)));
      links.set(url.pathname, hashes);
    }
  }
  for (const [pathname, hashes] of links) {
    const response = await request.get(pathname);
    expect(response.ok(), pathname).toBe(true);
    if (pathname.endsWith('.pdf')) expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
    if (hashes.size) {
      await page.goto(pathname);
      for (const id of hashes) {
        expect(await page.evaluate(id => !!document.getElementById(id), id), pathname + '#' + id).toBe(true);
      }
    }
  }
});

test('without JavaScript all pages, research and papers remain accessible', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 568 } });
  try {
    for (const route of Object.values(routes)) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('.masthead a[href="/news/"]')).toBeVisible();
      if (route === '/') {
        await expect(page.getByRole('navigation', { name: 'Research projects' })).toBeVisible();
        await expect(page.locator('#infrastructure')).toBeVisible();
        await expect(page.locator('#random-walks')).toBeVisible();
      }
      if (route === '/publications/') {
        await expect(page.locator('.filters')).toBeHidden();
        for (const record of await page.locator('.pub-item').all()) await expect(record).toBeVisible();
      }
    }
  } finally {
    await page.close();
  }
});

test('year and search combine on a multi-year fixture with an undated record', async ({ page }) => {
  // The live data can contain a single year. Extend only the isolated browser
  // document before the real filter script initializes, without changing site data.
  await page.route('**/assets/js/publications.js', async route => {
    const original = await route.fetch();
    const seed = () => {
      const list = document.querySelector('#pub-container');
      if (!list) return;
      const year = document.querySelector('#pub-year-filter');
      year.closest('label').hidden = false;
      const template = list.querySelector('.pub-item');
      for (const value of ['1987', 'undated']) {
        if (![...year.options].some(option => option.value === value)) year.add(new Option(value, value));
        const record = template.cloneNode(true);
        record.dataset.year = value;
        record.dataset.search = 'fixture ' + value;
        record.querySelector('.paper-title').textContent = 'Fixture ' + value;
        list.append(record);
      }
    };
    await route.fulfill({ response: original, body: '(' + seed + ')();\n' + await original.text() });
  });
  await page.goto('/publications/');
  const records = page.locator('#pub-container .pub-item');
  if (!await records.count()) return;
  const year = page.locator('#pub-year-filter');
  const search = page.locator('#pub-search');
  const visible = page.locator('#pub-container .pub-item:visible');
  for (const value of ['1987', 'undated']) {
    await year.selectOption(value);
    await search.fill('fixture');
    await expect(visible).toHaveCount(1);
    await expect(visible.first().locator('.paper-title')).toHaveText('Fixture ' + value);
    await expect(page.locator('#pub-count')).toHaveText('1 paper');
  }
  await page.locator('#pub-reset').click();
  await expect(visible).toHaveCount(await records.count());
});

test('citation disclosure, clipboard success and manual fallback', async ({ page }) => {
  // Simulate a granted and a denied clipboard, independent of OS permissions.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => {
        if (window.refuseCopy) throw new Error('Permission denied');
        window.copiedCitation = text;
      },
    } });
  });
  await page.goto('/publications/');
  const citation = page.locator('.citation').first();
  if (!await citation.count()) return;
  const summary = citation.locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(citation).toHaveAttribute('open', '');
  const text = (await citation.locator('.citation-text').innerText()).trim();
  expect(text.length).toBeGreaterThan(0);
  await citation.getByRole('button', { name: 'Copy citation' }).click();
  await expect(citation.getByRole('status')).toHaveText('Citation copied.');
  expect(await page.evaluate(() => window.copiedCitation)).toBe(text);
  await page.evaluate(() => { window.refuseCopy = true; });
  await citation.getByRole('button', { name: 'Copy citation' }).click();
  await expect(citation.getByRole('status')).toContainText('manually');
  await expect(citation.locator('.citation-text')).toBeVisible();
  await accessibility(page);
});

test('profile links, portraits and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const profile = page.locator('.profile-links');
  for (const name of ['VU', 'Mosaic', 'LinkedIn', 'Google Scholar']) {
    const link = profile.getByRole('link', { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toHaveAccessibleDescription('Opens in a new tab');
  }
  // On phones the closed menu holds the page links, so look them up by address.
  await expect(page.locator('.masthead a[href="/publications/"]')).toHaveText('Publications');
  await expect(page.locator('.header-contact')).toHaveAttribute('href', /^mailto:/);
  await expect(page.locator('#research .research-project')).toHaveCount(2);
  await expect(page.locator('#research a[href$="NetSci_Presentation_fin.pdf"]')).toHaveCount(0);
  // Latest news lists the newest items first, whatever they are.
  const newsDates = await page.getByRole('region', { name: 'Latest news' }).locator('.record time')
    .evaluateAll(times => times.map(time => time.getAttribute('datetime')));
  expect(newsDates.length).toBeGreaterThan(0);
  expect(newsDates).toEqual([...newsDates].sort().reverse());
  const portrait = page.locator('.profile-portrait img');
  expect(await portrait.evaluate(img => img.width > 0 && img.getAttribute('loading') !== 'lazy')).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.platformArrivals = [];
    document.addEventListener('animationstart', event => {
      if (event.animationName === 'platform-arrival') {
        window.platformArrivals.push(event.target.querySelector('span').textContent.trim());
      }
    });
  });
  await page.reload();
  const name = page.getByRole('heading', { level: 1, name: 'Robbert van der Burg' });
  await expect(portrait).toHaveCSS('animation-name', 'portrait-arrival');
  await expect(name).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const ranges = Array.from(CSS.highlights.get('profile-unwritten') || []);
    const heading = ranges.find(range => range.startContainer.parentElement.closest('h1'));
    const subtitle = ranges.filter(range => range.startContainer.parentElement.closest('.storm-affiliation'));
    return heading?.startOffset > 0 && subtitle.length > 0 && subtitle.every(range => range.startOffset === 0);
  })).toBe(true);
  await expect.poll(() => page.evaluate(() => window.platformArrivals))
    .toEqual(['VU', 'Mosaic', 'LinkedIn', 'Google Scholar']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(portrait).toHaveCSS('animation-name', 'none');
  expect(await page.evaluate(() => CSS.highlights.has('profile-unwritten'))).toBe(false);
  await expect(profile.getByRole('link').first()).toHaveCSS('opacity', '1');
  await page.locator('.menu-toggle').click();
  const panel = page.locator('#more-navigation');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', /^mailto:/);
  await expect(panel).toHaveCSS('animation-name', 'none');
  await expect(panel).toHaveCSS('transition-duration', '0s');
  await expect(page.locator('.menu-lines')).toHaveCSS('transition-duration', '0s');
});

test('the first name stays painted while the surname is being typed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const cover = page.locator('.storm-profile');
  const clip = await cover.evaluate(cover => {
    const word = document.createRange();
    word.selectNodeContents(cover.querySelector('h1').firstChild);
    const { x, y, width, height } = word.getBoundingClientRect();
    const origin = cover.getBoundingClientRect();
    return { x: x - origin.x, y: y - origin.y, width, height };
  });
  await page.waitForFunction(() => Array.from(CSS.highlights.get('profile-unwritten') || [])
    .some(range => range.startContainer.parentElement.matches('.family-name') && range.startOffset > 0));
  const duringTyping = await cover.screenshot();
  await page.waitForFunction(() => !CSS.highlights.has('profile-unwritten'));
  const finished = await cover.screenshot();
  // Compare the light lettering independently of the photograph behind it.
  const ink = await page.evaluate(async ({ frames, clip }) => Promise.all(frames.map(async frame => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + frame;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(clip.x, clip.y, clip.width, clip.height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 170) count++;
    return count;
  })), { frames: [duringTyping, finished].map(frame => frame.toString('base64')), clip });
  expect(ink[1]).toBeGreaterThan(0);
  expect(ink[0] / ink[1]).toBeCloseTo(1, 1);
});

test('research projects support the keyboard, photographs and direct links', async ({ page }) => {
  await page.goto('/#research');
  const gridTab = page.getByRole('tab', { name: 'Power grids' });
  const walksTab = page.getByRole('tab', { name: 'Random walks' });
  await expect(gridTab).toHaveAttribute('aria-selected', 'true');
  await gridTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(walksTab).toBeFocused();
  await expect(walksTab).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(/#random-walks$/);

  const panel = page.getByRole('tabpanel', { name: 'Random walks' });
  const photograph = panel.locator('.project-photo img');
  await expect(photograph).toBeVisible();
  await photograph.evaluate(img => img.decode());
  await accessibility(page);

  await gridTab.click();
  await page.goBack();
  await expect(walksTab).toHaveAttribute('aria-selected', 'true');
  await page.goto('/#network-paths');
  await page.reload();
  await expect(panel.locator('#network-paths')).toBeInViewport();
});

test('single-column layouts collapse the projects and shorten the news', async ({ page }) => {
  const grid = page.locator('#infrastructure');
  const walks = page.locator('#random-walks');
  const newsText = page.locator('.home-updates .record > p');
  for (const viewport of [{ width: 390, height: 844 }, { width: 820, height: 1180 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const gridButton = page.getByRole('button', { name: 'Power grids' });
    const walksButton = page.getByRole('button', { name: 'Random walks' });
    await expect(gridButton).toHaveAttribute('aria-expanded', 'false');
    await expect(grid).toBeHidden();
    await expect(walks).toBeHidden();
    for (const text of await newsText.all()) await expect(text).toBeHidden();

    await gridButton.click();
    await expect(gridButton).toHaveAttribute('aria-expanded', 'true');
    await expect(grid).toBeVisible();
    await walksButton.focus();
    await page.keyboard.press('Space');
    await expect(walks).toBeVisible();
    await expect(grid).toBeHidden();
    await expect(page).toHaveURL(/#random-walks$/);
    await accessibility(page);
    await page.keyboard.press('Enter');
    await expect(walks).toBeHidden();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/#network-paths');
    await expect(page.locator('#network-paths')).toBeInViewport();
    await page.goto('/news/');
    for (const text of await page.locator('.record > p').all()) await expect(text).toBeVisible();
  }

  // Rotating to a wide layout restores the tabs, the open project and the news text.
  await page.goto('/');
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(page.getByRole('tab', { name: 'Power grids' })).toHaveAttribute('aria-selected', 'true');
  await expect(grid).toBeVisible();
  await expect(newsText.first()).toBeVisible();
  await page.getByRole('tab', { name: 'Random walks' }).click();
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect(page.getByRole('button', { name: 'Random walks' })).toHaveAttribute('aria-expanded', 'true');

  // Paper keeps everything, whatever its width.
  await page.emulateMedia({ media: 'print' });
  await expect(grid).toBeVisible();
  await expect(walks).toBeVisible();
  await expect(newsText.first()).toBeVisible();
});

test('phone and tablet touch input opens menus, toggles themes and follows navigation', async ({ browser, baseURL }) => {
  const touchPage = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    await touchPage.goto('/');
    await touchPage.locator('.menu-toggle').tap();
    const toggle = touchPage.getByRole('button', { name: 'Dark theme' });
    const originalTheme = await toggle.getAttribute('aria-pressed');
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-pressed', originalTheme === 'true' ? 'false' : 'true');
    await touchPage.locator('.menu-toggle').tap();
    await touchPage.getByRole('button', { name: 'Random walks' }).tap();
    await expect(touchPage.locator('#random-walks')).toBeVisible();
    await touchPage.setViewportSize({ width: 1024, height: 768 });
    await touchPage.locator('.masthead a[href="/cv/"]').tap();
    await expect(touchPage).toHaveURL(/\/cv\/$/);
  } finally {
    await touchPage.close();
  }
});

test('the homepage opens immediately and later entries fade on scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.fadeStarts = [];
    document.addEventListener('animationstart', event => {
      if (event.animationName === 'text-arrival') window.fadeStarts.push(event.target);
    });
  });
  await page.goto('/');
  const intro = page.locator('.profile-identity');
  const last = page.locator('.home-updates .record').last();
  const starts = element => element.evaluate(el => window.fadeStarts.filter(target => target === el).length);
  await expect(intro).toHaveCSS('opacity', '1');
  expect(await starts(intro)).toBe(0);
  await page.reload();
  await expect(intro).toHaveCSS('opacity', '1');
  expect(await starts(intro)).toBe(0);
  await expect(last).toHaveCSS('opacity', '0');
  await last.scrollIntoViewIfNeeded();
  await expect.poll(() => starts(last)).toBe(1);
  await expect(last).toHaveCSS('opacity', '1');
  await intro.scrollIntoViewIfNeeded();
  await last.scrollIntoViewIfNeeded();
  expect(await starts(last)).toBe(1);
  await page.reload();
  await last.scrollIntoViewIfNeeded();
  await expect.poll(() => starts(last)).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(intro).toHaveCSS('opacity', '1');
  expect(await starts(intro)).toBe(0);
});

test('homepage profile reflows around the portrait', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const identity = page.locator('.profile-identity');
  const links = page.locator('.storm-profile .profile-links');
  const portrait = page.locator('.profile-portrait img');
  await expect(links.getByRole('link')).toHaveCount(4);

  for (const width of [320, 390, 528, 529, 704, 705, 768, 820, 1024, 1088, 1089, 1440]) {
    await test.step(width + ' px', async () => {
      await page.setViewportSize({ width, height: 900 });
      const bio = await identity.boundingBox();
      const photo = await portrait.boundingBox();
      const nav = await links.boundingBox();
      expect(nav.y).toBeGreaterThanOrEqual(bio.y + bio.height - 1);
      if (width <= 1088) expect(bio.x + bio.width).toBeLessThanOrEqual(photo.x);
      if (width <= 704) expect(nav.y).toBeGreaterThanOrEqual(photo.y + photo.height - 1);

      const rows = new Set();
      for (const link of await links.getByRole('link').all()) {
        const box = await link.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        rows.add(Math.round(box.y));
      }
      expect(rows.size).toBe(width <= 528 ? 2 : 1);
    });
  }
});
