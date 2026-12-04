// Dessine le logo « L » de LifeOS XP en grand (icône 1024 px + écrans de démarrage 2732 px) dans assets/.
// Ensuite : npx capacitor-assets generate --ios  (crée toutes les tailles dans ios/).
// Utilisation : npm run ios:assets
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets');
fs.mkdirSync(out, { recursive: true });

const BG = '#0d0e10', FG = '#f2f2f3';
// Même dessin que app/icon-512.png, en 1024 × 1024.
const L = (s, x0, y0) => `<rect x="${x0 + 348 * s}" y="${y0 + 256 * s}" width="${124 * s}" height="${512 * s}" fill="${FG}"/>`
  + `<rect x="${x0 + 472 * s}" y="${y0 + 644 * s}" width="${216 * s}" height="${124 * s}" fill="${FG}"/>`;

const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${BG}"/>${L(1, 0, 0)}</svg>`;
// Écran de démarrage : logo plus petit au centre (0,35 × l'icône).
const S = 2732, s = 0.35, off = (S - 1024 * s) / 2;
const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="${BG}"/>${L(s, off, off)}</svg>`;

await sharp(Buffer.from(icon)).flatten({ background: BG }).png().toFile(path.join(out, 'icon-only.png'));
await sharp(Buffer.from(splash)).png().toFile(path.join(out, 'splash.png'));
await sharp(Buffer.from(splash)).png().toFile(path.join(out, 'splash-dark.png'));
console.log('✓ assets/icon-only.png, splash.png, splash-dark.png');
