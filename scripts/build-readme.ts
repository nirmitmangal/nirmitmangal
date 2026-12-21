import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, type ThemeTokens, cornerMarks, esc, svgDocument } from './tokens.ts';
import {
  type ContributionWeek,
  computeContributionSummary,
  getContributionLevel,
} from './github-data.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');

const PROFILE = {
  name: 'NIRMIT MANGAL',
  role: 'Software, AI & Systems Builder',
  academic: 'B.Tech Communication and Computer Engineering (CCE), LNMIIT',
  location: 'Jaipur, India',
  githubUrl: 'https://github.com/nirmitmangal',
  linkedinUrl: 'https://www.linkedin.com/in/nirmit-mangal-tech',
  email: 'nirmitmangal7@gmail.com',
};

function renderHero(t: ThemeTokens): string {
  const cx = 695;
  const cy = 130;
  const nodes = [
    { label: 'SYSTEMS', angle: -90, r: 94, color: t.cyan },
    { label: 'AI', angle: -18, r: 94, color: t.emerald },
    { label: 'PROTOCOLS', angle: 54, r: 94, color: t.cyan },
    { label: 'PRODUCT', angle: 126, r: 94, color: t.amber },
    { label: 'INFRASTRUCTURE', angle: 198, r: 94, color: t.cyan },
  ];

  const hexPts = Array.from({ length: 6 }, (_, i) => {
    const a = (i * 60 - 30) * (Math.PI / 180);
    return `${(cx + 22 * Math.cos(a)).toFixed(1)},${(cy + 22 * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

  const nodeMarkup = nodes
    .map((n, idx) => {
      const rad = (n.angle * Math.PI) / 180;
      const nx = cx + n.r * Math.cos(rad);
      const ny = cy + n.r * Math.sin(rad);
      const midRad = ((n.angle - 16) * Math.PI) / 180;
      const mx = cx + 52 * Math.cos(midRad);
      const my = cy + 52 * Math.sin(midRad);
      const anchor = nx > cx + 14 ? 'start' : nx < cx - 14 ? 'end' : 'middle';
      const lx = nx + (nx > cx + 14 ? 12 : nx < cx - 14 ? -12 : 0);
      const ly = ny + (ny < cy - 55 ? -12 : ny > cy + 55 ? 18 : 4);
      const delay = (idx * 0.45).toFixed(2);

      return `
        <path d="M ${cx} ${cy} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}" fill="none" stroke="${t.border}" stroke-width="1.25"/>
        <path d="M ${cx} ${cy} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}" fill="none" stroke="${n.color}" stroke-width="1.25" stroke-dasharray="6 12" style="animation: dashFlow 3.2s linear ${delay}s infinite"/>
        <circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="5" fill="${t.card}" stroke="${n.color}" stroke-width="1.75"/>
        <circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="2" fill="${n.color}" style="animation: pulseSoft 2.8s ease-in-out ${delay}s infinite"/>
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" class="mono" font-size="9.5" font-weight="700" fill="${t.secondary}" letter-spacing="0.8">${n.label}</text>
      `;
    })
    .join('');

  const body = `
    ${cornerMarks(900, 260, t)}
    <!-- Left Column: Identity -->
    <rect x="34" y="28" width="234" height="24" rx="6" fill="${t.emeraldSoft}" stroke="${t.emerald}" stroke-opacity="0.45" stroke-width="1"/>
    <circle cx="48" cy="40" r="3.5" fill="${t.emerald}" style="animation: pulseSoft 2.4s ease-in-out infinite"/>
    <text x="59" y="43.5" class="mono" font-size="10" font-weight="700" fill="${t.emerald}" letter-spacing="0.7">CCE · LNMIIT JAIPUR // YEAR 02</text>

    <text x="34" y="100" class="sans" font-size="34" font-weight="800" fill="${t.text}" letter-spacing="1.8">${PROFILE.name}</text>
    <text x="34" y="130" class="sans" font-size="16" font-weight="600" fill="${t.cyan}">${esc(PROFILE.role)}</text>

    <line x1="34" y1="150" x2="462" y2="150" stroke="${t.border}" stroke-width="1"/>

    <text x="34" y="174" class="sans" font-size="13" fill="${t.text}">${esc(PROFILE.academic)}</text>
    <text x="34" y="196" class="mono" font-size="11.5" fill="${t.secondary}">${esc(PROFILE.location)}  ·  github.com/nirmitmangal</text>

    <text x="34" y="232" class="mono" font-size="10" fill="${t.muted}" letter-spacing="0.9">BLUEPRINT REV 2.0  //  SYSTEMS · AI · PROTOCOLS · PRODUCT</text>

    <!-- Vertical Divider -->
    <line x1="494" y1="24" x2="494" y2="236" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>

    <!-- Right Column: Orbital System Topology -->
    <text x="514" y="34" class="mono" font-size="9.5" fill="${t.muted}" letter-spacing="0.8">SYS.TOPOLOGY // R:94</text>
    <text x="866" y="34" text-anchor="end" class="mono" font-size="9.5" fill="${t.muted}">[695, 130]</text>

    <line x1="${cx - 116}" y1="${cy}" x2="${cx + 116}" y2="${cy}" stroke="${t.border}" stroke-width="1" stroke-dasharray="2 4"/>
    <line x1="${cx}" y1="${cy - 112}" x2="${cx}" y2="${cy + 112}" stroke="${t.border}" stroke-width="1" stroke-dasharray="2 4"/>

    <circle cx="${cx}" cy="${cy}" r="94" fill="none" stroke="${t.border}" stroke-width="1.2"/>
    <circle cx="${cx}" cy="${cy}" r="66" fill="none" stroke="${t.border}" stroke-width="1" stroke-dasharray="4 5" style="transform-box:fill-box;transform-origin:center;animation: orbitSpin 48s linear infinite"/>
    <circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="${t.cyan}" stroke-opacity="0.35" stroke-width="1"/>

    <text x="${cx + 98}" y="${cy - 4}" class="mono" font-size="8.5" fill="${t.muted}">00°</text>
    <text x="${cx - 112}" y="${cy - 4}" class="mono" font-size="8.5" fill="${t.muted}">180°</text>

    ${nodeMarkup}

    <polygon points="${hexPts}" fill="${t.cardElevated}" stroke="${t.cyan}" stroke-width="1.75"/>
    <circle cx="${cx}" cy="${cy}" r="4" fill="${t.cyan}"/>
  `;

  return svgDocument(900, 260, t, '', body, 'hero');
}

function techGlyph(kind: string, x: number, y: number, color: string): string {
  switch (kind) {
    case 'chip':
      return `<rect x="${x + 2}" y="${y + 2}" width="10" height="10" rx="2" fill="none" stroke="${color}" stroke-width="1.3"/><rect x="${x + 5}" y="${y + 5}" width="4" height="4" fill="${color}"/>`;
    case 'protocol':
      return `<circle cx="${x + 4}" cy="${y + 7}" r="2.2" fill="none" stroke="${color}" stroke-width="1.3"/><circle cx="${x + 11}" cy="${y + 4}" r="1.8" fill="${color}"/><circle cx="${x + 11}" cy="${y + 10}" r="1.8" fill="${color}"/><path d="M ${x + 6} ${y + 6.5} L ${x + 9.2} ${y + 4.5} M ${x + 6} ${y + 7.5} L ${x + 9.2} ${y + 9.5}" stroke="${color}" stroke-width="1.2"/>`;
    case 'ui':
      return `<rect x="${x + 2}" y="${y + 2.5}" width="11" height="9" rx="1.5" fill="none" stroke="${color}" stroke-width="1.3"/><line x1="${x + 2}" y1="${y + 5.5}" x2="${x + 13}" y2="${y + 5.5}" stroke="${color}" stroke-width="1.2"/>`;
    default:
      return `<polygon points="${x + 7.5},${y + 1.5} ${x + 13},${y + 4.5} ${x + 13},${y + 9.5} ${x + 7.5},${y + 12.5} ${x + 2},${y + 9.5} ${x + 2},${y + 4.5}" fill="none" stroke="${color}" stroke-width="1.3"/>`;
  }
}

function renderStack(t: ThemeTokens): string {
  const columns = [
    {
      index: '01',
      title: 'CORE & SYSTEMS',
      accent: t.cyan,
      glyph: 'chip',
      items: [
        { name: 'C / C++', note: 'CCE Core' },
        { name: 'Python', note: 'Scripts · AI' },
        { name: 'TypeScript', note: 'Strict TS' },
        { name: 'JavaScript', note: 'ES Modules' },
      ],
    },
    {
      index: '02',
      title: 'AI & PROTOCOLS',
      accent: t.emerald,
      glyph: 'protocol',
      items: [
        { name: 'MCP SDK', note: 'Stdio / HTTP' },
        { name: 'Firebase AI Logic', note: 'Hybrid AI' },
        { name: 'Zod', note: 'Schema Guard' },
        { name: 'Agentic Flows', note: 'PayPal Intent' },
      ],
    },
    {
      index: '03',
      title: 'PRODUCT & VISUALS',
      accent: t.cyan,
      glyph: 'ui',
      items: [
        { name: 'React', note: 'UI Systems' },
        { name: 'Next.js 15', note: 'App Router' },
        { name: 'Tailwind CSS', note: 'Design Tokens' },
        { name: 'GSAP', note: 'Motion' },
      ],
    },
    {
      index: '04',
      title: 'RUNTIME & INFRA',
      accent: t.amber,
      glyph: 'infra',
      items: [
        { name: 'Node.js', note: 'Runtime' },
        { name: 'Express', note: 'REST APIs' },
        { name: 'Firebase', note: 'App Check' },
        { name: 'Git / Actions', note: 'CI / Automation' },
      ],
    },
  ];

  const colW = 190;
  const gap = 28;
  const startX = 28;
  const topY = 72;

  const connectors = [0, 1, 2]
    .map((i) => {
      const x1 = startX + i * (colW + gap) + colW;
      const x2 = x1 + gap;
      const y1 = 152 + i * 18;
      const y2 = 188 - i * 14;
      const mx = (x1 + x2) / 2;
      return `
        <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${t.border}" stroke-width="1.5"/>
        <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${t.cyan}" stroke-width="1.5" stroke-dasharray="5 9" style="animation: dashFlow 2.6s linear ${(i * 0.4).toFixed(1)}s infinite"/>
        <circle cx="${x1}" cy="${y1}" r="2.5" fill="${t.cyan}"/>
        <circle cx="${x2}" cy="${y2}" r="2.5" fill="${t.emerald}"/>
      `;
    })
    .join('');

  const colsSvg = columns
    .map((col, ci) => {
      const x = startX + ci * (colW + gap);
      const rows = col.items
        .map((item, ri) => {
          const ry = topY + 46 + ri * 46;
          return `
            <rect x="${x + 12}" y="${ry}" width="${colW - 24}" height="36" rx="7" fill="${t.cardElevated}" stroke="${t.border}" stroke-width="1"/>
            ${techGlyph(col.glyph, x + 21, ry + 11, col.accent)}
            <text x="${x + 41}" y="${ry + 16}" class="sans" font-size="11.5" font-weight="600" fill="${t.text}">${esc(item.name)}</text>
            <text x="${x + 41}" y="${ry + 29}" class="mono" font-size="9" fill="${t.secondary}">${esc(item.note)}</text>
          `;
        })
        .join('');

      return `
        <rect x="${x}" y="${topY}" width="${colW}" height="240" rx="10" fill="${t.card}" stroke="${t.border}" stroke-width="1.25"/>
        <text x="${x + 14}" y="${topY + 22}" class="mono" font-size="9.5" font-weight="700" fill="${col.accent}">${col.index}</text>
        <text x="${x + 34}" y="${topY + 22}" class="mono" font-size="9.5" font-weight="700" fill="${t.text}" letter-spacing="0.6">${esc(col.title)}</text>
        <line x1="${x + 12}" y1="${topY + 34}" x2="${x + colW - 12}" y2="${topY + 34}" stroke="${t.border}" stroke-width="1"/>
        ${rows}
      `;
    })
    .join('');

  const body = `
    ${cornerMarks(900, 340, t)}
    <rect x="28" y="24" width="8" height="8" rx="2" fill="${t.cyan}"/>
    <text x="44" y="32" class="mono" font-size="11" font-weight="700" fill="${t.text}" letter-spacing="1">01 // ENGINEERING STACK</text>
    <text x="872" y="32" text-anchor="end" class="mono" font-size="10" fill="${t.secondary}">FOUR-LAYER VERIFIED ARCHITECTURE</text>
    <line x1="28" y1="48" x2="872" y2="48" stroke="${t.border}" stroke-width="1"/>
    ${connectors}
    ${colsSvg}
  `;

  return svgDocument(900, 340, t, '', body, 'stack');
}

function renderTelemetry(t: ThemeTokens, github: GithubDataShape): string {
  // Left: Dynamic Multi-Branch Engineering Timeline from verified repositories
  const accentCycle = [t.emerald, t.cyan, t.emerald, t.amber];
  const repoEvents = (github.repositories || [])
    .filter((r) => !['nirmitmangal', 'first-repo'].includes(r.name.toLowerCase()))
    .slice(0, 4)
    .map((r, idx) => {
      const rawDesc = r.description || 'Public engineering repository';
      const desc =
        rawDesc.length <= 54
          ? rawDesc
          : `${rawDesc.slice(0, 53).replace(/\s+\S*$/, '').trimEnd()}…`;
      return {
        date: (r.pushedAt || r.createdAt || '').slice(0, 10) || '2026',
        title: r.name === 'paypal-intent' ? 'PayPal Intent' : r.name,
        desc,
        color: accentCycle[idx % accentCycle.length],
        branch: idx % 2 === 1 ? 20 : 0,
      };
    });

  const events = [
    ...repoEvents,
    {
      date: '2026-03-11',
      title: 'LNMIIT CCE',
      desc: 'B.Tech CCE foundation · DSA, systems & tooling',
      color: t.cyan,
      branch: 0,
    },
  ].slice(0, 5);

  const trunkX = 46;
  const startY = 72;
  const stepY = 41;

  const timelineRows = events
    .map((ev, i) => {
      const y = startY + i * stepY;
      const nx = trunkX + ev.branch;
      const branchPath =
        ev.branch > 0
          ? `<path d="M ${trunkX} ${y - 18} C ${trunkX} ${y - 4}, ${nx} ${y - 14}, ${nx} ${y}" fill="none" stroke="${ev.color}" stroke-width="1.5"/>`
          : '';
      return `
        ${branchPath}
        <circle cx="${nx}" cy="${y}" r="4.5" fill="${t.card}" stroke="${ev.color}" stroke-width="2"/>
        <text x="${nx + 14}" y="${y - 3}" class="mono" font-size="9.5" font-weight="700" fill="${ev.color}">${esc(ev.date)}</text>
        <text x="${nx + 90}" y="${y - 3}" class="sans" font-size="11.5" font-weight="700" fill="${t.text}">${esc(ev.title)}</text>
        <text x="${nx + 14}" y="${y + 12}" class="sans" font-size="10" fill="${t.secondary}">${esc(ev.desc)}</text>
      `;
    })
    .join('');

  // Right: Five-Axis Qualitative Engineering Radar
  const rcx = 685;
  const rcy = 160;
  const rMax = 74;
  const axes = [
    { label: 'SYSTEMS & ALGOS', weight: 0.78 },
    { label: 'FULL-STACK', weight: 0.88 },
    { label: 'AI & AGENTS', weight: 0.84 },
    { label: 'PROTOCOLS', weight: 0.90 },
    { label: 'PRODUCT & UI', weight: 0.82 },
  ];

  const rings = [0.33, 0.66, 1]
    .map((scale) => {
      const pts = axes
        .map((_, idx) => {
          const a = ((idx * 72 - 90) * Math.PI) / 180;
          return `${(rcx + rMax * scale * Math.cos(a)).toFixed(1)},${(rcy + rMax * scale * Math.sin(a)).toFixed(1)}`;
        })
        .join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${t.border}" stroke-width="1"/>`;
    })
    .join('');

  const axisLines = axes
    .map((ax, idx) => {
      const a = ((idx * 72 - 90) * Math.PI) / 180;
      const ex = rcx + rMax * Math.cos(a);
      const ey = rcy + rMax * Math.sin(a);
      const lx = rcx + (rMax + 14) * Math.cos(a);
      const ly = rcy + (rMax + 14) * Math.sin(a) + (idx === 0 ? -2 : idx === 2 || idx === 3 ? 6 : 3);
      const anchor = lx > rcx + 12 ? 'start' : lx < rcx - 12 ? 'end' : 'middle';
      return `
        <line x1="${rcx}" y1="${rcy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${t.border}" stroke-width="1"/>
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" class="mono" font-size="8.5" font-weight="700" fill="${t.secondary}">${esc(ax.label)}</text>
      `;
    })
    .join('');

  const dataPts = axes
    .map((ax, idx) => {
      const a = ((idx * 72 - 90) * Math.PI) / 180;
      return `${(rcx + rMax * ax.weight * Math.cos(a)).toFixed(1)},${(rcy + rMax * ax.weight * Math.sin(a)).toFixed(1)}`;
    })
    .join(' ');

  const dataDots = axes
    .map((ax, idx) => {
      const a = ((idx * 72 - 90) * Math.PI) / 180;
      const px = rcx + rMax * ax.weight * Math.cos(a);
      const py = rcy + rMax * ax.weight * Math.sin(a);
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.2" fill="${t.cyan}"/>`;
    })
    .join('');

  const body = `
    ${cornerMarks(900, 280, t)}
    <!-- Left Header -->
    <rect x="28" y="24" width="8" height="8" rx="2" fill="${t.cyan}"/>
    <text x="44" y="32" class="mono" font-size="10.5" font-weight="700" fill="${t.text}" letter-spacing="0.8">02 // ENGINEERING TIMELINE</text>
    <line x1="28" y1="46" x2="452" y2="46" stroke="${t.border}" stroke-width="1"/>

    <line x1="${trunkX}" y1="${startY}" x2="${trunkX}" y2="${startY + (events.length - 1) * stepY}" stroke="${t.border}" stroke-width="1.5"/>
    ${timelineRows}

    <!-- Vertical Divider -->
    <line x1="472" y1="22" x2="472" y2="258" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>

    <!-- Right Header -->
    <rect x="492" y="24" width="8" height="8" rx="2" fill="${t.emerald}"/>
    <text x="508" y="32" class="mono" font-size="10.5" font-weight="700" fill="${t.text}" letter-spacing="0.8">03 // ENGINEERING RADAR</text>
    <text x="872" y="32" text-anchor="end" class="mono" font-size="8.5" fill="${t.amber}">QUALITATIVE · PROJECT-DERIVED</text>
    <line x1="492" y1="46" x2="872" y2="46" stroke="${t.border}" stroke-width="1"/>

    ${rings}
    ${axisLines}
    <line x1="${rcx}" y1="${rcy}" x2="${rcx}" y2="${rcy - rMax}" stroke="${t.emerald}" stroke-opacity="0.5" stroke-width="1.2" style="transform-box:fill-box;transform-origin:bottom center;animation: radarSweep 9s linear infinite"/>
    <polygon points="${dataPts}" fill="${t.cyanSoft}" stroke="${t.cyan}" stroke-width="1.75"/>
    ${dataDots}
  `;

  return svgDocument(900, 280, t, '', body, 'telemetry');
}

