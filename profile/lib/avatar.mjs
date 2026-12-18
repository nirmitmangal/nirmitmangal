import fs from 'node:fs/promises';
import sharp from 'sharp';

/**
 * Load profile/avatar.jpg (if present) and quantize into a 40x40 grid of shade indices (0..6).
 * Falls back to a clean initials-based 40x40 pixel-art monogram when no photo is present.
 */
export async function buildAvatarGrid(avatarPath, initials = 'NM') {
  const size = 40;
  let hasPhoto = false;
  let rawPixels;

  try {
    await fs.access(avatarPath);
    hasPhoto = true;
    const { data } = await sharp(avatarPath)
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    rawPixels = data;

    // Sample top-left corner to detect flat uniform studio background if present
    const bgR = rawPixels[0];
    const bgG = rawPixels[1];
    const bgB = rawPixels[2];
    const bgIsNeutral = Math.max(Math.abs(bgR - bgG), Math.abs(bgG - bgB)) < 16;

    const grid = [];
    for (let y = 0; y < size; y += 1) {
      const row = [];
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 3;
        const r = rawPixels[idx];
        const g = rawPixels[idx + 1];
        const b = rawPixels[idx + 2];

        const distBg = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        if (bgIsNeutral && distBg < 30) {
          row.push(0);
          continue;
        }

        // Preserve red accents (e.g., headphone ring)
        if (r - g > 35 && r - b > 35 && r > 90) {
          row.push(5);
          continue;
        }

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Map non-background luminance into shades 1..6
        const shadeIdx = Math.min(6, Math.max(1, 1 + Math.floor((lum / 256) * 6)));
        row.push(shadeIdx);
      }
      grid.push(row);
    }

    return { grid, size, hasPhoto };
  } catch {
    const cleanInitials = String(initials || 'NM').slice(0, 2).toUpperCase();
    const fallbackSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
        <rect width="400" height="400" fill="#181818"/>
        <circle cx="200" cy="200" r="168" fill="#323232" stroke="#909090" stroke-width="10"/>
        <circle cx="200" cy="200" r="142" fill="#222222" stroke="#606060" stroke-width="4"/>
        <text x="200" y="232" text-anchor="middle" font-family="monospace" font-weight="700" font-size="145" fill="#F5F5F5" letter-spacing="8">${cleanInitials}</text>
      </svg>
    `;
    const { data } = await sharp(Buffer.from(fallbackSvg))
      .resize(size, size)
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const grid = [];
    for (let y = 0; y < size; y += 1) {
      const row = [];
      for (let x = 0; x < size; x += 1) {
        const lum = data[y * size + x];
        row.push(Math.min(6, Math.max(0, Math.floor((lum / 256) * 7))));
      }
      grid.push(row);
    }
    return { grid, size, hasPhoto };
  }
}
