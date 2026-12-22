// @ts-check
const { test, expect } = require('@playwright/test');

const PAGES = ['/', '/charades/', '/spy/', '/stop/', '/connect4/', '/dots/', '/ultimate/', '/codebreaker/', '/wavelength/', '/telephone/', '/corpse/'];

for (const path of PAGES) {
  test(`${path} loads without errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(path);
    const footer = page.locator('footer');
    await expect(footer.getByRole('link', { name: 'sirre.al' })).toBeVisible();
    await expect(footer.getByRole('link', { name: 'sirre.al' })).toHaveAttribute('href', 'https://sirre.al/');
    const github = footer.getByRole('link', { name: 'GitHub', exact: true });
    await expect(github).toBeVisible();
    await expect(github).toHaveAttribute('href', 'https://github.com/sirreal/space-play');
    await expect(github.locator('svg[aria-hidden=true]')).toBeVisible();
    await expect(footer.getByRole('link', { name: 'Made with Spacefast' })).toHaveAttribute('href', 'https://spacefast.com/');
    await expect(page.locator('.made-with img')).toBeVisible();
    await expect(page.locator('.sound-btn')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('every game on the home page has a card', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page.locator('nav.games a.game').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs.sort()).toEqual(PAGES.filter((p) => p !== '/').sort());
});

test('the service worker precaches every page and its files', async ({ page, request }) => {
  const sw = await (await request.get('/sw.js')).text();
  const list = sw.slice(sw.indexOf('const FILES = ['), sw.indexOf('];'));
  const files = [...list.matchAll(/'(\/[^']*)'/g)].map((m) => m[1]);
  for (const path of PAGES) expect(files).toContain(path);
  for (const file of files) {
    expect((await request.get(file)).status(), file).toBe(200);
  }
  // Every script and stylesheet a page loads must be precached, or it breaks offline.
  for (const path of PAGES) {
    await page.goto(path);
    const deps = await page.evaluate(() =>
      [...document.querySelectorAll('script[src], link[rel="stylesheet"]')].map((el) => new URL(el.src || el.href).pathname));
    for (const dep of deps) expect(files, `${path} loads ${dep}`).toContain(dep);
  }
});

test('language choice is shared between games', async ({ page }) => {
  await page.goto('/wavelength/');
  await page.click('.lang-seg button[data-lang="es"]');
  await page.goto('/telephone/');
  await expect(page.locator('h1')).toHaveText('Teléfono dibujado');
});