function projectFrame(
  t: ThemeTokens,
  id: string,
  category: string,
  title: string,
  desc: string,
  tags: string[],
  schematic: string
): string {
  let tx = 22;
  const tagPills = tags
    .map((tag) => {
      const w = tag.length * 6.5 + 16;
      const svg = `
        <rect x="${tx}" y="192" width="${w}" height="20" rx="5" fill="${t.cardElevated}" stroke="${t.border}" stroke-width="1"/>
        <text x="${tx + w / 2}" y="205.5" text-anchor="middle" class="mono" font-size="9.5" fill="${t.secondary}">${esc(tag)}</text>
      `;
      tx += w + 8;
      return svg;
    })
    .join('');

  const body = `
    ${cornerMarks(442, 230, t)}
    <rect x="22" y="20" width="7" height="7" rx="1.5" fill="${t.cyan}"/>
    <text x="35" y="27" class="mono" font-size="9.5" font-weight="700" fill="${t.cyan}" letter-spacing="0.8">${esc(category)}</text>
    <text x="420" y="28" text-anchor="end" class="mono" font-size="13" fill="${t.secondary}">↗</text>

    <text x="22" y="54" class="sans" font-size="18" font-weight="800" fill="${t.text}">${esc(title)}</text>
    <text x="22" y="73" class="sans" font-size="11.5" fill="${t.secondary}">${esc(desc)}</text>

    <rect x="22" y="86" width="398" height="94" rx="8" fill="${t.cardElevated}" stroke="${t.border}" stroke-width="1"/>
    ${schematic}
    ${tagPills}
  `;

  return svgDocument(442, 230, t, '', body, id);
}

