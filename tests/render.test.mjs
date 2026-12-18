import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeStreaks, computeLanguagePercentages } from '../profile/fetch.mjs';
import { textToPixelMatrix } from '../profile/lib/pixel-font.mjs';
import { getIconBySlug } from '../profile/lib/icons.mjs';
import { THEMES } from '../profile/lib/theme.mjs';
import { buildAvatarGrid } from '../profile/lib/avatar.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

test('computeLanguagePercentages totals exactly 100%', () => {
  const langs = computeLanguagePercentages({
    TypeScript: 1471068,
    Python: 74722,
    JavaScript: 42949,
    CSS: 18069,
  });
  const total = langs.reduce((sum, l) => sum + l.percent, 0);
  assert.equal(total, 100);
  assert.equal(langs[0].name, 'TypeScript');
});

test('computeStreaks computes total, current, and longest streaks accurately', () => {
  const days = [
    { date: '2026-11-25', contributionCount: 0 },
    { date: '2026-11-26', contributionCount: 2 },
    { date: '2026-11-27', contributionCount: 5 },
    { date: '2026-11-28', contributionCount: 1 },
    { date: '2026-11-29', contributionCount: 0 },
    { date: '2026-11-30', contributionCount: 3 },
  ];
  const res = computeStreaks(days);
  assert.equal(res.totalContributions, 11);
  assert.equal(res.longestStreak, 3);
  assert.equal(res.longestStreakStart, '2026-11-26');
  assert.equal(res.longestStreakEnd, '2026-11-28');
  assert.equal(res.currentStreak, 1);
});

test('textToPixelMatrix builds 5x7 pixel grid with padding', () => {
  const { matrix, rows, cols } = textToPixelMatrix('NIRMIT', 1, 1);
  assert.equal(rows, 9);
  assert.equal(cols, 37);
  assert.equal(matrix.length, 9);
});

test('all configured simple-icons slugs resolve cleanly', async () => {
  const config = JSON.parse(
    await fs.readFile(path.join(ROOT_DIR, 'profile', 'config.json'), 'utf8')
  );
  for (const item of [...config.stack, ...config.socials]) {
    const icon = getIconBySlug(item.slug, THEMES.dark);
    assert.ok(icon.path.length > 10, `Expected SVG path for ${item.slug}`);
  }
});

test('buildAvatarGrid returns a 40x40 grid of 0..6 shades', async () => {
  const avatar = await buildAvatarGrid(path.join(ROOT_DIR, 'profile', 'avatar.jpg'), 'NM');
  assert.equal(avatar.size, 40);
  assert.equal(avatar.grid.length, 40);
  for (const row of avatar.grid) {
    assert.equal(row.length, 40);
    for (const val of row) {
      assert.ok(val >= 0 && val <= 6);
    }
  }
});
