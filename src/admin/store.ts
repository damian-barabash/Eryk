import { useSyncExternalStore } from 'react';
import type { L, Lang, SiteData } from '../content/types';
import { canon, db, fn, rpc, type MediaRow, type Me, type Version } from './api';

export type SaveState = 'saved' | 'dirty' | 'saving' | 'error' | 'conflict';
export type State = {
  me: Me | null; data: SiteData; media: MediaRow[]; versions: Version[]; rev: number; lang: Lang;
  save: SaveState; saveError: string;
  /** treść ostatniej publikacji (do porównania ze szkicem) */ pub: string; pubId: number; liveId: number | null;
  publishing: boolean; dispatched: boolean | null; undo: SiteData[]; redo: SiteData[]; toast: { text: string; bad?: boolean } | null;
};
let s: State = {
  me: null, data: null as unknown as SiteData, media: [], versions: [], rev: 0, lang: 'pl', save: 'saved', saveError: '', pub: '', pubId: 0, liveId: null,
  publishing: false, dispatched: null, undo: [], redo: [], toast: null,
};
const subs = new Set<() => void>();
export const put = (p: Partial<State>) => { s = { ...s, ...p }; subs.forEach((f) => f()); };
export const st = () => s;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => s);

let tt = 0;
export const toast = (text: string, bad = false) => {
  clearTimeout(tt);
  put({ toast: { text, bad } });
  tt = window.setTimeout(() => put({ toast: null }), bad ? 9000 : 4000);
};
export const errText = (e: unknown) => (e instanceof Error && e.message ? (/fetch|network/i.test(e.message) ? 'Brak połączenia z internetem.' : e.message) : 'Coś poszło nie tak.');

/* ---------- wczytanie ---------- */
export async function load() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new Error('Zaloguj się ponownie.');
  const [me, draft, media, versions, last] = await Promise.all([
    db.from('profiles').select('id, login, name, role').eq('id', user.id).maybeSingle(),
    db.from('draft').select('data, rev').eq('id', 1).single(),
    db.from('media').select('*').order('created_at', { ascending: false }),
    db.from('versions').select('id, note, created_at, created_by').order('id', { ascending: false }),
    db.from('versions').select('data').order('id', { ascending: false }).limit(1).single(),
  ]);
  if (!me.data) { await db.auth.signOut(); throw new Error('To konto nie ma dostępu do panelu.'); }
  for (const r of [draft, media, versions, last]) if (r.error) throw new Error(r.error.message);
  put({
    me: me.data as Me, data: draft.data!.data as SiteData, rev: draft.data!.rev, media: media.data as MediaRow[], versions: versions.data as Version[],
    pub: canon(last.data!.data), pubId: versions.data![0].id, save: 'saved', undo: [], redo: [],
  });
  watchLive();
}

/* ---------- edycja ---------- */
export const get = (o: unknown, path: string): any => path.split('.').reduce<any>((x, k) => x?.[k], o);
function setIn(o: any, keys: string[], v: unknown): any {
  if (!keys.length) return v;
  const c = Array.isArray(o) ? [...o] : { ...o };
  c[keys[0]] = setIn(o?.[keys[0]], keys.slice(1), v);
  return c;
}
let lastPath = '', lastAt = 0, timer = 0;
export function set(path: string, v: unknown) {
  const now = Date.now();
  // pisanie w jednym polu = jeden krok cofania
  const merge = path === lastPath && now - lastAt < 1500;
  lastPath = path; lastAt = now;
  const undo = merge ? s.undo : [...s.undo.slice(-59), s.data];
  put({ data: setIn(s.data, path.split('.'), v), undo, redo: [] });
  queue();
}
export const isL = (v: unknown): v is L => Boolean(v && typeof v === 'object' && 'pl' in v && 'en' in v);
/** Ustawia tekst; dla pól dwujęzycznych w wybranym języku. */
export const setText = (path: string, v: string, lang: Lang = s.lang) => set(isL(get(s.data, path)) ? `${path}.${lang}` : path, v);
export function undo() {
  const p = s.undo.at(-1);
  if (p) { lastPath = ''; put({ data: p, undo: s.undo.slice(0, -1), redo: [...s.redo, s.data] }); queue(); }
}
export function redo() {
  const p = s.redo.at(-1);
  if (p) { lastPath = ''; put({ data: p, redo: s.redo.slice(0, -1), undo: [...s.undo, s.data] }); queue(); }
}

