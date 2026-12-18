import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const ASCII_SUBSET =
  Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') +
  '→·—–…■✓';

let cachedFontCss = null;

export async function getEmbeddedFontCss() {
  if (cachedFontCss) return cachedFontCss;

  const fontDir = path.join(ROOT_DIR, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');
  const regularBuf = await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-400-normal.woff2'));
  const boldBuf = await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-700-normal.woff2'));

  const [subRegular, subBold] = await Promise.all([
    subsetFont(regularBuf, ASCII_SUBSET, { targetFormat: 'woff2' }),
    subsetFont(boldBuf, ASCII_SUBSET, { targetFormat: 'woff2' }),
  ]);

  cachedFontCss = `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${subRegular.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');
    }
  `;

  return cachedFontCss;
}
