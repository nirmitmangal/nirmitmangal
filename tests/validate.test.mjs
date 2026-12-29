import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeContributionSummary, getContributionLevel } from '../scripts/github-data.ts';
import { renderContributions } from '../scripts/build-readme.ts';
import { THEMES } from '../scripts/tokens.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const EXPECTED_SVGS = [
  { name: 'hero', width: 900, height: 260 },
  { name: 'stack', width: 900, height: 340 },
  { name: 'telemetry', width: 900, height: 280 },
  { name: 'tracewraith', width: 442, height: 230 },
  { name: 'fieldguard', width: 442, height: 230 },
  { name: 'paypal-intent', width: 442, height: 230 },
  { name: 'shipsignal', width: 442, height: 230 },
  { name: 'contributions', width: 900, height: 280 },
  { name: 'metrics', width: 900, height: 190 },
  { name: 'activity', width: 900, height: 210 },
  { name: 'social-github', width: 290, height: 56 },
  { name: 'social-linkedin', width: 290, height: 56 },
  { name: 'social-email', width: 290, height: 56 },
  { name: 'footer', width: 900, height: 84 },
];

test('all 26 dark and light SVGs pass strict safety, dimension, XML, and reduced-motion checks', async () => {
  for (const mode of ['dark', 'light']) {
    for (const item of EXPECTED_SVGS) {
      const file = `${item.name}-${mode}.svg`;
      const svg = await fs.readFile(path.join(ROOT_DIR, 'assets', file), 'utf8');
      assert.ok(svg.startsWith('<svg '), `${file} must start with <svg`);
      assert.ok(svg.trimEnd().endsWith('</svg>'), `${file} must end with </svg>`);
      assert.ok(
        svg.includes(`width="${item.width}" height="${item.height}"`),
        `${file} must match ${item.width}x${item.height}`
      );
      assert.ok(!svg.includes('<foreignObject'), `${file} must not contain <foreignObject`);
      assert.ok(!svg.includes('<script'), `${file} must not contain <script`);
      assert.ok(!svg.includes('https://'), `${file} must not embed external https:// URLs`);
      assert.ok(
        svg.includes('prefers-reduced-motion: reduce'),
        `${file} must support prefers-reduced-motion`
      );
      assert.ok(
        !/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/.test(svg),
        `${file} contains unescaped XML ampersand`
      );
    }
  }
});

test('Signal ships responsive panels with working links and script-free image sources', async () => {
  const readme = await fs.readFile(path.join(ROOT_DIR, 'README.md'), 'utf8');
  for (const repo of ['TRACEWRAITH', 'ShipSignal', 'vowrivet']) {
    assert.ok(readme.includes('href="https://github.com/nirmitmangal/' + repo + '"'));
  }
  assert.doesNotMatch(readme, /FIELDGUARD|paypal-intent/i);
  assert.match(readme, /max-width: 720px/);
  const refs = [...readme.matchAll(/(?:src|srcset)="(assets\/signal\/[a-z0-9-]+\.svg)"/g)];
  assert.ok(refs.length >= 18);
  for (const [, file] of refs) {
    const source = await fs.readFile(path.join(ROOT_DIR, file), 'utf8');
    assert.match(source, /^<svg /);
    assert.match(source.trim(), /<\/svg>$/);
    assert.doesNotMatch(source, /<foreignObject|<script|\shref=|\sonload=|https:\/\//i);
    if (source.includes('<animate')) {
      assert.match(source, /prefers-reduced-motion: reduce/);
      assert.match(source, /repeatCount="indefinite"/);
    }
    if (file.includes('-mobile')) assert.match(source, /width="480"/);
    assert.doesNotMatch(source, /NaN|undefined|Infinity/);
  }
});

test('computeContributionSummary calculates streaks, most active month, and week boundaries', () => {
  const weeks = [
    {
      contributionDays: [
        { date: '2026-11-22', contributionCount: 0, weekday: 0 },
        { date: '2026-11-27', contributionCount: 4, weekday: 5 },
        { date: '2026-11-28', contributionCount: 2, weekday: 6 },
      ],
    },
    {
      contributionDays: [
        { date: '2026-11-29', contributionCount: 1, weekday: 0 },
        { date: '2026-12-01', contributionCount: 0, weekday: 2 },
        { date: '2026-12-17', contributionCount: 3, weekday: 4 },
        { date: '2026-12-18', contributionCount: 0, weekday: 5 },
      ],
    },
  ];
  const summary = computeContributionSummary(weeks);
  assert.equal(summary.available, true);
  assert.equal(summary.totalContributions, 10);
  assert.equal(summary.longestStreak, 3);
  assert.equal(summary.longestStreakStart, '2026-11-27');
  assert.equal(summary.longestStreakEnd, '2026-11-29');
  assert.equal(summary.currentStreak, 1);
  assert.deepEqual(summary.mostActiveMonth, { label: 'Nov 2026', count: 7 });
  assert.equal(summary.periodStart, '2026-11-22');
  assert.equal(summary.periodEnd, '2026-12-18');
  assert.equal(getContributionLevel({ date: '2026-11-27', contributionCount: 4 }), 3);
});

test('renderContributions renders explicit unavailable state when data is empty', () => {
  const svg = renderContributions(THEMES.dark, []);
  assert.ok(svg.includes('CONTRIBUTION DATA UNAVAILABLE'));
  assert.ok(svg.includes('width="900" height="280"'));
});