/* ---------- zapis szkicu ---------- */
function queue() {
  if (s.save === 'conflict') return;
  put({ save: 'dirty' });
  clearTimeout(timer);
  timer = window.setTimeout(() => { flush(); }, 1000);
}
let running: Promise<boolean> | null = null;
/** Zapisuje wszystko, co czeka. false = nie udało się. */
export async function flush(): Promise<boolean> {
  clearTimeout(timer);
  if (running) { await running; if (s.save === 'saved') return true; }
  if (s.save === 'saved') return true;
  if (s.save === 'conflict') return false;
  running = (async () => {
    const snap = s.data;
    put({ save: 'saving' });
    try {
      const rev = await rpc<number>('save_draft', { p_data: snap, p_rev: s.rev });
      put({ rev, save: s.data === snap ? 'saved' : 'dirty', saveError: '' });
      return true;
    } catch (e) {
      const conflict = (e as { code?: string }).code === 'CF409';
      put({ save: conflict ? 'conflict' : 'error', saveError: errText(e) });
      if (!conflict) timer = window.setTimeout(() => { flush(); }, 8000);
      return false;
    }
  })();
  const ok = await running;
  running = null;
  return ok && s.save === 'dirty' ? flush() : ok;
}
addEventListener('beforeunload', (e) => { if (s.me && s.save !== 'saved' && s.save !== 'conflict') { flush(); e.preventDefault(); } });

/* ---------- publikacja ---------- */
export const hasChanges = () => canon(s.data) !== s.pub;
export async function publish(note = '') {
  if (s.publishing) return;
  put({ publishing: true });
  try {
    if (!(await flush())) throw new Error('Najpierw trzeba zapisać zmiany. ' + s.saveError);
    const data = s.data;
    const id = await rpc<number>('publish_site', { p_rev: s.rev, p_note: note });
    put({ pub: canon(data), pubId: id, versions: [{ id, note, created_at: new Date().toISOString(), created_by: s.me!.name || s.me!.login }, ...s.versions] });
    const r = await fn<{ dispatched: boolean }>('publish', {}).catch(() => ({ dispatched: false }));
    put({ dispatched: r.dispatched });
    toast('Opublikowano. Strona właśnie się aktualizuje.');
    watchLive();
  } catch (e) {
    toast(errText(e), true);
  } finally {
    put({ publishing: false });
  }
}
let live = 0;
/** Sprawdza, która wersja jest już na stronie; po publikacji pyta co 10 s. */
export async function watchLive() {
  clearTimeout(live);
  try {
    const r = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (r.ok) put({ liveId: (await r.json()).id });
  } catch { /* offline — spróbujemy ponownie */ }
  if (s.liveId !== null && s.liveId < s.pubId) live = window.setTimeout(watchLive, 10000);
}
export async function restore(id: number) {
  if (!(await flush())) return toast('Najpierw trzeba zapisać bieżące zmiany.', true);
  try {
    await rpc('restore_version', { p_id: id });
    const before = s.data;
    const { data, error } = await db.from('draft').select('data, rev').eq('id', 1).single();
    if (error) throw new Error(error.message);
    put({ data: data.data as SiteData, rev: data.rev, undo: [...s.undo.slice(-59), before], redo: [] });
    toast('Przywrócono tę wersję do szkicu. Sprawdź ją i kliknij „Opublikuj”.');
  } catch (e) { toast(errText(e), true); }
}

/* ---------- media ---------- */
export const addMedia = (rows: MediaRow[]) => put({ media: [...rows.slice().reverse(), ...s.media] });
