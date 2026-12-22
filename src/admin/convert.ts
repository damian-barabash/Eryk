// Przygotowanie plików w przeglądarce, przed wysłaniem: zdjęcia → WebP, filmy → MP4 (H.264), dźwięk → M4A (AAC).
// Do bazy trafia od razu mały plik. Ciężkie biblioteki ładują się dopiero przy pierwszym użyciu.
import { db, FILES, type MediaRow } from './api';

const LIMIT = 48 * 1024 * 1024; // darmowy plan: pojedynczy plik do 50 MB
export type Progress = (p: number, label: string) => void;
export class UserError extends Error {}

const ext = (f: File) => f.name.split('.').pop()!.toLowerCase();
export const kindOf = (f: File): MediaRow['kind'] | null =>
  f.type.startsWith('image/') || ['heic', 'heif', 'jpg', 'jpeg', 'png', 'webp', 'avif'].includes(ext(f)) ? 'image'
    : f.type.startsWith('video/') || ['mov', 'mp4', 'm4v', 'mkv', 'webm'].includes(ext(f)) ? 'video'
      : f.type.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg'].includes(ext(f)) ? 'audio' : null;

type Pixels = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;
async function toBlob(src: Pixels, max: number, q: number): Promise<{ blob: Blob; w: number; h: number }> {
  const k = Math.min(1, max / Math.max(src.width, src.height));
  const w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
  // duże zmniejszenie robimy etapami po połowie — bez „ząbków”
  let cur: Pixels = src, cw = src.width, ch = src.height;
  for (;;) {
    const last = cw / 2 <= w;
    const nw = last ? w : Math.round(cw / 2), nh = last ? h : Math.round(ch / 2);
    const c = document.createElement('canvas');
    c.width = nw; c.height = nh;
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, nw, nh);
    cur = c; cw = nw; ch = nh;
    if (last) break;
  }
  const out = (type: string) => new Promise<Blob | null>((r) => (cur as HTMLCanvasElement).toBlob(r, type, q));
  let blob = await out('image/webp');
  if (blob?.type !== 'image/webp') blob = await out('image/jpeg'); // Safari nie zapisuje WebP
  if (!blob) throw new Error('Nie udało się zapisać zdjęcia.');
  return { blob, w, h };
}

async function put(path: string, blob: Blob) {
  const { error } = await db.storage.from('media').upload(path, blob, { contentType: blob.type.split(';')[0], cacheControl: '31536000' });
  if (error) throw new Error('Wysyłanie nie powiodło się: ' + error.message);
}
async function save(row: Omit<MediaRow, 'created_at'>): Promise<MediaRow> {
  const { data, error } = await db.from('media').insert(row).select().single();
  if (error) throw new Error(error.message);
  return data as MediaRow;
}
const suffix = (b: Blob) => (b.type === 'image/webp' ? 'webp' : 'jpg');

export async function savePixels(src: Pixels, name: string): Promise<MediaRow> {
  const id = crypto.randomUUID();
  const [big, th] = [await toBlob(src, 2560, 0.88), await toBlob(src, 480, 0.76)];
  const path = `${id}.${suffix(big.blob)}`, thumb = `${id}-t.${suffix(th.blob)}`;
  await Promise.all([put(path, big.blob), put(thumb, th.blob)]);
  return save({ id, kind: 'image', name, path, thumb, w: big.w, h: big.h, duration: null, size: big.blob.size + th.blob.size });
}

async function image(f: File, on: Progress): Promise<MediaRow> {
  on(0.1, 'Przygotowuję zdjęcie');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
  } catch {
    // HEIC z iPhone’a: Chrome i Firefox go nie znają
    if (!/hei[cf]/.test(f.type + ext(f))) throw new UserError('Tego pliku nie da się odczytać. Zapisz zdjęcie jako JPG lub PNG.');
    on(0.2, 'Zamieniam format HEIC');
    const { heicTo } = await import('heic-to');
    bmp = await heicTo({ blob: f, type: 'bitmap' });
  }
  on(0.6, 'Wysyłam');
  const row = await savePixels(bmp, f.name);
  bmp.close();
  return row;
}

async function open(src: Blob) {
  const M = await import('mediabunny');
  return { M, input: new M.Input({ source: new M.BlobSource(src), formats: M.ALL_FORMATS }) };
}
async function aac() {
  const M = await import('mediabunny');
  if (!(await M.canEncodeAudio('aac'))) (await import('@mediabunny/aac-encoder')).registerAacEncoder();
}

