// S-2: heading, tab title, welcome message, document structure.
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
});

test('exactly one h1 reading "AI-SDLC Demo"', async ({ page }) => {
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('AI-SDLC Demo');
});

test('document.title is "AI-SDLC Demo"', async ({ page }) => {
  expect(await page.evaluate(() => document.title)).toBe('AI-SDLC Demo');
});

for (const width of [320, 375, 1280]) {
  test(`welcome text is fully inside the initial viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 568 });
    const welcome = page.getByText('Welcome to the AI-SDLC demo website.', { exact: true });
    await expect(welcome).toHaveCount(1);
    expect(await welcome.isVisible()).toBe(true);
    const box = await welcome.boundingBox();
    const vp = page.viewportSize();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  });
}

test('no horizontal overflow at 320px', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(overflow).toBe(true);
});

test('html lang is en and landmarks exist', async ({ page }) => {
  await expect(page.locator('html[lang="en"]')).toHaveCount(1);
  await expect(page.locator('header')).toHaveCount(1);
  await expect(page.locator('main')).toHaveCount(1);
});

test('heading levels start at h1 and do not skip', async ({ page }) => {
  const levels = await page.$$eval('h1,h2,h3,h4,h5,h6', (els) => els.map((e) => Number(e.tagName[1])));
  expect(levels[0]).toBe(1);
  for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
});

test('text is real text: no images or canvas', async ({ page }) => {
  await expect(page.locator('img, picture, svg, canvas')).toHaveCount(0);
});

test('no external requests', async ({ page }) => {
  const origins = new Set();
  page.on('request', (r) => origins.add(new URL(r.url()).origin));
  await page.reload();
  expect([...origins]).toHaveLength(1);
});
