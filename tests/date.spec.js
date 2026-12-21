// S-3: device-local date shown on load.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

test.describe('Honolulu (UTC-10)', () => {
  test.use({ locale: 'en-US', timezoneId: 'Pacific/Honolulu' });

  test('shows local date, not UTC date (AC1, AC4)', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-15T09:30:00Z'));
    await page.goto('/');
    const t = page.locator('time#today');
    await expect(t).toBeVisible();
    await expect(t).toHaveText('October 14, 2026');
    await expect(t).toHaveAttribute('datetime', '2026-10-14');
  });

  test('shows new date after clock advance and reload (AC3)', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-15T09:30:00Z'));
    await page.goto('/');
    await expect(page.locator('time#today')).toHaveText('October 14, 2026');
    await page.clock.setFixedTime(new Date('2026-10-16T09:30:00Z'));
    await page.reload();
    const t = page.locator('time#today');
    await expect(t).toHaveText('October 15, 2026');
    await expect(t).toHaveAttribute('datetime', '2026-10-15');
  });

  test('datetime is non-empty and no console errors on load', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.clock.setFixedTime(new Date('2026-10-15T09:30:00Z'));
    await page.goto('/');
    await expect(page.locator('time#today')).toBeVisible();
    expect(await page.locator('time#today').getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(errors).toEqual([]);
  });
});

test.describe('Kiritimati (UTC+14)', () => {
  test.use({ locale: 'en-US', timezoneId: 'Pacific/Kiritimati' });

  test('shows local date ahead of UTC (AC4)', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-14T20:00:00Z'));
    await page.goto('/');
    await expect(page.locator('time#today')).toHaveText('October 15, 2026');
    await expect(page.locator('time#today')).toHaveAttribute('datetime', '2026-10-15');
  });
});

test('HTML source has no hardcoded date and loads app.js deferred (AC2)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'index.html'), 'utf8');
  const months = '(January|February|March|April|May|June|July|August|September|October|November|December)';
  expect(html).not.toMatch(new RegExp(months + '\s+\d', 'i'));
  expect(html).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  expect(html).not.toMatch(/\d{1,2}\/\d{1,2}\/\d{2,4}/);
  expect(html).toMatch(/<script[^>]*\bsrc="app\.js"[^>]*\bdefer\b/);
});

test('JavaScript disabled: date hidden, noscript notice shown (A10)', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByText('Welcome to the AI-SDLC demo website.')).toBeVisible();
  await expect(page.locator('time#today')).toBeHidden();
  // Playwright's text matchers ignore <noscript>, so inspect the DOM directly.
  const notice = await page.evaluate(() => { const n = document.querySelector('noscript'); const r = n.getBoundingClientRect(); return { text: n.textContent, display: getComputedStyle(n).display, w: r.width, h: r.height }; });
  expect(notice.text).toContain('needs JavaScript');
  expect(notice.display).not.toBe('none');
  expect(notice.w * notice.h).toBeGreaterThan(0);
  await context.close();
});