/** Klatka z filmu z biblioteki jako nowe zdjęcie (okładka). */
export async function frameOf(video: MediaRow, t: number): Promise<MediaRow> {
  const blob = await (await fetch(FILES + video.path)).blob();
  const { M, input } = await open(blob);
  const track = await input.getPrimaryVideoTrack();
  const got = track && (await new M.CanvasSink(track).getCanvas(Math.min(t, Math.max(0, (video.duration ?? 1) - 0.2))));
  if (!got) throw new UserError('Nie udało się pobrać klatki z tego miejsca.');
  return savePixels(got.canvas, `Okładka: ${video.name}`);
}

async function video(f: File, on: Progress): Promise<MediaRow[]> {
  on(0.02, 'Sprawdzam film');
  const { M, input } = await open(f);
  const track = await input.getPrimaryVideoTrack().catch(() => null);
  if (!track) throw new UserError('Tego filmu nie da się odczytać. Użyj pliku MP4 lub MOV.');
  const dur = await input.computeDuration();
  const W = await track.getDisplayWidth(), H = await track.getDisplayHeight();

  // przepływność dobrana tak, by gotowy plik miał najwyżej ok. 44 MB
  const budget = (44 * 1024 * 1024 * 8) / dur - 128_000;
  const side = budget >= 2_600_000 ? 1080 : budget >= 1_200_000 ? 720 : budget >= 600_000 ? 480 : 0;
  if (!side) throw new UserError(`Ten film trwa ${Math.round(dur / 60)} min. Do biblioteki mieszczą się filmy do ok. 8 minut. Dłuższe nagranie dodaj na YouTube i wklej jego adres.`);
  const k = Math.min(1, side / Math.min(W, H));
  const w = Math.round((W * k) / 2) * 2, h = Math.round((H * k) / 2) * 2;
  const bitrate = Math.min(budget, side === 1080 ? 5_000_000 : side === 720 ? 2_800_000 : 1_400_000);

  const id = crypto.randomUUID();
  let out: Blob | null = null;
  if (await M.canEncodeVideo('avc', { width: w, height: h, bitrate })) {
    await aac();
    const target = new M.BufferTarget();
    const conv = await M.Conversion.init({
      input, tracks: 'primary', showWarnings: false,
      output: new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target }),
      video: { codec: 'avc', width: w, height: h, fit: 'contain', bitrate, forceTranscode: true, allowTransformationMetadata: false, keyFrameInterval: 2 },
      audio: { codec: 'aac', bitrate: 128_000, numberOfChannels: 2, sampleRate: 48000 },
      tags: {},
    });
    if (conv.isValid) {
      const lost = conv.discardedTracks.some((d) => d.track.type === 'audio');
      if (lost) throw new UserError('Nie udało się odczytać dźwięku w tym filmie. Zapisz go jako MP4 i spróbuj ponownie.');
      conv.onProgress = (p) => on(0.05 + p * 0.8, `Zmniejszam film: ${Math.round(p * 100)}%`);
      await conv.execute();
      out = new Blob([target.buffer!], { type: 'video/mp4' });
    }
  }
  if (!out) {
    if (ext(f) === 'mp4' && f.size <= LIMIT && (await track.canDecode())) out = new Blob([f], { type: 'video/mp4' });
    else throw new UserError('Ta przeglądarka nie potrafi zmniejszyć filmu. Otwórz panel w aktualnej przeglądarce Chrome lub Edge na komputerze.');
  }
  if (out.size > LIMIT) throw new UserError('Film po zmniejszeniu nadal jest za duży. Dodaj go na YouTube i wklej jego adres.');

  on(0.88, 'Robię okładkę');
  const done = await open(out);
  const t2 = await done.input.getPrimaryVideoTrack();
  const shot = t2 && (await new M.CanvasSink(t2).getCanvas(Math.min(dur * 0.2, 15)));
  if (!shot) throw new Error('Film po przetworzeniu jest pusty.');
  on(0.92, 'Wysyłam');
  const th = await toBlob(shot.canvas, 480, 0.76);
  const thumb = `${id}-t.${suffix(th.blob)}`;
  await Promise.all([put(`${id}.mp4`, out), put(thumb, th.blob)]);
  const row = await save({ id, kind: 'video', name: f.name, path: `${id}.mp4`, thumb, w: out.size === f.size ? W : w, h: out.size === f.size ? H : h, duration: dur, size: out.size + th.blob.size });
  const poster = await savePixels(shot.canvas, `Okładka: ${f.name}`);
  return [row, poster];
}

