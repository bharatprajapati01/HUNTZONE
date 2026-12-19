// Generates the 16 original character SVG portraits into client/public/avatars.
// Run from the project root: node scripts/generate-avatars.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AVATARS } from '../server/config/avatarCatalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const outRoot = join(here, '..', 'client', 'public', 'avatars');

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
};

function hairLayer(a, p) {
  switch (a.hair) {
    case 'hood':
      return `<path d="M50 100 Q50 38 100 36 Q150 38 150 100 Q140 70 100 66 Q60 70 50 100 Z" fill="${p.outfitDark}"/>`;
    case 'short':
      return `<path d="M64 92 Q60 52 100 50 Q140 52 136 92 Q126 72 100 74 Q74 72 64 92 Z" fill="${p.hair}"/>`;
    case 'long':
      return `<path d="M64 92 Q60 52 100 50 Q140 52 136 92 Q126 72 100 74 Q74 72 64 92 Z" fill="${p.hair}"/>`;
    case 'mohawk':
      return `<path d="M84 70 Q100 56 116 70 L108 62 L100 22 L92 62 Z" fill="${p.accent}"/>`;
    case 'cap':
      return `<path d="M62 92 Q62 56 100 54 Q138 56 138 92 Z" fill="${p.hair}"/><rect x="54" y="86" width="60" height="8" rx="4" fill="${p.hair}"/>`;
    case 'helmet':
      return `<path d="M60 100 Q58 44 100 42 Q142 44 140 100 L140 110 L60 110 Z" fill="${p.hair}"/><rect x="66" y="84" width="68" height="12" rx="6" fill="${p.accent}"/>`;
    default:
      return '';
  }
}

function longHairBack(a, p) {
  return a.hair === 'long' ? `<ellipse cx="100" cy="108" rx="46" ry="58" fill="${p.hair}"/>` : '';
}
function hoodBack(a, p) {
  return a.hair === 'hood' ? `<ellipse cx="100" cy="94" rx="50" ry="56" fill="${p.outfitDark}"/>` : '';
}

function eyesLayer(a, p) {
  const dark = '#0B1020';
  switch (a.eyes) {
    case 'visor':
      return `<rect x="70" y="92" width="60" height="13" rx="6.5" fill="${p.accent}" opacity="0.95"/><rect x="74" y="95" width="52" height="4" rx="2" fill="#FFFFFF" opacity="0.55"/>`;
    case 'goggles':
      return `<rect x="60" y="94" width="80" height="4" fill="${p.outfitDark}"/><circle cx="86" cy="100" r="9" fill="${p.accent}" fill-opacity="0.45" stroke="${p.accent}" stroke-width="3"/><circle cx="114" cy="100" r="9" fill="${p.accent}" fill-opacity="0.45" stroke="${p.accent}" stroke-width="3"/>`;
    case 'shades':
      return `<rect x="66" y="94" width="68" height="14" rx="5" fill="#05070C"/><line x1="100" y1="96" x2="100" y2="106" stroke="${p.accent}" stroke-width="2"/>`;
    case 'mask':
      return `<circle cx="86" cy="100" r="4.5" fill="${dark}"/><circle cx="114" cy="100" r="4.5" fill="${dark}"/><rect x="76" y="112" width="48" height="26" rx="10" fill="${p.accent}"/>`;
    default: // normal
      return `<circle cx="86" cy="100" r="4.5" fill="${dark}"/><circle cx="114" cy="100" r="4.5" fill="${dark}"/><circle cx="87.5" cy="98.5" r="1.2" fill="#FFFFFF"/><circle cx="115.5" cy="98.5" r="1.2" fill="#FFFFFF"/>`;
  }
}

function accessoryBack(a, p) {
  switch (a.accessory) {
    case 'backpack':
      return `<rect x="34" y="150" width="30" height="64" rx="9" fill="${p.outfitDark}" stroke="${p.accent}" stroke-width="2"/><line x1="46" y1="154" x2="46" y2="210" stroke="${p.accent}" stroke-width="2" opacity="0.7"/>`;
    case 'cape':
      return `<path d="M44 140 Q100 120 156 140 L168 236 L32 236 Z" fill="${p.outfitDark}" stroke="${p.accent}" stroke-width="2"/>`;
    case 'antenna':
      return `<line x1="100" y1="56" x2="100" y2="24" stroke="${p.accent}" stroke-width="3"/><circle cx="100" cy="22" r="5" fill="${p.accent}"/><circle cx="100" cy="22" r="10" fill="${p.accent}" opacity="0.25"/>`;
    case 'hat':
      return '';
    default:
      return '';
  }
}

