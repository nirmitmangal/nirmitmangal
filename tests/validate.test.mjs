import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const EXPECTED_CARDS = [
  { file: 'hero.svg', width: 1280, height: 420 },
  { file: 'about.svg', width: 1280, height: 290 },
  { file: 'stack.svg', width: 1280, height: 300 },
  { file: 'stats.svg', width: 630, height: 340 },
  { file: 'languages.svg', width: 630, height: 340 },
  { file: 'streak.svg', width: 1280, height: 310 },
  { file: 'project-1.svg', width: 630, height: 175 },
  { file: 'project-2.svg', width: 630, height: 175 },
  { file: 'project-3.svg', width: 630, height: 175 },
  { file: 'project-4.svg', width: 630, height: 175 },
  { file: 'social-1.svg', width: 300, height: 68 },
  { file: 'social-2.svg', width: 300, height: 68 },
  { file: 'social-3.svg', width: 300, height: 68 },
  { file: 'footer.svg', width: 1280, height: 130 },
];

test('all dark SVG cards exist with valid dimensions and reduced-motion support', async () => {
  for (const card of EXPECTED_CARDS) {
    const filePath = path.join(ROOT_DIR, 'profile', 'cards', 'dark', card.file);
    const svg = await fs.readFile(filePath, 'utf8');
    assert.ok(svg.startsWith('<svg '), `dark/${card.file} must start with <svg`);
    assert.ok(svg.trimEnd().endsWith('</svg>'), `dark/${card.file} must end with </svg>`);
    assert.ok(
      svg.includes(`width="${card.width}" height="${card.height}"`),
      `dark/${card.file} dimensions mismatch`
    );
    assert.ok(
      svg.includes('prefers-reduced-motion: reduce'),
      `dark/${card.file} must support prefers-reduced-motion`
    );
    assert.ok(!svg.includes('<script'), `dark/${card.file} must not contain <script`);
  }
});

test('README.md references existing dark assets without light mode', async () => {
  const readme = await fs.readFile(path.join(ROOT_DIR, 'README.md'), 'utf8');
  assert.ok(!readme.includes('profile/cards/light/'));

  const imgPaths = [...readme.matchAll(/profile\/cards\/dark\/[a-z0-9-]+\.svg/g)].map((m) => m[0]);
  assert.equal(imgPaths.length, 14, 'Expected 14 dark card references');

  for (const rel of imgPaths) {
    await fs.access(path.join(ROOT_DIR, rel));
  }
});

test('profile/data/github.json has valid language percentages and featured projects', async () => {
  const data = JSON.parse(
    await fs.readFile(path.join(ROOT_DIR, 'profile', 'data', 'github.json'), 'utf8')
  );
  assert.ok(Array.isArray(data.languages) && data.languages.length > 0);
  const sum = data.languages.reduce((s, l) => s + l.percent, 0);
  assert.equal(sum, 100);
  assert.ok(Array.isArray(data.featuredProjects) && data.featuredProjects.length === 4);
});
