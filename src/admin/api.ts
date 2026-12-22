import { createClient } from '@supabase/supabase-js';
import type { Asset, Assets, SiteData } from '../content/types';
import cfg from '../content/supabase.json';

export const db = createClient(cfg.url, cfg.key, { auth: { storageKey: 'eryk-panel', persistSession: true, autoRefreshToken: true } });
export const FILES = `${cfg.url}/storage/v1/object/public/media/`;
/** Darmowy plan Supabase: 1 GB na pliki. */
export const QUOTA = 1024 ** 3;

const DOMAIN = '@panel.erykploplis.com';
export const login = (name: string, password: string) =>
  db.auth.signInWithPassword({ email: name.trim().toLowerCase().replace(/@.*$/, '') + DOMAIN, password });

export type Me = { id: string; login: string; name: string; role: 'admin' | 'editor' };
export type MediaRow = {
  id: string; kind: 'image' | 'video' | 'audio'; name: string; path: string; thumb: string | null;
  w: number | null; h: number | null; duration: number | null; size: number; created_at: string;
};
export type Version = { id: number; note: string; created_at: string; created_by: string };

export async function rpc<R>(name: string, args?: Record<string, unknown>): Promise<R> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as R;
}
export async function fn<R>(name: string, body: Record<string, unknown>): Promise<R> {
  const { data, error } = await db.functions.invoke(name, { body });
  if (error) {
    const j = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(j?.error ?? error.message);
  }
  return data as R;
}

export const toAsset = (m: MediaRow): Asset => ({ kind: m.kind, w: m.w ?? 0, h: m.h ?? 0, duration: m.duration ?? 0, src: FILES + m.path, srcset: '', full: FILES + m.path });
export const toAssets = (rows: MediaRow[]): Assets => Object.fromEntries(rows.map((m) => [m.id, toAsset(m)]));

/** Porównanie treści niezależne od kolejności kluczy (jsonb układa je po swojemu). */
export const canon = (x: unknown): string =>
  Array.isArray(x) ? `[${x.map(canon).join()}]`
    : x && typeof x === 'object' ? `{${Object.keys(x).sort().map((k) => JSON.stringify(k) + ':' + canon((x as Record<string, unknown>)[k])).join()}}`
      : JSON.stringify(x) ?? 'null';
export type { SiteData };

export const mb = (n: number) => (n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(1).replace('.', ',') + ' GB' : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
export const when = (iso: string) => new Date(iso).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const uid = () => crypto.randomUUID().slice(0, 8);
