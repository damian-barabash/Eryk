// Generuje ścieżki SVG logotypu „Eryk Ploplis” (Pinyon Script, OFL) -> src/data/logo.json
// Każdy glif osobno, żeby preloader mógł „pisać” litera po literze.
import opentype from 'opentype.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const buf = readFileSync('node_modules/@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const text = 'Eryk Ploplis';
const size = 100;
const paths = font.getPaths(text, 0, 0, size, { kerning: true })
  .map((p) => ({ d: p.toPathData(1), box: p.getBoundingBox() }))
  .filter((p) => p.d);
const x1 = Math.min(...paths.map((p) => p.box.x1)), y1 = Math.min(...paths.map((p) => p.box.y1));
const x2 = Math.max(...paths.map((p) => p.box.x2)), y2 = Math.max(...paths.map((p) => p.box.y2));
const pad = 2;
const viewBox = [x1 - pad, y1 - pad, x2 - x1 + pad * 2, y2 - y1 + pad * 2].map((n) => +n.toFixed(1)).join(' ');
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/logo.json', JSON.stringify({ viewBox, glyphs: paths.map((p) => p.d) }));
console.log(viewBox, paths.length, 'glyphs', JSON.stringify(paths.map((p) => p.d)).length, 'bytes');

// favicon: samo „E”
const e = font.getPath('E', 0, 0, 100);
const b = e.getBoundingBox();
const s = Math.max(b.x2 - b.x1, b.y2 - b.y1) + 24;
const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(cx - s / 2).toFixed(1)} ${(cy - s / 2).toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}"><rect x="${(cx - s / 2).toFixed(1)}" y="${(cy - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="#0a0a0a"/><path fill="#efe9de" d="${e.toPathData(1)}"/></svg>`);