function renderTracewraith(t: ThemeTokens): string {
  const schematic = `
    <!-- Row 1: MCP CLIENT -> TRANSPORT -> EVENTS -> EVIDENCE -->
    <rect x="34" y="102" width="72" height="26" rx="4" fill="${t.card}" stroke="${t.border}"/>
    <text x="70" y="118.5" text-anchor="middle" class="mono" font-size="8.5" fill="${t.text}">MCP CLIENT</text>

    <line x1="106" y1="115" x2="124" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear infinite"/>
    <rect x="124" y="102" width="72" height="26" rx="4" fill="${t.card}" stroke="${t.border}"/>
    <text x="160" y="118.5" text-anchor="middle" class="mono" font-size="8.5" fill="${t.text}">TRANSPORT</text>

    <line x1="196" y1="115" x2="214" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.3s infinite"/>
    <rect x="214" y="102" width="84" height="26" rx="4" fill="${t.card}" stroke="${t.border}"/>
    <text x="256" y="118.5" text-anchor="middle" class="mono" font-size="8.5" fill="${t.text}">PROTO EVENTS</text>

    <line x1="298" y1="115" x2="316" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.6s infinite"/>
    <rect x="316" y="102" width="90" height="26" rx="4" fill="${t.cyanSoft}" stroke="${t.cyan}" stroke-opacity="0.6"/>
    <text x="361" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.cyan}">EVIDENCE</text>

    <!-- Failure branches -->
    <path d="M 361 128 L 361 140 L 210 140 L 210 147" fill="none" stroke="${t.amber}" stroke-width="1.2"/>
    <path d="M 361 128 L 361 147" fill="none" stroke="${t.emerald}" stroke-width="1.2"/>

    <rect x="130" y="147" width="136" height="22" rx="4" fill="${t.amberSoft}" stroke="${t.amber}" stroke-opacity="0.6"/>
    <text x="198" y="161" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.amber}">PRIMARY vs DOWNSTREAM</text>

    <rect x="282" y="147" width="124" height="22" rx="4" fill="${t.emeraldSoft}" stroke="${t.emerald}" stroke-opacity="0.6"/>
    <text x="344" y="161" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.emerald}">DETERMINISTIC REPLAY</text>
  `;
  return projectFrame(
    t,
    'tracewraith',
    'PROTOCOL FORENSICS',
    'TRACEWRAITH',
    'MCP Protocol Forensics Workbench · Root-cause & replay diagnostics',
    ['Next.js 15', 'MCP SDK', 'Strict TS'],
    schematic
  );
}

