import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, escapeXml, truncateText, wrapText } from './lib/theme.mjs';
import { getEmbeddedFontCss } from './lib/fonts.mjs';
import { getIconBySlug } from './lib/icons.mjs';
import { textToPixelMatrix } from './lib/pixel-font.mjs';
import { buildAvatarGrid } from './lib/avatar.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');

const BASE_ANIM_CSS = `
  @keyframes sqCycle {
    0%, 14% { opacity: 1; transform: scale(1); }
    22%, 28% { opacity: 0.14; transform: scale(0.86); }
    44%, 100% { opacity: 1; transform: scale(1); }
  }
  @keyframes rowCycle {
    0%, 14% { opacity: 1; transform: translateX(0); }
    22%, 28% { opacity: 0.15; transform: translateX(-6px); }
    45%, 100% { opacity: 1; transform: translateX(0); }
  }
  @keyframes tileFlip {
    0%, 14% { opacity: 1; transform: scaleY(1); }
    22%, 28% { opacity: 0.18; transform: scaleY(0.2); }
    44%, 100% { opacity: 1; transform: scaleY(1); }
  }
  @keyframes sweepGlow {
    0%, 48% { opacity: 1; }
    56% { opacity: 0.65; }
    64%, 100% { opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    * {
      animation: none !important;
      transition: none !important;
    }
  }
`;

