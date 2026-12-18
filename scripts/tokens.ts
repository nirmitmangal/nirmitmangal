export interface ThemeTokens {
  mode: 'dark' | 'light';
  canvas: string;
  card: string;
  cardElevated: string;
  border: string;
  gridLine: string;
  text: string;
  secondary: string;
  muted: string;
  cyan: string;
  cyanSoft: string;
  emerald: string;
  emeraldSoft: string;
  amber: string;
  amberSoft: string;
}

export const THEMES: Record<'dark' | 'light', ThemeTokens> = {
  dark: {
    mode: 'dark',
    canvas: '#0D1117',
    card: '#11161F',
    cardElevated: '#161D29',
    border: '#263244',
    gridLine: 'rgba(56, 189, 248, 0.055)',
    text: '#F0F6FC',
    secondary: '#8B949E',
    muted: '#485569',
    cyan: '#38BDF8',
    cyanSoft: 'rgba(56, 189, 248, 0.14)',
    emerald: '#34D399',
    emeraldSoft: 'rgba(52, 211, 153, 0.14)',
    amber: '#F59E0B',
    amberSoft: 'rgba(245, 158, 11, 0.14)',
  },
  light: {
    mode: 'light',
    canvas: '#FFFFFF',
    card: '#F6F8FA',
    cardElevated: '#FFFFFF',
    border: '#D0D7DE',
    gridLine: 'rgba(2, 132, 199, 0.055)',
    text: '#1F2328',
    secondary: '#656D76',
    muted: '#8C959F',
    cyan: '#0284C7',
    cyanSoft: 'rgba(2, 132, 199, 0.10)',
    emerald: '#059669',
    emeraldSoft: 'rgba(5, 150, 105, 0.10)',
    amber: '#D97706',
    amberSoft: 'rgba(217, 119, 6, 0.10)',
  },
};

export function esc(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function svgDocument(
  width: number,
  height: number,
  t: ThemeTokens,
  extraCss: string,
  body: string,
  idPrefix: string
): string {
  const gridId = `grid-${idPrefix}-${t.mode}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <defs>
    <pattern id="${gridId}" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${t.gridLine}" stroke-width="1"/>
    </pattern>
  </defs>
  <style>
    .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Helvetica, Arial, sans-serif; }
    .mono { font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace; }
    @keyframes pulseSoft {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 1; }
    }
    @keyframes dashFlow {
      from { stroke-dashoffset: 36; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes orbitSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes orbitCounter {
      from { transform: rotate(0deg); }
      to { transform: rotate(-360deg); }
    }
    @keyframes radarSweep {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes waveShift {
      0% { transform: translateX(0px); }
      100% { transform: translateX(-60px); }
    }
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
    ${extraCss}
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" fill="${t.card}" stroke="${t.border}" stroke-width="1.5"/>
  <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="11.5" fill="url(#${gridId})"/>
  ${body}
</svg>
`;
}

export function cornerMarks(width: number, height: number, t: ThemeTokens): string {
  const m = 12;
  const l = 8;
  return `
    <path d="M ${m} ${m + l} L ${m} ${m} L ${m + l} ${m}" fill="none" stroke="${t.muted}" stroke-width="1" opacity="0.6"/>
    <path d="M ${width - m - l} ${m} L ${width - m} ${m} L ${width - m} ${m + l}" fill="none" stroke="${t.muted}" stroke-width="1" opacity="0.6"/>
    <path d="M ${m} ${height - m - l} L ${m} ${height - m} L ${m + l} ${height - m}" fill="none" stroke="${t.muted}" stroke-width="1" opacity="0.6"/>
    <path d="M ${width - m - l} ${height - m} L ${width - m} ${height - m} L ${width - m} ${height - m - l}" fill="none" stroke="${t.muted}" stroke-width="1" opacity="0.6"/>
  `;
}
