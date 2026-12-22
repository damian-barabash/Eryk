// Podgląd w ramce: te same komponenty co na stronie. Klik zaznacza element, teksty można poprawiać na miejscu.
import { useEffect, useState } from 'react';
import type { Assets, Lang, SiteData } from '../content/types';
import Site from '../site/Site';
import './preview.css';

export type ToPreview = { t: 'state'; data: SiteData; assets: Assets; lang: Lang; page?: string; sel: string } | { t: 'scroll'; sel: string };
export type FromPreview = { t: 'ready' } | { t: 'select'; path: string } | { t: 'text'; path: string; value: string } | { t: 'key'; key: 'undo' | 'redo' };
type S = Extract<ToPreview, { t: 'state' }>;

const send = (m: FromPreview) => parent.postMessage(m, location.origin);
const val = (o: unknown, p: string) => p.split('.').reduce<any>((x, k) => x?.[k], o);
let editing: HTMLElement | null = null;
let cur: S | null = null, waiting: S | null = null;

export default function Preview() {
  const [s, setS] = useState<S | null>(null);
  useEffect(() => {
    const scrollTo = (sel: string) => document.querySelector(`[data-e="${CSS.escape(sel)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const apply = (m: S) => { cur = m; setS(m); };
    const onMsg = (e: MessageEvent<ToPreview>) => {
      if (e.origin !== location.origin || e.source !== parent) return;
      if (e.data.t === 'scroll') return scrollTo(e.data.sel);
      if (e.data.t !== 'state') return;
      // w trakcie pisania nie odświeżamy — kursor zostaje na miejscu
      if (editing) waiting = e.data; else apply(e.data);
    };
    const stop = () => {
      const el = editing;
      if (!el) return;
      editing = null;
      el.removeAttribute('contenteditable');
      if (waiting) { const w = waiting; waiting = null; apply(w); }
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      if (editing?.contains(t)) return;
      e.preventDefault(); e.stopPropagation();
      const el = t.closest<HTMLElement>('[data-e]');
      if (!el || !cur) return;
      const path = el.dataset.e!;
      send({ t: 'select', path });
      const v = val(cur.data, path), text = typeof v === 'string' ? v : v && typeof v === 'object' && 'pl' in v ? v[cur.lang] || v.pl : null;
      if (text === null || el.childElementCount || /\*|\]\(/.test(text)) return;
      editing = el;
      el.setAttribute('contenteditable', 'plaintext-only');
      el.focus();
      const r = document.caretRangeFromPoint?.(e.clientX, e.clientY);
      if (r && el.contains(r.startContainer)) { const g = getSelection()!; g.removeAllRanges(); g.addRange(r); }
    };
    const onInput = () => { if (editing) send({ t: 'text', path: editing.dataset.e!, value: editing.textContent!.replace(/[\u00a0\n]/g, ' ') }); };
    const onKey = (e: KeyboardEvent) => {
      if (editing && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); editing.blur(); }
      if (!editing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); send({ t: 'key', key: e.shiftKey ? 'redo' : 'undo' }); }
    };
    addEventListener('message', onMsg);
    addEventListener('click', onClick, true);
    addEventListener('input', onInput);
    addEventListener('focusout', stop);
    addEventListener('keydown', onKey);
    send({ t: 'ready' });
    return () => { removeEventListener('message', onMsg); removeEventListener('click', onClick, true); removeEventListener('input', onInput); removeEventListener('focusout', stop); removeEventListener('keydown', onKey); };
  }, []);
  useEffect(() => {
    document.querySelectorAll('.is-sel').forEach((x) => x.classList.remove('is-sel'));
    if (s?.sel) document.querySelector(`[data-e="${CSS.escape(s.sel)}"]`)?.classList.add('is-sel');
  }, [s]);
  if (!s) return null;
  return <Site data={s.data} assets={s.assets} lang={s.lang} page={s.page} edit />;
}