function renderFieldguard(t: ThemeTokens): string {
  const schematic = `
    <rect x="32" y="102" width="76" height="26" rx="4" fill="${t.card}" stroke="${t.border}"/>
    <text x="70" y="118.5" text-anchor="middle" class="mono" font-size="8.5" fill="${t.text}">RAW MEDIA</text>

    <line x1="108" y1="115" x2="124" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear infinite"/>
    <rect x="124" y="102" width="84" height="26" rx="4" fill="${t.amberSoft}" stroke="${t.amber}" stroke-opacity="0.6"/>
    <text x="166" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.amber}">EXIF SCRUB</text>

    <line x1="208" y1="115" x2="224" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.3s infinite"/>
    <rect x="224" y="102" width="82" height="26" rx="4" fill="${t.cyanSoft}" stroke="${t.cyan}" stroke-opacity="0.6"/>
    <text x="265" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.cyan}">SANITIZER</text>

    <line x1="306" y1="115" x2="322" y2="115" stroke="${t.emerald}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.6s infinite"/>
    <rect x="322" y="102" width="86" height="26" rx="4" fill="${t.emeraldSoft}" stroke="${t.emerald}" stroke-opacity="0.6"/>
    <text x="365" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.emerald}">PROTECTED</text>

    <text x="166" y="152" text-anchor="middle" class="mono" font-size="8" fill="${t.amber}">GPS &amp; DEVICE STRIPPED</text>
    <text x="342" y="152" text-anchor="middle" class="mono" font-size="8" fill="${t.emerald}">APP CHECK + RADAR</text>
    <line x1="48" y1="164" x2="394" y2="164" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>
    <text x="221" y="174" text-anchor="middle" class="mono" font-size="8" fill="${t.secondary}">ON-DEVICE + CLOUD HYBRID INFERENCE</text>
  `;
  return projectFrame(
    t,
    'fieldguard',
    'PRIVACY & HYBRID AI',
    'FIELDGUARD',
    'Privacy-first wildlife observation protection platform (Living Forest)',
    ['Firebase AI', 'App Check', 'exifr'],
    schematic
  );
}

