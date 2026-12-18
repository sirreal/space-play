// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Drags a line across the drawing canvas. Coordinates are fractions of its size.
 *
 * @param {import('@playwright/test').Page} page
 */
async function line(page, x0, y0, x1, y1) {
  const box = await page.locator('#canvas').boundingBox();
  if (!box) throw new Error('canvas not visible');
  const at = (fx, fy) => [box.x + fx * box.width, box.y + fy * box.height];
  await page.mouse.move(...at(x0, y0));
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10));
  await page.mouse.up();
}

/** Number of non-white pixels on the guide strip, or null while it is hidden. */
const guideInk = (page) =>
  page.locator('#guide').evaluate((c) => {
    if (c.hidden) return null;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 200 || d[i + 1] < 200 || d[i + 2] < 200) n++;
    return n;
  });

test('two creatures, three players, three parts', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Save shares the file where the browser can share files, as Chrome on macOS can; without Web Share it downloads.
  await page.addInitScript(() => {
    delete Navigator.prototype.canShare;
    delete Navigator.prototype.share;
  });
  await page.goto('/corpse/');
  await page.click('#parts-seg button[data-v="3"]');
  await page.click('#creatures-seg button[data-v="2"]');
  const names = ['Ana', 'Leo', 'Mia'];
  for (const [i, n] of names.entries()) await page.locator('#names input').nth(i).fill(n);
  await page.click('#start');

  // Creature c starts with player c, and each part goes to the next player.
  const turns = [
    ['Ana', 'head'], ['Leo', 'body'], ['Mia', 'legs'],
    ['Leo', 'head'], ['Mia', 'body'], ['Ana', 'legs'],
  ];
  for (const [i, [who, part]] of turns.entries()) {
    await expect(page.locator('#pass-name')).toHaveText(who);
    await expect(page.locator('#pass-part')).toHaveText(`You will draw the ${part}`);
    await page.click('#pass');
    await expect(page.locator('#draw-part')).toHaveText(part);

    const first = i % 3 === 0, last = i % 3 === 2;
    if (first) {
      expect(await guideInk(page)).toBeNull();
      // Lines that cross the fold, and one that stays above it.
      await line(page, 0.4, 0.1, 0.42, 0.99);
      await line(page, 0.6, 0.1, 0.58, 0.99);
      await line(page, 0.3, 0.3, 0.7, 0.3);
    } else {
      // The strip shows only the two lines that crossed the fold.
      expect(await guideInk(page)).toBeGreaterThan(500);
      await line(page, 0.42, 0.01, 0.42, 0.99);
      await line(page, 0.58, 0.01, 0.58, 0.99);
    }
    await expect(page.locator('#fold')).toBeVisible({ visible: !last });
    await page.click('#draw-done');
  }

  await expect(page.locator('#reveal-title')).toHaveText('Creature 1 of 2');
  await expect(page.locator('#creature .folded')).toHaveCount(3);
  await page.click('#reveal-next');
  await expect(page.locator('#creature img')).toHaveCount(1);
  await page.click('#reveal-all');
  await expect(page.locator('#creature img')).toHaveCount(3);
  await expect(page.locator('#credits')).toHaveText('Head: Ana · Body: Leo · Legs: Mia');
  await expect(page.locator('#again')).toBeHidden();

  const download = page.waitForEvent('download');
  await page.click('#save');
  const file = await download;
  expect(file.suggestedFilename()).toBe('creature-1.png');
  const png = require('fs').readFileSync(await file.path());
  // PNG IHDR: width and height are big-endian at bytes 16 and 20.
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1000, 1500]);

  await page.click('#next-creature');
  await expect(page.locator('#reveal-title')).toHaveText('Creature 2 of 2');
  await page.click('#reveal-all');
  await expect(page.locator('#credits')).toHaveText('Head: Leo · Body: Mia · Legs: Ana');
  await expect(page.locator('#again')).toBeVisible();

  await page.click('.lang-seg button[data-lang="es"]');
  await expect(page.locator('h1')).toHaveText('Cadáver exquisito');
  await page.click('#to-setup');
  await expect(page.locator('#setup')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Spanish part names and four parts', async ({ page }) => {
  await page.goto('/corpse/');
  await page.click('.lang-seg button[data-lang="es"]');
  await page.click('#parts-seg button[data-v="4"]');
  await page.click('#creatures-seg button[data-v="1"]');
  await page.click('#start');
  await expect(page.locator('#pass-part')).toHaveText('Te toca dibujar la cabeza');
  await expect(page.locator('#pass-progress')).toHaveText('Parte 1 de 4');
  for (const part of ['la cabeza', 'el cuerpo', 'las piernas', 'los pies']) {
    await page.click('#pass');
    await expect(page.locator('#draw-part')).toHaveText(part);
    await page.click('#draw-done');
  }
  await expect(page.locator('#reveal-title')).toHaveText('¡Todos a mirar!');
  await expect(page.locator('#creature .folded')).toHaveCount(4);
});
