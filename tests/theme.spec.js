// S-4: theme toggle switches themes without reload.
const { test, expect } = require('@playwright/test');

test.use({ locale: 'en-US', colorScheme: 'light' });

const bg = (page, sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundColor);
const fg = (page, sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).color);

test('click switches to dark and back without navigation (AC1, AC2)', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const url = page.url();
  await page.evaluate(() => { window.__marker = 'kept'; });
  const before = {
    body: await bg(page, 'body'), text: await fg(page, 'body'), h1: await fg(page, 'h1'),
    date: await fg(page, 'time#today'), tBg: await bg(page, '#theme-toggle'), tFg: await fg(page, '#theme-toggle'),
  };

  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await bg(page, 'body')).toBe('rgb(18, 18, 18)');
  expect(await bg(page, 'body')).not.toBe(before.body);
  expect(await fg(page, 'body')).not.toBe(before.text);
  expect(await fg(page, 'h1')).not.toBe(before.h1);
  expect(await fg(page, 'time#today')).not.toBe(before.date);
  expect(await bg(page, '#theme-toggle')).not.toBe(before.tBg);
  expect(await fg(page, '#theme-toggle')).not.toBe(before.tFg);
  expect(page.url()).toBe(url);
  expect(await page.evaluate(() => window.__marker)).toBe('kept');

  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await bg(page, 'body')).toBe(before.body);
  expect(await fg(page, 'h1')).toBe(before.h1);
  expect(await page.evaluate(() => window.__marker)).toBe('kept');
});

test('keyboard: Tab focuses toggle with visible outline; Enter and Space toggle (AC4)', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('#theme-toggle');
  await expect(toggle).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  const outline = await toggle.evaluate((e) => {
    const s = getComputedStyle(e);
    return { style: s.outlineStyle, width: s.outlineWidth };
  });
  expect(outline).toEqual({ style: 'solid', width: '2px' });
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('toggle has accessible name, role, and a 24px hit target (AC3)', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark theme', pressed: false });
  await expect(toggle).toBeVisible();
  const box = await toggle.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(24);
  expect(box.height).toBeGreaterThanOrEqual(24);
});

test('toggle still works when localStorage throws', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('blocked'); };
  });
  await page.goto('/');
  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

for (const [scheme, theme, pressed, otherBg] of [
  ['dark', 'rgb(18, 18, 18)', 'true', 'rgb(255, 255, 255)'],
  ['light', 'rgb(255, 255, 255)', 'false', 'rgb(18, 18, 18)'],
  ['no-preference', 'rgb(255, 255, 255)', 'false', 'rgb(18, 18, 18)'],
]) {
  test.describe(`S-5 OS preference ${scheme}, empty storage`, () => {
    test.use({ colorScheme: scheme });

    test(`renders ${theme}, aria-pressed=${pressed}, one click flips (AC1-AC3)`, async ({ page }) => {
      await page.goto('/');
      const toggle = page.locator('#theme-toggle');
      await expect(toggle).toBeVisible();
      await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
      expect(await bg(page, 'body')).toBe(theme);
      await expect(toggle).toHaveAttribute('aria-pressed', pressed);
      await toggle.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', pressed === 'true' ? 'light' : 'dark');
      await expect(toggle).toHaveAttribute('aria-pressed', String(pressed !== 'true'));
      expect(await bg(page, 'body')).toBe(otherBg);
    });
  });
}

test.describe('S-5 no flash (AC4)', () => {
  test.use({ colorScheme: 'dark', javaScriptEnabled: false });

  test('dark tokens come from CSS alone, without JavaScript', async ({ page }) => {
    await page.goto('/');
    expect(await bg(page, 'body')).toBe('rgb(18, 18, 18)');
  });
});

test.describe('S-5 explicit choice beats OS preference', () => {
  test.use({ colorScheme: 'dark' });

  test('data-theme="light" renders light under dark OS', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
    expect(await bg(page, 'body')).toBe('rgb(255, 255, 255)');
  });
});

test.describe('S-5 matchMedia unavailable', () => {
  test('falls back to light', async ({ page }) => {
    await page.addInitScript(() => { window.matchMedia = undefined; });
    await page.goto('/');
    await expect(page.locator('#theme-toggle')).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('toggle stays hidden', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#theme-toggle')).toBeHidden();
  });
});
