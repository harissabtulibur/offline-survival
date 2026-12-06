import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const catFile =
  fs.readFileSync(path.join(rootDir, 'src', 'data', 'categoriesFloraFauna.ts'), 'utf8') +
  '\n' +
  fs.readFileSync(path.join(rootDir, 'src', 'data', 'categoriesFloraFauna2.ts'), 'utf8') +
  '\n' +
  fs.readFileSync(path.join(rootDir, 'src', 'data', 'categoriesWikiFloraFauna.ts'), 'utf8');
const outDir = path.join(rootDir, 'src', 'assets', 'images');

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const entryRegex = /\{\s*id:\s*(\d+),\s*name:\s*'([^']+)',\s*slug:\s*'([^']+)',\s*group:\s*'([^']+)'/g;
let match;
let count = 0;

while ((match = entryRegex.exec(catFile)) !== null) {
  const id = Number(match[1]);
  const name = match[2];
  const slug = match[3];
  const group = match[4];
  const isFlora = group === 'Flora';

  const bgTint = isFlora ? '#dcfce7' : '#fef3c7';
  const accent = isFlora ? '#14532d' : '#92400e';
  const label = isFlora ? 'BOTANI &amp; FLORA' : 'ZOOLOGI &amp; FAUNA';
  const safeName = escapeXml(name);

  const illustration = isFlora
    ? `<path d="M240 305 C240 230 240 165 240 135" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
       <path d="M240 245 C185 235 160 190 190 155 C225 165 240 205 240 245 Z" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="2.5"/>
       <path d="M240 215 C295 205 320 160 290 125 C255 135 240 175 240 215 Z" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="2.5"/>
       <ellipse cx="240" cy="312" rx="68" ry="12" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="1.8"/>`
    : `<ellipse cx="240" cy="220" rx="76" ry="52" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="2.5"/>
       <circle cx="295" cy="202" r="26" fill="#ffffff" stroke="${accent}" stroke-width="2.5"/>
       <circle cx="304" cy="197" r="4" fill="${accent}"/>
       <path d="M164 220 L124 195 L134 220 L124 245 Z" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="2"/>
       <circle cx="240" cy="220" r="95" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="1.5" stroke-dasharray="5 4"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" role="img" aria-label="${safeName}">
  <rect width="800" height="450" fill="${bgTint}"/>
  <rect x="18" y="18" width="764" height="414" rx="14" fill="#fbf9f5" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <g stroke="${accent}" stroke-opacity="0.07" stroke-width="1">
    <line x1="18" y1="90" x2="782" y2="90"/>
    <line x1="18" y1="360" x2="782" y2="360"/>
    <line x1="110" y1="90" x2="110" y2="360"/>
    <line x1="690" y1="90" x2="690" y2="360"/>
  </g>
  <text x="42" y="54" font-size="12" font-family="monospace" font-weight="bold" fill="${accent}">PELAT TEKNIS ARSIP #${id} · ${label} · OFFLINE SURVIVAL INTERNET</text>
  <text x="42" y="76" font-size="18" font-family="Georgia, serif" font-weight="bold" fill="#1c1917">${safeName}</text>
  ${illustration}
  <rect x="395" y="135" width="275" height="45" rx="6" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="2"/>
  <rect x="395" y="195" width="275" height="45" rx="6" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="2"/>
  <rect x="395" y="255" width="275" height="45" rx="6" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="2"/>
  <text x="532" y="162" text-anchor="middle" font-size="11" font-family="monospace" fill="${accent}">01. CIRI MORFOLOGI &amp; HABITAT</text>
  <text x="532" y="222" text-anchor="middle" font-size="11" font-family="monospace" fill="${accent}">02. PEMANFAATAN &amp; EKOLOGI</text>
  <text x="532" y="282" text-anchor="middle" font-size="11" font-family="monospace" fill="${accent}">03. KEAMANAN &amp; KONSERVASI</text>
  <text x="42" y="395" font-size="11" font-family="monospace" fill="#57534e">LISENSI: CC0 1.0 PUBLIC DOMAIN · SKEMA LOKAL STANDAR ENSIKLOPEDIA INDONESIA &amp; TROPIS</text>
</svg>
`;

  fs.writeFileSync(path.join(outDir, `cat-${id}-${slug}.svg`), svg, 'utf8');
  count++;
}

console.log(`Generated ${count} Flora & Fauna SVG plates.`);
