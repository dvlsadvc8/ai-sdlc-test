// S-1 scaffold checks: the page is served, and the repository holds no secrets or framework files.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['node_modules', '.git', '.worktrees', 'playwright-report', 'test-results']);
const SKIP_FILES = new Set(['package-lock.json', 'scaffold.spec.js']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

test('page responds 200 with a lang attribute and an h1', async ({ page }) => {
  const response = await page.goto('/');
  expect(response.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
  await expect(page.locator('h1')).toHaveCount(1);
});

test('missing files return 404 and traversal is refused', async ({ request }) => {
  expect((await request.get('/no-such-file.html')).status()).toBe(404);
  expect((await request.get('/..%2f..%2fpackage.json')).status()).toBe(404);
});

test('repository files contain no secret-like patterns', () => {
  // Patterns are assembled from fragments so this file does not match itself.
  const patterns = [
    new RegExp('gh' + 'p_[A-Za-z0-9]{20,}'),
    new RegExp('github_' + 'pat_[A-Za-z0-9_]{20,}'),
    new RegExp('AK' + 'IA[0-9A-Z]{16}'),
    new RegExp('-----BEGIN ' + '[A-Z ]*PRIVATE KEY'),
    new RegExp('pass' + 'w(?:or)?d\\s*[=:]\\s*\\S+', 'i'),
  ];
  const hits = [];
  for (const file of walk(repoRoot)) {
    if (SKIP_FILES.has(path.basename(file))) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const p of patterns) if (p.test(text)) hits.push(`${path.relative(repoRoot, file)}: ${p}`);
  }
  expect(hits).toEqual([]);
});

test('no AI-SDLC framework files or paths are present', () => {
  const forbiddenNames = new Set(['state.sh', 'init.sh']);
  const framework = 'C:/repos/' + 'ai-sdlc';
  const files = walk(repoRoot).filter((f) => !f.split(path.sep).includes('.ai-sdlc'));
  const named = files.filter((f) => forbiddenNames.has(path.basename(f))).map((f) => path.relative(repoRoot, f));
  expect(named).toEqual([]);
  const referencing = files
    .filter((f) => fs.readFileSync(f, 'utf8').toLowerCase().includes(framework.toLowerCase() + '/'))
    .map((f) => path.relative(repoRoot, f));
  expect(referencing).toEqual([]);
});

test('no runtime dependencies are declared', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  expect(pkg.dependencies || {}).toEqual({});
  expect(Object.keys(pkg.devDependencies).sort()).toEqual(['@axe-core/playwright', '@playwright/test']);
});