export async function audio(f: File, on: Progress, from = 0, to = 0): Promise<MediaRow> {
  on(0.05, 'Przygotowuję nagranie');
  const { M, input } = await open(f);
  if (!(await input.getPrimaryAudioTrack().catch(() => null))) throw new UserError('Tego nagrania nie da się odczytać. Użyj pliku MP3, WAV lub M4A.');
  const total = await input.computeDuration();
  const start = Math.min(Math.max(0, from), Math.max(0, total - 1)), end = to > start ? Math.min(to, total) : total;
  if (end - start > 2400) throw new UserError('Nagranie jest za długie. Wybierz fragment do 40 minut.');
  await aac();
  const target = new M.BufferTarget();
  const conv = await M.Conversion.init({
    input, tracks: 'primary', showWarnings: false, trim: { start, end }, video: { discard: true }, copy: false, tags: {},
    output: new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target }),
    audio: { codec: 'aac', bitrate: 160_000, forceTranscode: true },
  });
  if (!conv.isValid) throw new UserError('Tego nagrania nie da się przetworzyć. Użyj pliku MP3 lub WAV.');
  conv.onProgress = (p) => on(0.1 + p * 0.75, `Przetwarzam: ${Math.round(p * 100)}%`);
  await conv.execute();
  const out = new Blob([target.buffer!], { type: 'audio/mp4' });
  on(0.9, 'Wysyłam');
  const id = crypto.randomUUID();
  await put(`${id}.m4a`, out);
  return save({ id, kind: 'audio', name: f.name, path: `${id}.m4a`, thumb: null, w: null, h: null, duration: end - start, size: out.size });
}

export async function convert(f: File, on: Progress): Promise<MediaRow[]> {
  const k = kindOf(f);
  if (k === 'image') return [await image(f, on)];
  if (k === 'video') return video(f, on);
  if (k === 'audio') return [await audio(f, on)];
  throw new UserError('Ten rodzaj pliku nie jest obsługiwany. Dodaj zdjęcie, film lub nagranie.');
}

/* ---------- YouTube ---------- */
export const ytId = (s: string) => /(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live|v)\/)([\w-]{11})/.exec(s)?.[1] ?? (/^[\w-]{11}$/.test(s.trim()) ? s.trim() : '');

async function ytDuration(id: string): Promise<number> {
  const { loadYT } = await import('../site/Player');
  const YT = await loadYT();
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-999px;top:0;width:200px;height:120px';
  const el = box.appendChild(document.createElement('div'));
  document.body.appendChild(box);
  return new Promise((done) => {
    let p: any;
    const end = (n: number) => { clearInterval(iv); clearTimeout(to); try { p?.destroy(); } catch { /* już usunięty */ } box.remove(); done(Math.round(n)); };
    const iv = setInterval(() => { const d = p?.getDuration?.(); if (d) end(d); }, 200);
    const to = setTimeout(() => end(0), 9000);
    p = new YT.Player(el, { videoId: id, playerVars: { autoplay: 1, mute: 1 }, events: { onReady: (e: any) => { e.target.mute(); e.target.playVideo(); }, onError: () => end(0) } });
  });
}
/** Tytuł, czas i okładka filmu z YouTube. Okładkę zapisujemy u siebie. */
export async function ytInfo(id: string): Promise<{ title: string; duration: number; poster: MediaRow | null }> {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`).catch(() => null);
  if (!r) throw new UserError('Brak połączenia z YouTube. Spróbuj ponownie za chwilę.');
  if (!r.ok) throw new UserError('YouTube nie pokazuje tego filmu. Sprawdź adres i czy film jest publiczny.');
  const { title } = await r.json();
  const poster = async () => {
    for (const q of ['maxresdefault', 'sddefault', 'hqdefault']) {
      const p = await fetch(`https://i.ytimg.com/vi/${id}/${q}.jpg`).catch(() => null);
      if (!p?.ok) continue;
      const b = await createImageBitmap(await p.blob());
      // sd/hq mają czarne pasy: wycinamy środek 16:9
      const h = Math.round((b.width * 9) / 16), cut = h < b.height ? await createImageBitmap(b, 0, Math.round((b.height - h) / 2), b.width, h) : b;
      return savePixels(cut, `Okładka: ${title}`);
    }
    return null;
  };
  const [duration, pic] = await Promise.all([ytDuration(id), poster()]);
  return { title, duration, poster: pic };
}
