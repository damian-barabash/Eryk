// Przed buildem: jedno zapytanie po ostatnią opublikowaną wersję treści, pobranie użytych plików
// do public/m i przygotowanie wariantów AVIF. Strona dla gości nie łączy się z Supabase.
// Każdy błąd przerywa build — wtedy na serwerze zostaje poprzednia, działająca wersja strony.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const { url, key } = JSON.parse(readFileSync('src/content/supabase.json', 'utf8'));
const OUT = 'public/m', CACHE = '.cache/media';
mkdirSync(OUT, { recursive: true });
mkdirSync(CACHE, { recursive: true });

async function get(u, init) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(u, { ...init, signal: AbortSignal.timeout(60000) });
      if (r.ok) return r;
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (i >= 3) throw new Error(`${u}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
}

const site = await (await get(`${url}/rest/v1/rpc/published_site`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{}' })).json();
if (!Array.isArray(site?.data?.sections)) throw new Error('Brak opublikowanej wersji strony');

const WIDTHS = [480, 800, 1200, 1800, 2400];
const keep = new Set();
const assets = {};
let fresh = 0;

async function one(m) {
  const file = `${CACHE}/${m.path}`;
  const load = async () => {
    if (!existsSync(file)) {
      writeFileSync(file, Buffer.from(await (await get(`${url}/storage/v1/object/public/media/${m.path}`)).arrayBuffer()));
      fresh++;
    }
    return file;
  };
  keep.add(m.path);
  const base = { kind: m.kind, w: m.w ?? 0, h: m.h ?? 0, duration: m.duration ?? 0, srcset: '', full: '' };
  if (m.kind !== 'image') {
    const out = `${OUT}/${m.path}`;
    keep.add(`out:${m.path}`);
    if (!existsSync(out)) writeFileSync(out, readFileSync(await load()));
    assets[m.id] = { ...base, src: `/m/${m.path}` };
    return;
  }
  // warianty nie większe niż oryginał; największy = pełny rozmiar oryginału
  const ws = [...new Set([...WIDTHS.filter((w) => w < m.w), Math.min(m.w, 2400)])];
  const mk = async (name, w, fmt) => {
    keep.add(`out:${name}`);
    if (existsSync(`${OUT}/${name}`)) return;
    const img = sharp(await load()).resize({ width: w, withoutEnlargement: true });
    writeFileSync(`${OUT}/${name}`, await (fmt === 'avif' ? img.avif({ quality: 60, effort: 4 }) : img.jpeg({ quality: 76, mozjpeg: true })).toBuffer());
  };
  for (const w of ws) await mk(`${m.id}-${w}.avif`, w, 'avif');
  const jw = Math.min(m.w, 1200);
  await mk(`${m.id}.jpg`, jw, 'jpg');
  assets[m.id] = { ...base, src: `/m/${m.id}.jpg`, srcset: ws.map((w) => `/m/${m.id}-${w}.avif ${w}w`).join(', '), full: `/m/${m.id}-${ws.findLast((w) => w <= 1800) ?? ws[0]}.avif` };
}
const queue = [...site.media];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));

// pliki, których strona już nie używa
for (const f of readdirSync(OUT)) if (!keep.has(`out:${f}`)) rmSync(`${OUT}/${f}`);
for (const f of readdirSync(CACHE)) if (!keep.has(f)) rmSync(`${CACHE}/${f}`);

writeFileSync('src/content/site.json', JSON.stringify({ id: site.id, at: site.at, data: site.data, assets }));
console.log(`treść: wersja ${site.id} (${site.at}), pliki: ${site.media.length}, pobrane: ${fresh}`);