function renderPaypalIntent(t: ThemeTokens): string {
  const schematic = `
    <rect x="32" y="102" width="76" height="26" rx="4" fill="${t.card}" stroke="${t.border}"/>
    <text x="70" y="118.5" text-anchor="middle" class="mono" font-size="8.5" fill="${t.text}">USER INTENT</text>

    <line x1="108" y1="115" x2="124" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear infinite"/>
    <rect x="124" y="102" width="80" height="26" rx="4" fill="${t.cyanSoft}" stroke="${t.cyan}" stroke-opacity="0.6"/>
    <text x="164" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.cyan}">PROPOSAL</text>

    <line x1="204" y1="115" x2="220" y2="115" stroke="${t.amber}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.3s infinite"/>
    <rect x="220" y="102" width="90" height="26" rx="4" fill="${t.amberSoft}" stroke="${t.amber}" stroke-width="1.3"/>
    <text x="265" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.amber}">APPROVAL GATE</text>

    <line x1="310" y1="115" x2="326" y2="115" stroke="${t.emerald}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.6s infinite"/>
    <rect x="326" y="102" width="82" height="26" rx="4" fill="${t.emeraldSoft}" stroke="${t.emerald}" stroke-opacity="0.6"/>
    <text x="367" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.emerald}">EXECUTION</text>

    <text x="265" y="153" text-anchor="middle" class="mono" font-size="8.5" fill="${t.amber}">EXPLICIT HUMAN CONFIRMATION REQUIRED</text>
    <text x="221" y="170" text-anchor="middle" class="mono" font-size="8" fill="${t.secondary}">PAYPAL SANDBOX · ZOD VALIDATED CONTRACTS</text>
  `;
  return projectFrame(
    t,
    'paypal-intent',
    'AGENTIC COMMERCE',
    'PayPal Intent',
    'Intention-driven commerce agent with explicit user-controlled approval',
    ['TypeScript', 'Express', 'PayPal SDK'],
    schematic
  );
}

function renderShipSignal(t: ThemeTokens): string {
  const schematic = `
    <rect x="32" y="102" width="76" height="26" rx="4" fill="${t.card}" stroke="${t.border}"/>
    <text x="70" y="118.5" text-anchor="middle" class="mono" font-size="8.5" fill="${t.text}">JIRA / FORGE</text>

    <line x1="108" y1="115" x2="124" y2="115" stroke="${t.cyan}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear infinite"/>
    <rect x="124" y="102" width="84" height="26" rx="4" fill="${t.cyanSoft}" stroke="${t.cyan}" stroke-opacity="0.6"/>
    <text x="166" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.cyan}">RISK RULES</text>

    <line x1="208" y1="115" x2="224" y2="115" stroke="${t.amber}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.3s infinite"/>
    <rect x="224" y="102" width="88" height="26" rx="4" fill="${t.amberSoft}" stroke="${t.amber}" stroke-opacity="0.6"/>
    <text x="268" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.amber}">BLAST GRAPH</text>

    <line x1="312" y1="115" x2="328" y2="115" stroke="${t.emerald}" stroke-width="1.3" stroke-dasharray="3 4" style="animation: dashFlow 2s linear 0.6s infinite"/>
    <rect x="328" y="102" width="80" height="26" rx="4" fill="${t.emeraldSoft}" stroke="${t.emerald}" stroke-opacity="0.6"/>
    <text x="368" y="118.5" text-anchor="middle" class="mono" font-size="8.5" font-weight="700" fill="${t.emerald}">RECOVERY</text>

    <text x="166" y="152" text-anchor="middle" class="mono" font-size="8" fill="${t.cyan}">DETECT + EVIDENCE CITATIONS</text>
    <text x="338" y="152" text-anchor="middle" class="mono" font-size="8" fill="${t.emerald}">ROVO MCP · READ-ONLY</text>
    <line x1="48" y1="164" x2="394" y2="164" stroke="${t.border}" stroke-width="1" stroke-dasharray="3 4"/>
    <text x="221" y="174" text-anchor="middle" class="mono" font-size="8" fill="${t.secondary}">SCENARIO SLIP SIMULATOR · ZERO JIRA WRITES</text>
  `;
  return projectFrame(
    t,
    'shipsignal',
    'ENGINEERING RISK COMMAND',
    'ShipSignal',
    'Evidence-backed Jira dependency map, blocker analysis & recovery',
    ['Atlassian Forge', 'React 19', 'XYFlow'],
    schematic
  );
}

function renderSocialPill(
  t: ThemeTokens,
  id: string,
  label: string,
  handle: string,
  iconPath: string
): string {
  const body = `
    <rect x="14" y="14" width="28" height="28" rx="6" fill="${t.cyanSoft}" stroke="${t.cyan}" stroke-opacity="0.45"/>
    <g transform="translate(20, 20) scale(0.67)">
      <path d="${iconPath}" fill="${t.cyan}"/>
    </g>
    <text x="52" y="26" class="sans" font-size="12.5" font-weight="700" fill="${t.text}">${esc(label)}</text>
    <text x="52" y="41" class="mono" font-size="9.5" fill="${t.secondary}">${esc(handle)}</text>
    <text x="274" y="32" text-anchor="end" class="mono" font-size="13" fill="${t.cyan}">↗</text>
  `;
  return svgDocument(290, 56, t, '', body, id);
}

