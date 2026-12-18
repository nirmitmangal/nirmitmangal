import * as simpleIcons from 'simple-icons';

const LINKEDIN_PATH =
  'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z';

const slugIndex = new Map();
for (const value of Object.values(simpleIcons)) {
  if (value && typeof value === 'object' && value.slug && value.path) {
    slugIndex.set(value.slug, value);
  }
}

export function getIconBySlug(slug, theme) {
  if (slug === 'linkedin') {
    return {
      title: 'LinkedIn',
      path: LINKEDIN_PATH,
      hex: '0A66C2',
      fill: theme.name === 'dark' ? '#60A5FA' : '#0A66C2',
    };
  }

  const icon = slugIndex.get(slug);
  if (!icon) {
    throw new Error(`Unknown simple-icons slug: ${slug}`);
  }

  // Ensure dark-colored brand icons remain crisp in dark mode
  const darkHexes = new Set(['000000', '181717', '111827', '1B1F23']);
  let fill = `#${icon.hex}`;
  if (theme.name === 'dark' && darkHexes.has(icon.hex.toUpperCase())) {
    fill = theme.text;
  }

  return {
    title: icon.title,
    path: icon.path,
    hex: icon.hex,
    fill,
  };
}