function accessoryFront(a, p) {
  switch (a.accessory) {
    case 'bandana':
      return `<rect x="64" y="74" width="72" height="9" rx="4" fill="${p.accent}"/>`;
    case 'scarf':
      return `<path d="M76 152 Q100 168 124 152 L128 164 Q100 180 72 164 Z" fill="${p.accent}"/>`;
    case 'hat':
      return `<rect x="72" y="30" width="56" height="30" rx="8" fill="${p.accent}"/><ellipse cx="100" cy="60" rx="62" ry="10" fill="${p.outfitDark}" stroke="${p.accent}" stroke-width="2"/>`;
    case 'earpiece':
      return `<circle cx="64" cy="104" r="5" fill="${p.accent}"/><path d="M64 109 Q62 120 70 122" stroke="${p.accent}" stroke-width="2" fill="none"/>`;
    default:
      return '';
  }
}

function bodyLayer(a, p) {
  const chest = a.accessory === 'chestplate'
    ? `<rect x="68" y="166" width="64" height="56" rx="10" fill="${p.outfitDark}" stroke="${p.accent}" stroke-width="2"/>`
    : '';
  const shoulders = a.accessory === 'shoulderpad'
    ? `<circle cx="46" cy="170" r="16" fill="${p.accent}"/><circle cx="154" cy="170" r="16" fill="${p.accent}"/><circle cx="46" cy="170" r="16" fill="none" stroke="${p.outfitDark}" stroke-width="3"/><circle cx="154" cy="170" r="16" fill="none" stroke="${p.outfitDark}" stroke-width="3"/>`
    : '';
  return `<path d="M28 240 Q30 162 100 152 Q170 162 172 240 Z" fill="${p.outfit}"/>${chest}${shoulders}`;
}

function renderAvatar(a) {
  const p = a.palette;
  const skinShade = shade(p.skin, 0.82);
  const mouth = a.eyes === 'mask'
    ? ''
    : `<path d="M90 124 Q100 130 110 124" stroke="#0B1020" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240" role="img" aria-label="${a.name}">
  <defs>
    <linearGradient id="bg-${a.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.bg}"/>
      <stop offset="1" stop-color="#050812"/>
    </linearGradient>
  </defs>
  <rect width="200" height="240" rx="28" fill="url(#bg-${a.id})"/>
  <path d="M0 40H200M0 80H200M0 120H200M0 160H200M0 200H200M40 0V240M80 0V240M120 0V240M160 0V240" stroke="${p.accent}" stroke-opacity="0.07"/>
  <circle cx="100" cy="100" r="70" fill="${p.accent}" fill-opacity="0.14"/>
  ${accessoryBack(a, p)}
  ${bodyLayer(a, p)}
  <rect x="89" y="122" width="22" height="34" rx="8" fill="${skinShade}"/>
  ${hoodBack(a, p)}
  ${longHairBack(a, p)}
  <ellipse cx="100" cy="98" rx="36" ry="42" fill="${p.skin}"/>
  ${hairLayer(a, p)}
  ${eyesLayer(a, p)}
  ${mouth}
  ${a.accessory === 'bandana' ? accessoryFront(a, p) : ''}
  ${a.accessory === 'hat' ? accessoryFront(a, p) : ''}
  ${a.accessory === 'earpiece' ? accessoryFront(a, p) : ''}
  ${a.accessory === 'scarf' ? accessoryFront(a, p) : ''}
</svg>
`;
}

let count = 0;
for (const a of AVATARS) {
  const dir = join(outRoot, a.role === 'hider' ? 'hiders' : 'seekers');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${a.id}.svg`), renderAvatar(a));
  count++;
}
console.log(`Generated ${count} avatars in ${outRoot}`);