function renderFooter(t: ThemeTokens): string {
  const wavePts: string[] = [];
  for (let x = 0; x <= 960; x += 10) {
    const y = 30 + Math.sin((x / 60) * Math.PI * 2) * 8;
    wavePts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
  }
  const waveD = wavePts.join(' ');

  const body = `
    <defs>
      <clipPath id="waveClip-${t.mode}">
        <rect x="28" y="14" width="844" height="32"/>
      </clipPath>
    </defs>
    <g clip-path="url(#waveClip-${t.mode})">
      <path d="${waveD}" fill="none" stroke="${t.cyan}" stroke-opacity="0.45" stroke-width="1.4" style="animation: waveShift 3.5s linear infinite"/>
    </g>
    <line x1="28" y1="48" x2="872" y2="48" stroke="${t.border}" stroke-width="1"/>
    <circle cx="34" cy="65" r="3.5" fill="${t.emerald}" style="animation: pulseSoft 2.4s ease-in-out infinite"/>
    <text x="45" y="68" class="mono" font-size="9.5" fill="${t.secondary}">SYS.STATUS: OPERATIONAL · 896PX BLUEPRINT</text>
    <text x="450" y="68" text-anchor="middle" class="mono" font-size="9.5" fill="${t.muted}">26.9124° N · 75.7873° E</text>
    <text x="872" y="68" text-anchor="end" class="mono" font-size="9.5" font-weight="700" fill="${t.text}">NIRMIT MANGAL · SOFTWARE, AI &amp; SYSTEMS BUILDER</text>
  `;
  return svgDocument(900, 84, t, '', body, 'footer');
}