function svgShell(width, height, theme, fontCss, extraCss, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    ${BASE_ANIM_CSS}
    ${extraCss}
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>
  ${body}
</svg>\n`;
}

function sectionHeader(title, cmd, theme, rightBadge = '') {
  return `
    <rect x="32" y="28" width="12" height="12" rx="2.5" fill="${theme.high}"/>
    <text x="54" y="39" class="sans" font-size="16" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>
    <text x="${54 + title.length * 10 + 14}" y="39" class="mono" font-size="13" fill="${theme.secondary}">${escapeXml(cmd)}</text>
    ${rightBadge}
  `;
}

function sampleBadge(theme, x, label = 'Sample data') {
  return `
    <rect x="${x}" y="22" width="108" height="24" rx="6" fill="${theme.empty}" stroke="${theme.border}"/>
    <text x="${x + 54}" y="38" text-anchor="middle" class="mono" font-size="11" fill="${theme.secondary}">${escapeXml(label)}</text>
  `;
}

function renderHero(theme, fontCss, config, github, avatar) {
  const width = 1280;
  const height = 420;

  // Left: 40x40 avatar grid
  const avX = 34;
  const avY = 30;
  const avCell = 8;
  const avStep = 9;
  const avatarRects = [];
  for (let r = 0; r < avatar.size; r += 1) {
    for (let c = 0; c < avatar.size; c += 1) {
      const shadeIdx = avatar.grid[r][c];
      const fill = theme.shades7[shadeIdx];
      const delay = ((c + r * 0.4) * 0.035).toFixed(2);
      avatarRects.push(
        `<rect x="${avX + c * avStep}" y="${avY + r * avStep}" width="${avCell}" height="${avCell}" rx="1.5" fill="${fill}" style="transform-box:fill-box;transform-origin:center;animation:sqCycle 12s ease-in-out ${delay}s infinite"/>`
      );
    }
  }

  // Right: 5x7 pixel typography for shortName
  const { matrix, rows, cols } = textToPixelMatrix(config.shortName, 1, 1);
  const availW = 812;
  const step = Math.min(22, Math.floor(availW / cols));
  const cell = Math.max(10, step - 3);
  const gridW = cols * step - 3;
  const startX = 432 + Math.floor((availW - gridW) / 2);
  const startY = 36;

  const nameRects = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const active = matrix[r][c] === 1;
      const x = startX + c * step;
      const y = startY + r * step;
      if (active) {
        const delay = (c * 0.055 + r * 0.02).toFixed(2);
        nameRects.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${theme.high}" style="transform-box:fill-box;transform-origin:center;animation:sqCycle 12s ease-in-out ${delay}s infinite"/>`
        );
      } else {
        nameRects.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${theme.empty}"/>`
        );
      }
    }
  }

  const infoY = startY + rows * step + 42;
  const badge = github.isSample ? sampleBadge(theme, 1140) : '';

  const body = `
    ${badge}
    <g>${avatarRects.join('')}</g>
    <g>${nameRects.join('')}</g>
    <text x="${startX}" y="${infoY}" class="sans" font-size="22" font-weight="600" fill="${theme.text}">${escapeXml(config.role)}</text>
    <rect x="${startX}" y="${infoY + 24}" width="11" height="11" rx="2.5" fill="${theme.high}"/>
    <text x="${startX + 20}" y="${infoY + 34}" class="mono" font-size="15" fill="${theme.secondary}">${escapeXml(config.location)}  ·  @${escapeXml(config.username)}</text>
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderAbout(theme, fontCss, config) {
  const width = 1280;
  const height = 290;
  const entries = (config.about || []).slice(0, 5);
  const startY = 84;
  const rowStep = 38;
  const lineEndY = startY + Math.max(0, entries.length - 1) * rowStep;

  const rowsSvg = entries
    .map((entry, idx) => {
      const y = startY + idx * rowStep;
      const delay = (idx * 0.25).toFixed(2);
      const headTag = entry.head
        ? `<tspan fill="${theme.max}" font-weight="700"> (HEAD → main)</tspan>`
        : '';
      const dotFill = entry.head ? theme.max : theme.high;
      return `
        <g style="animation:rowCycle 12s ease-in-out ${delay}s infinite">
          <circle cx="44" cy="${y - 5}" r="5.5" fill="${dotFill}" stroke="${theme.card}" stroke-width="2"/>
          <text x="68" y="${y}" class="mono" font-size="14" fill="${theme.secondary}">${escapeXml(entry.hash)}${headTag}</text>
          <text x="${entry.head ? 278 : 154}" y="${y}" class="sans" font-size="15" fill="${theme.text}">${escapeXml(truncateText(entry.message, 86))}</text>
          <text x="1244" y="${y}" text-anchor="end" class="mono" font-size="13" fill="${theme.secondary}">${escapeXml(entry.date)}</text>
        </g>
      `;
    })
    .join('');

  const body = `
    ${sectionHeader('about', 'git log --graph', theme)}
    <line x1="44" y1="${startY - 5}" x2="44" y2="${lineEndY - 5}" stroke="${theme.high}" stroke-width="2.5" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderStack(theme, fontCss, config) {
  const width = 1280;
  const height = 300;
  const items = (config.stack || []).slice(0, 16);
  const cols = 8;
  const tileW = 138;
  const tileH = 92;
  const gapX = 14;
  const gapY = 14;
  const startX = 39;
  const startY = 74;

  const tiles = items
    .map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const icon = getIconBySlug(item.slug, theme);
      const delay = (idx * 0.12).toFixed(2);
      const iconScale = 28 / 24;
      const iconX = x + tileW / 2 - 14;
      const iconY = y + 18;

      return `
        <g style="transform-box:fill-box;transform-origin:center;animation:tileFlip 12s ease-in-out ${delay}s infinite">
          <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1.5"/>
          <g transform="translate(${iconX}, ${iconY}) scale(${iconScale})">
            <path d="${icon.path}" fill="${icon.fill}"/>
          </g>
          <text x="${x + tileW / 2}" y="${y + 72}" text-anchor="middle" class="sans" font-size="12.5" font-weight="600" fill="${theme.text}">${escapeXml(item.name)}</text>
        </g>
      `;
    })
    .join('');

  const body = `
    ${sectionHeader('stack', `ls ~/stack | wc -l  ${items.length}`, theme)}
    ${tiles}
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderStats(theme, fontCss, github) {
  const width = 630;
  const height = 340;
  const stats = github.stats || {};
  const metrics = [
    { label: 'Commits', value: stats.commits ?? 0 },
    { label: 'PRs', value: stats.pullRequests ?? 0 },
    { label: 'Issues', value: stats.issues ?? 0 },
    { label: 'Stars', value: stats.stars ?? 0 },
    { label: 'Repos', value: stats.publicRepos ?? 0 },
  ];

  const maxRows = 10;
  const sq = 16;
  const gap = 4;
  const step = sq + gap;
  const colPositions = [78, 188, 298, 408, 518];
  const baseBottomY = 282;

  const towers = metrics
    .map((m, idx) => {
      const cx = colPositions[idx];
      const val = Number(m.value) || 0;
      const filled =
        val <= 0 ? 0 : Math.min(maxRows, Math.max(1, Math.round(Math.log10(val + 1) * 4.2)));
      const squares = [];
      for (let row = 0; row < maxRows; row += 1) {
        const y = baseBottomY - (row + 1) * step;
        const isFilled = row < filled;
        let fill = theme.empty;
        if (isFilled) {
          const ratio = (row + 1) / Math.max(1, filled);
          fill = ratio > 0.75 ? theme.max : ratio > 0.45 ? theme.high : theme.medium;
        }
        const delay = (idx * 0.16 + row * 0.06).toFixed(2);
        const anim = isFilled
          ? `style="transform-box:fill-box;transform-origin:center;animation:sqCycle 12s ease-in-out ${delay}s infinite"`
          : '';
        squares.push(
          `<rect x="${cx - 18}" y="${y}" width="36" height="${sq}" rx="3.5" fill="${fill}" ${anim}/>`
        );
      }

      const valY = baseBottomY - maxRows * step - 10;
      return `
        ${squares.join('')}
        <text x="${cx}" y="${valY}" text-anchor="middle" class="mono" font-size="16" font-weight="700" fill="${theme.text}">${val}</text>
        <text x="${cx}" y="${baseBottomY + 22}" text-anchor="middle" class="sans" font-size="13" font-weight="600" fill="${theme.secondary}">${escapeXml(m.label)}</text>
      `;
    })
    .join('');

  const badge =
    github.isSample || github.statsPartial
      ? sampleBadge(theme, 494, github.isSample ? 'Sample data' : 'Partial data')
      : '';

  const body = `
    ${sectionHeader('stats', 'gh api user --stats', theme, badge)}
    ${towers}
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderLanguages(theme, fontCss, github) {
  const width = 630;
  const height = 340;
  const langs = (github.languages || []).length
    ? github.languages
    : [{ name: 'No data', percent: 100, color: theme.empty }];

  // Expand percentages into 100 cells
  const cells = [];
  for (const lang of langs) {
    for (let i = 0; i < lang.percent && cells.length < 100; i += 1) {
      cells.push(lang.color);
    }
  }
  while (cells.length < 100) {
    cells.push(langs[langs.length - 1].color);
  }

  const gridX = 36;
  const gridY = 82;
  const sq = 18;
  const step = 22;
  const gridRects = [];

  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = ((r + c) * 0.08).toFixed(2);
    gridRects.push(
      `<rect x="${gridX + c * step}" y="${gridY + r * step}" width="${sq}" height="${sq}" rx="3.5" fill="${cells[i]}" style="transform-box:fill-box;transform-origin:center;animation:sqCycle 12s ease-in-out ${delay}s infinite"/>`
    );
  }

  const legendX = 296;
  const legendStartY = 104;
  const legendRows = langs
    .map((lang, idx) => {
      const y = legendStartY + idx * 34;
      return `
        <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="3" fill="${lang.color}"/>
        <text x="${legendX + 24}" y="${y}" class="sans" font-size="14" font-weight="600" fill="${theme.text}">${escapeXml(lang.name)}</text>
        <text x="594" y="${y}" text-anchor="end" class="mono" font-size="14" font-weight="700" fill="${theme.secondary}">${lang.percent}%</text>
      `;
    })
    .join('');

  const badge = github.isSample ? sampleBadge(theme, 494) : '';
  const body = `
    ${sectionHeader('languages', 'linguist --breakdown', theme, badge)}
    <g>${gridRects.join('')}</g>
    ${legendRows}
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderStreak(theme, fontCss, github) {
  const width = 1280;
  const height = 310;
  const cal = github.calendar || {};
  const weeks = (cal.weeks || []).slice(-53);

  const sq = 16;
  const step = 21;
  const gridX = 82;
  const gridY = 118;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;
  const monthLabels = [];
  const dayRects = [];

  weeks.forEach((week, wIdx) => {
    const days = week.contributionDays || [];
    if (days.length > 0) {
      const month = Number(days[0].date.slice(5, 7)) - 1;
      if (month !== lastMonth) {
        lastMonth = month;
        monthLabels.push(
          `<text x="${gridX + wIdx * step}" y="${gridY - 12}" class="mono" font-size="11.5" fill="${theme.secondary}">${monthNames[month]}</text>`
        );
      }
    }

    for (const day of days) {
      const dow = day.weekday ?? new Date(`${day.date}T00:00:00Z`).getUTCDay();
      const count = Number(day.contributionCount ?? 0);
      const level =
        day.level !== undefined
          ? day.level
          : count === 0
            ? 0
            : count <= 1
              ? 1
              : count <= 3
                ? 2
                : count <= 6
                  ? 3
                  : 4;
      const fill = theme.shades5[Math.min(4, Math.max(0, level))];
      const delay = (wIdx * 0.045 + dow * 0.03).toFixed(2);
      const anim =
        level > 0
          ? `style="transform-box:fill-box;transform-origin:center;animation:sqCycle 12s ease-in-out ${delay}s infinite"`
          : '';
      dayRects.push(
        `<rect x="${gridX + wIdx * step}" y="${gridY + dow * step}" width="${sq}" height="${sq}" rx="3" fill="${fill}" ${anim}/>`
      );
    }
  });

  const weekdays = [
    { label: 'Mon', row: 1 },
    { label: 'Wed', row: 3 },
    { label: 'Fri', row: 5 },
  ]
    .map(
      (d) =>
        `<text x="${gridX - 14}" y="${gridY + d.row * step + 12}" text-anchor="end" class="mono" font-size="11.5" fill="${theme.secondary}">${d.label}</text>`
    )
    .join('');

  const longestDates =
    cal.longestStreakStart && cal.longestStreakEnd
      ? `${cal.longestStreakStart} – ${cal.longestStreakEnd}`
      : 'No active streak';

  const summary = `
    <text x="82" y="76" class="sans" font-size="14" fill="${theme.secondary}">Total: <tspan class="mono" font-weight="700" fill="${theme.text}">${cal.totalContributions ?? 0}</tspan></text>
    <text x="240" y="76" class="sans" font-size="14" fill="${theme.secondary}">Current streak: <tspan class="mono" font-weight="700" fill="${theme.text}">${cal.currentStreak ?? 0} days</tspan></text>
    <text x="450" y="76" class="sans" font-size="14" fill="${theme.secondary}">Longest streak: <tspan class="mono" font-weight="700" fill="${theme.max}">${cal.longestStreak ?? 0} days</tspan> <tspan class="mono" font-size="12" fill="${theme.secondary}">(${escapeXml(longestDates)})</tspan></text>
  `;

  const badge = github.isSample ? sampleBadge(theme, 1140) : '';

  const body = `
    ${sectionHeader('streak', 'git rev-list --count --all', theme, badge)}
    ${summary}
    ${monthLabels.join('')}
    ${weekdays}
    <g>${dayRects.join('')}</g>
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderProjectCard(theme, fontCss, repo, idx) {
  const width = 630;
  const height = 175;
  const descLines = wrapText(repo.description || 'Public repository on GitHub.', 66, 2);
  const langName = repo.primaryLanguage?.name || 'Markdown';
  const langColor = repo.primaryLanguage?.color || theme.secondary;

  const fallbackTopics = Object.keys(repo.languages || {}).slice(0, 2).map((l) => l.toLowerCase());
  const topics = (repo.topics?.length ? repo.topics : fallbackTopics).slice(0, 3);

  let tagX = 32;
  const tagsSvg = topics
    .map((topic) => {
      const label = truncateText(topic, 16);
      const pillW = label.length * 7.5 + 20;
      const svg = `
        <rect x="${tagX}" y="124" width="${pillW}" height="24" rx="6" fill="${theme.empty}" stroke="${theme.border}"/>
        <text x="${tagX + pillW / 2}" y="140" text-anchor="middle" class="mono" font-size="11.5" fill="${theme.secondary}">${escapeXml(label)}</text>
      `;
      tagX += pillW + 8;
      return svg;
    })
    .join('');

  const delay = (idx * 0.25).toFixed(2);
  const body = `
    <g style="animation:rowCycle 12s ease-in-out ${delay}s infinite">
      <rect x="28" y="26" width="10" height="10" rx="2" fill="${theme.high}"/>
      <rect x="40" y="26" width="10" height="10" rx="2" fill="${theme.medium}"/>
      <rect x="28" y="38" width="10" height="10" rx="2" fill="${theme.low}"/>
      <rect x="40" y="38" width="10" height="10" rx="2" fill="${theme.max}"/>
      <text x="64" y="42" class="mono" font-size="18" font-weight="700" fill="${theme.text}">${escapeXml(repo.name)}</text>
      <text x="598" y="42" text-anchor="end" class="mono" font-size="12" fill="${theme.secondary}">★ ${repo.stars ?? 0}</text>
      <text x="32" y="76" class="sans" font-size="14" fill="${theme.secondary}">${escapeXml(descLines[0] || '')}</text>
      ${descLines[1] ? `<text x="32" y="96" class="sans" font-size="14" fill="${theme.secondary}">${escapeXml(descLines[1])}</text>` : ''}
      ${tagsSvg}
      <circle cx="512" cy="136" r="5.5" fill="${langColor}"/>
      <text x="524" y="140" class="mono" font-size="12.5" fill="${theme.text}">${escapeXml(langName)}</text>
    </g>
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderSocialButton(theme, fontCss, social, idx) {
  const width = 300;
  const height = 68;
  const icon = getIconBySlug(social.slug, theme);
  const delay = (idx * 0.2).toFixed(2);

  const body = `
    <g style="animation:rowCycle 12s ease-in-out ${delay}s infinite">
      <rect x="16" y="16" width="36" height="36" rx="8" fill="${theme.empty}" stroke="${theme.border}"/>
      <g transform="translate(23, 23) scale(0.92)">
        <path d="${icon.path}" fill="${icon.fill}"/>
      </g>
      <text x="66" y="31" class="sans" font-size="14" font-weight="700" fill="${theme.text}">${escapeXml(social.label)}</text>
      <text x="66" y="49" class="mono" font-size="11.5" fill="${theme.secondary}">${escapeXml(truncateText(social.value, 26))}</text>
      <rect x="272" y="28" width="10" height="10" rx="2.5" fill="${theme.high}"/>
    </g>
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

function renderFooter(theme, fontCss, config) {
  const width = 1280;
  const height = 130;
  const cmd = config.terminalFooter?.command || 'git push origin main';
  const status = config.terminalFooter?.status || 'Everything up-to-date';

  const barCount = 34;
  const barX = 36;
  const barY = 60;
  const squares = [];
  for (let i = 0; i < barCount; i += 1) {
    const shade = theme.shades5[Math.min(4, Math.floor((i / barCount) * 4) + 1)];
    const delay = (i * 0.05).toFixed(2);
    squares.push(
      `<rect x="${barX + i * 20}" y="${barY}" width="15" height="15" rx="3" fill="${shade}" style="transform-box:fill-box;transform-origin:center;animation:sqCycle 12s ease-in-out ${delay}s infinite"/>`
    );
  }

  const body = `
    <text x="36" y="42" class="mono" font-size="15" font-weight="700" fill="${theme.high}">$ <tspan fill="${theme.text}">${escapeXml(cmd)}</tspan></text>
    <g>${squares.join('')}</g>
    <text x="36" y="102" class="mono" font-size="14" font-weight="700" fill="${theme.max}">✓ ${escapeXml(status)}</text>
  `;

  return svgShell(width, height, theme, fontCss, '', body);
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const github = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  const fontCss = await getEmbeddedFontCss();
  const avatarPath = path.resolve(ROOT_DIR, config.avatarPath || 'profile/avatar.jpg');
  const avatar = await buildAvatarGrid(avatarPath, config.initials);

  const projects = (github.featuredProjects || []).slice(0, 4);
  const socials = config.socials || [];

  for (const themeKey of ['dark']) {
    const theme = THEMES[themeKey];
    const outDir = path.join(__dirname, 'cards', themeKey);
    await fs.mkdir(outDir, { recursive: true });

    const files = new Map([
      ['hero.svg', renderHero(theme, fontCss, config, github, avatar)],
      ['about.svg', renderAbout(theme, fontCss, config)],
      ['stack.svg', renderStack(theme, fontCss, config)],
      ['stats.svg', renderStats(theme, fontCss, github)],
      ['languages.svg', renderLanguages(theme, fontCss, github)],
      ['streak.svg', renderStreak(theme, fontCss, github)],
      ['footer.svg', renderFooter(theme, fontCss, config)],
    ]);

    projects.forEach((repo, i) => {
      files.set(`project-${i + 1}.svg`, renderProjectCard(theme, fontCss, repo, i));
    });
    socials.forEach((social, i) => {
      files.set(`social-${i + 1}.svg`, renderSocialButton(theme, fontCss, social, i));
    });

    await Promise.all(
      [...files.entries()].map(([name, content]) =>
        fs.writeFile(path.join(outDir, name), content, 'utf8')
      )
    );
  }

  console.log(
    `Rendered dark SVG cards (${avatar.hasPhoto ? 'photo avatar' : 'initials fallback'}) -> profile/cards/dark`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
