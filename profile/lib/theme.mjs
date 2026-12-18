export const THEMES = {
  dark: {
    name: 'dark',
    bg: '#0D1015',
    card: '#140A0B',
    tile: '#1C0E10',
    border: '#2E1A1C',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    empty: '#24100F',
    low: '#5A0D12',
    medium: '#9A1218',
    high: '#E1141A',
    max: '#FF5A5E',
    shades7: ['#24100F', '#3F0E11', '#5A0D12', '#7B1015', '#9A1218', '#E1141A', '#FF5A5E'],
    shades5: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
  },
  light: {
    name: 'light',
    bg: '#FFFFFF',
    card: '#FBF3EC',
    tile: '#F5EAE4',
    border: '#EAD3CC',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    empty: '#F1E2DD',
    low: '#F7C6BF',
    medium: '#F08A80',
    high: '#E1141A',
    max: '#9A0B10',
    shades7: ['#F1E2DD', '#F6D4CE', '#F7C6BF', '#F3A8A0', '#F08A80', '#E1141A', '#9A0B10'],
    shades5: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
  },
};

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function truncateText(str, maxLen) {
  const s = String(str ?? '').trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, Math.max(0, maxLen - 1)).trimEnd() + '…';
}

export function wrapText(str, maxCharsPerLine, maxLines = 2) {
  const words = String(str ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (lines.length === maxLines - 1) {
      current = [current, ...words.slice(i)].filter(Boolean).join(' ');
      lines.push(truncateText(current, maxCharsPerLine));
      current = '';
      break;
    }
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(truncateText(current, maxCharsPerLine));
  }
  return lines;
}