export function renderContributions(
  t: ThemeTokens,
  weeks: ContributionWeek[],
  reportedTotal?: number | null
): string {
  const summary = computeContributionSummary(weeks, reportedTotal);
  const intensityFills =
    t.mode === 'dark'
      ? [t.cardElevated, '#164E63', '#0284C7', '#38BDF8', '#34D399']
      : [t.cardElevated, '#BAE6FD', '#38BDF8', '#0284C7', '#059669'];

  if (!summary.available) {
    const body = `
      ${cornerMarks(900, 280, t)}
      <rect x="28" y="24" width="8" height="8" rx="2" fill="${t.amber}"/>
      <text x="44" y="32" class="mono" font-size="11" font-weight="700" fill="${t.text}" letter-spacing="1">04 // CONTRIBUTION ACTIVITY</text>
      <text x="872" y="32" text-anchor="end" class="mono" font-size="10" fill="${t.amber}">DATA UNAVAILABLE</text>
      <line x1="28" y1="48" x2="872" y2="48" stroke="${t.border}" stroke-width="1"/>
      <rect x="28" y="72" width="844" height="176" rx="8" fill="${t.cardElevated}" stroke="${t.border}" stroke-dasharray="4 4"/>
      <text x="450" y="154" text-anchor="middle" class="mono" font-size="12" font-weight="700" fill="${t.text}">CONTRIBUTION DATA UNAVAILABLE</text>
      <text x="450" y="176" text-anchor="middle" class="sans" font-size="11.5" fill="${t.secondary}">Run npm run fetch with network or authenticated GitHub session to populate 12-month activity.</text>
    `;
    return svgDocument(900, 280, t, '', body, 'contributions');
  }

  const slicedWeeks = weeks.slice(-53);
  const sq = 12;
  const step = 15;
  const gridX = 64;
  const gridY = 120;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let lastMonth = -1;
  const monthLabels: string[] = [];
  const cells: string[] = [];

  slicedWeeks.forEach((week, wIdx) => {
    const days = week.contributionDays || [];
    if (days.length > 0) {
      const m = Number(days[0].date.slice(5, 7)) - 1;
      if (m !== lastMonth) {
        lastMonth = m;
        monthLabels.push(
          `<text x="${gridX + wIdx * step}" y="${gridY - 10}" class="mono" font-size="9.5" fill="${t.secondary}">${monthNames[m]}</text>`
        );
      }
    }

    for (const day of days) {
      const dow = day.weekday ?? new Date(`${day.date}T00:00:00Z`).getUTCDay();
      const level = getContributionLevel(day);
      const fill = intensityFills[level];
      const stroke = level === 0 ? ` stroke="${t.border}" stroke-width="0.75"` : '';
      cells.push(
        `<rect x="${gridX + wIdx * step}" y="${gridY + dow * step}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}"${stroke}/>`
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
        `<text x="${gridX - 10}" y="${gridY + d.row * step + 9.5}" text-anchor="end" class="mono" font-size="9" fill="${t.secondary}">${d.label}</text>`
    )
    .join('');

  const longestDates =
    summary.longestStreakStart && summary.longestStreakEnd
      ? `${summary.longestStreakStart.slice(5)} – ${summary.longestStreakEnd.slice(5)}`
      : '—';
  const activeMonthText = summary.mostActiveMonth
    ? `${summary.mostActiveMonth.label} (${summary.mostActiveMonth.count})`
    : '—';

  const statBoxes = [
    { label: 'TOTAL (12M)', value: String(summary.totalContributions), accent: t.cyan },
    { label: 'CURRENT STREAK', value: `${summary.currentStreak}d`, accent: t.text },
    { label: 'LONGEST STREAK', value: `${summary.longestStreak}d (${longestDates})`, accent: t.emerald },
    { label: 'MOST ACTIVE', value: activeMonthText, accent: t.amber },
  ]
    .map((s, idx) => {
      const bx = 28 + idx * 214;
      return `
        <rect x="${bx}" y="58" width="202" height="36" rx="6" fill="${t.cardElevated}" stroke="${t.border}" stroke-width="1"/>
        <text x="${bx + 12}" y="72" class="mono" font-size="8.5" fill="${t.secondary}" letter-spacing="0.5">${esc(s.label)}</text>
        <text x="${bx + 12}" y="87" class="mono" font-size="11.5" font-weight="700" fill="${s.accent}">${esc(s.value)}</text>
      `;
    })
    .join('');

  const legendSquares = intensityFills
    .map((fill, i) => {
      const lx = 758 + i * 16;
      const stroke = i === 0 ? ` stroke="${t.border}" stroke-width="0.75"` : '';
      return `<rect x="${lx}" y="242" width="11" height="11" rx="2" fill="${fill}"${stroke}/>`;
    })
    .join('');

  const body = `
    ${cornerMarks(900, 280, t)}
    <rect x="28" y="24" width="8" height="8" rx="2" fill="${t.emerald}"/>
    <text x="44" y="32" class="mono" font-size="11" font-weight="700" fill="${t.text}" letter-spacing="1">04 // CONTRIBUTION ACTIVITY</text>
    <text x="872" y="32" text-anchor="end" class="mono" font-size="9.5" fill="${t.secondary}">${esc(summary.periodStart || '')} → ${esc(summary.periodEnd || '')} · 12-MONTH WINDOW</text>
    <line x1="28" y1="46" x2="872" y2="46" stroke="${t.border}" stroke-width="1"/>
    ${statBoxes}
    ${monthLabels.join('')}
    ${weekdays}
    ${cells.join('')}
    <text x="28" y="251" class="mono" font-size="9" fill="${t.muted}">GITHUB PUBLIC CONTRIBUTIONS · CALENDAR WEEK BOUNDARIES (SUN–SAT)</text>
    <text x="748" y="251" text-anchor="end" class="mono" font-size="9" fill="${t.secondary}">Less</text>
    ${legendSquares}
    <text x="844" y="251" class="mono" font-size="9" fill="${t.secondary}">More</text>
  `;

  return svgDocument(900, 280, t, '', body, 'contributions');
}

interface GithubDataShape {
  user?: {
    publicRepos?: number;
    followers?: number;
    following?: number;
  };
  stats?: {
    stars?: number;
  };
  languages?: Array<{ name: string; percent: number; color: string }>;
  repositories?: Array<{
    name: string;
    description?: string | null;
    pushedAt?: string | null;
    createdAt?: string | null;
  }>;
  calendar?: {
    totalContributions?: number;
    weeks?: ContributionWeek[];
  };
  recentActivity?: Array<{
    kind: string;
    repo: string;
    sha?: string;
    title: string;
    date: string;
    url: string;
  }>;
}

export function renderMetrics(t: ThemeTokens, github: GithubDataShape): string {
  const user = github.user || {};
  const stats = github.stats || {};
  const langs = github.languages || [];

  const cards = [
    { label: 'PUBLIC REPOSITORIES', value: user.publicRepos ?? '—', accent: t.cyan },
    { label: 'FOLLOWERS', value: user.followers ?? '—', accent: t.text },
    { label: 'FOLLOWING', value: user.following ?? '—', accent: t.text },
    { label: 'PUBLIC STARS', value: stats.stars ?? '—', accent: t.emerald },
  ]
    .map((m, idx) => {
      const mx = 28 + idx * 214;
      return `
        <rect x="${mx}" y="58" width="202" height="52" rx="8" fill="${t.cardElevated}" stroke="${t.border}" stroke-width="1"/>
        <text x="${mx + 14}" y="76" class="mono" font-size="9" fill="${t.secondary}" letter-spacing="0.6">${m.label}</text>
        <text x="${mx + 14}" y="99" class="mono" font-size="18" font-weight="700" fill="${m.accent}">${m.value}</text>
      `;
    })
    .join('');

  const barW = 844;
  let curX = 28;
  const barSegments = langs
    .map((l) => {
      const w = Math.max(4, Math.round((l.percent / 100) * barW));
      const seg = `<rect x="${curX}" y="128" width="${Math.min(w, 28 + barW - curX)}" height="10" fill="${l.color}"/>`;
      curX += w;
      return seg;
    })
    .join('');

  let legX = 28;
  const legend = langs
    .map((l) => {
      const item = `
        <circle cx="${legX + 5}" cy="159" r="4.5" fill="${l.color}"/>
        <text x="${legX + 15}" y="163" class="sans" font-size="11.5" font-weight="600" fill="${t.text}">${esc(l.name)}</text>
        <text x="${legX + 15 + l.name.length * 7 + 8}" y="163" class="mono" font-size="11" fill="${t.secondary}">${l.percent}%</text>
      `;
      legX += l.name.length * 7 + 72;
      return item;
    })
    .join('');

  const body = `
    ${cornerMarks(900, 190, t)}
    <defs>
      <clipPath id="langBarClip-${t.mode}">
        <rect x="28" y="128" width="844" height="10" rx="5"/>
      </clipPath>
    </defs>
    <rect x="28" y="24" width="8" height="8" rx="2" fill="${t.cyan}"/>
    <text x="44" y="32" class="mono" font-size="11" font-weight="700" fill="${t.text}" letter-spacing="1">05 // PROFILE METRICS</text>
    <text x="872" y="32" text-anchor="end" class="mono" font-size="9.5" fill="${t.secondary}">PUBLIC REPOSITORIES · FORKS EXCLUDED</text>
    <line x1="28" y1="46" x2="872" y2="46" stroke="${t.border}" stroke-width="1"/>
    ${cards}
    <g clip-path="url(#langBarClip-${t.mode})">
      <rect x="28" y="128" width="844" height="10" fill="${t.cardElevated}"/>
      ${barSegments}
    </g>
    ${legend}
  `;

  return svgDocument(900, 190, t, '', body, 'metrics');
}

export function renderActivity(
  t: ThemeTokens,
  events: NonNullable<GithubDataShape['recentActivity']>
): string {
  const items = events.slice(0, 4);
  const rows = items
    .map((ev, idx) => {
      const y = 76 + idx * 32;
      const msg = ev.title.length > 68 ? `${ev.title.slice(0, 67).trimEnd()}…` : ev.title;
      return `
        <circle cx="38" cy="${y - 4}" r="3.5" fill="${idx === 0 ? t.emerald : t.cyan}"/>
        <text x="52" y="${y}" class="mono" font-size="10" fill="${t.cyan}">${esc(ev.sha || ev.kind)}</text>
        <rect x="110" y="${y - 12}" width="${ev.repo.length * 6.5 + 16}" height="17" rx="4" fill="${t.cardElevated}" stroke="${t.border}"/>
        <text x="${110 + (ev.repo.length * 6.5 + 16) / 2}" y="${y}" text-anchor="middle" class="mono" font-size="9" font-weight="700" fill="${t.text}">${esc(ev.repo)}</text>
        <text x="${134 + ev.repo.length * 6.5}" y="${y}" class="sans" font-size="11.5" fill="${t.secondary}">${esc(msg)}</text>
        <text x="872" y="${y}" text-anchor="end" class="mono" font-size="9.5" fill="${t.muted}">${esc(ev.date)}</text>
      `;
    })
    .join('');

  const body = `
    ${cornerMarks(900, 210, t)}
    <rect x="28" y="24" width="8" height="8" rx="2" fill="${t.emerald}"/>
    <text x="44" y="32" class="mono" font-size="11" font-weight="700" fill="${t.text}" letter-spacing="1">06 // RECENT ACTIVITY</text>
    <text x="872" y="32" text-anchor="end" class="mono" font-size="9.5" fill="${t.secondary}">PUBLIC REPOSITORY COMMITS</text>
    <line x1="28" y1="46" x2="872" y2="46" stroke="${t.border}" stroke-width="1"/>
    ${rows}
  `;

  return svgDocument(900, 210, t, '', body, 'activity');
}

function generateReadme(hasActivity: boolean): string {
  const activityBlock = hasActivity
    ? `
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/activity-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/activity-light.svg" />
    <img src="assets/activity-light.svg" alt="Recent Engineering Activity" width="100%" />
  </picture>
</p>
`
    : '';

  return `<div align="center">

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/hero-light.svg" />
    <img src="assets/hero-light.svg" alt="Nirmit Mangal — Software, AI & Systems Builder" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/stack-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/stack-light.svg" />
    <img src="assets/stack-light.svg" alt="Four-Layer Engineering Stack" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/telemetry-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/telemetry-light.svg" />
    <img src="assets/telemetry-light.svg" alt="Engineering Telemetry — Timeline and Qualitative Radar" width="100%" />
  </picture>
</p>

### Featured Builds

<p align="center">
  <a href="https://github.com/nirmitmangal/TRACEWRAITH">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/tracewraith-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/tracewraith-light.svg" />
      <img src="assets/tracewraith-light.svg" alt="TRACEWRAITH — MCP Protocol Forensics Workbench" width="49%" />
    </picture>
  </a>
  <a href="https://github.com/nirmitmangal/FIELDGUARD">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/fieldguard-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/fieldguard-light.svg" />
      <img src="assets/fieldguard-light.svg" alt="FIELDGUARD — Privacy-First Wildlife Observation Platform" width="49%" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/nirmitmangal/paypal-intent">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/paypal-intent-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/paypal-intent-light.svg" />
      <img src="assets/paypal-intent-light.svg" alt="PayPal Intent — Intention-Driven Commerce Agent" width="49%" />
    </picture>
  </a>
  <a href="https://github.com/nirmitmangal/ShipSignal">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/shipsignal-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/shipsignal-light.svg" />
      <img src="assets/shipsignal-light.svg" alt="ShipSignal — Engineering Risk Command Center for Jira" width="49%" />
    </picture>
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/contributions-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/contributions-light.svg" />
    <img src="assets/contributions-light.svg" alt="GitHub Contribution Activity" width="100%" />
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/metrics-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/metrics-light.svg" />
    <img src="assets/metrics-light.svg" alt="GitHub Profile Metrics and Language Distribution" width="100%" />
  </picture>
</p>
${activityBlock}
<p align="center">
  <a href="${PROFILE.githubUrl}">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/social-github-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/social-github-light.svg" />
      <img src="assets/social-github-light.svg" alt="GitHub" width="32%" />
    </picture>
  </a>
  <a href="${PROFILE.linkedinUrl}">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/social-linkedin-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/social-linkedin-light.svg" />
      <img src="assets/social-linkedin-light.svg" alt="LinkedIn" width="32%" />
    </picture>
  </a>
  <a href="mailto:${PROFILE.email}">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/social-email-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="assets/social-email-light.svg" />
      <img src="assets/social-email-light.svg" alt="Email" width="32%" />
    </picture>
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/footer-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/footer-light.svg" />
    <img src="assets/footer-light.svg" alt="Blueprint Footer" width="100%" />
  </picture>
</p>

</div>
`;
}

const GITHUB_PATH =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';
const LINKEDIN_PATH =
  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';
const EMAIL_PATH =
  'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z';

async function main() {
  await fs.mkdir(ASSETS_DIR, { recursive: true });
  let github: GithubDataShape = {};
  try {
    github = JSON.parse(
      await fs.readFile(path.join(ROOT_DIR, 'profile', 'data', 'github.json'), 'utf8')
    );
  } catch {
    github = {};
  }

  const weeks = github.calendar?.weeks || [];
  const activity = github.recentActivity || [];

  for (const mode of ['dark', 'light'] as const) {
    const t = THEMES[mode];
    const files: Array<[string, string]> = [
      [`hero-${mode}.svg`, renderHero(t)],
      [`stack-${mode}.svg`, renderStack(t)],
      [`telemetry-${mode}.svg`, renderTelemetry(t, github)],
      [`tracewraith-${mode}.svg`, renderTracewraith(t)],
      [`fieldguard-${mode}.svg`, renderFieldguard(t)],
      [`paypal-intent-${mode}.svg`, renderPaypalIntent(t)],
      [`shipsignal-${mode}.svg`, renderShipSignal(t)],
      [`contributions-${mode}.svg`, renderContributions(t, weeks, github.calendar?.totalContributions)],
      [`metrics-${mode}.svg`, renderMetrics(t, github)],
      [`social-github-${mode}.svg`, renderSocialPill(t, 'social-gh', 'GitHub', '@nirmitmangal', GITHUB_PATH)],
      [`social-linkedin-${mode}.svg`, renderSocialPill(t, 'social-li', 'LinkedIn', 'in/nirmit-mangal-tech', LINKEDIN_PATH)],
      [`social-email-${mode}.svg`, renderSocialPill(t, 'social-em', 'Email', PROFILE.email, EMAIL_PATH)],
      [`footer-${mode}.svg`, renderFooter(t)],
    ];

    if (activity.length > 0) {
      files.push([`activity-${mode}.svg`, renderActivity(t, activity)]);
    }

    await Promise.all(
      files.map(([name, content]) => fs.writeFile(path.join(ASSETS_DIR, name), content, 'utf8'))
    );
  }

  await fs.writeFile(path.join(ROOT_DIR, 'README.md'), generateReadme(activity.length > 0), 'utf8');
  console.log(`Generated ${activity.length > 0 ? 26 : 24} architectural SVG assets in assets/ and updated README.md`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
