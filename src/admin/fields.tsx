import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Clip, L, Pic } from '../content/types';
import { mmss } from '../site/ui';
import { uid } from './api';
import { frameOf, ytId, ytInfo } from './convert';
import { I } from './icons';
import { addMedia, errText, get, isL, set, setText, st, toast, useStore } from './store';
import { Confirm, Picker, Switch, Thumb } from './ui';

/** Podpowiedź przy wersji angielskiej: puste pole = na stronie widać polski tekst. */
function EnNote({ v }: { v: unknown }) {
  const { lang } = useStore();
  return lang === 'en' && isL(v) && v.pl.trim() && !v.en.trim() ? <small className="warn">Brak wersji angielskiej. Na stronie EN widać tekst polski.</small> : null;
}
const Lang = ({ v }: { v: unknown }) => { const { lang } = useStore(); return isL(v) ? <i className="lg">{lang.toUpperCase()}</i> : null; };

export function Text({ p, label, hint, multi, ph, type = 'text' }: { p: string; label: string; hint?: string; multi?: boolean; ph?: string; type?: string }) {
  const { data, lang } = useStore();
  const id = useId(), ref = useRef<HTMLTextAreaElement>(null);
  const raw = get(data, p), v: string = isL(raw) ? raw[lang] : raw ?? '';
  useEffect(() => { const t = ref.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; } }, [v]);
  const common = { id, 'data-p': p, className: 'in', value: v, placeholder: isL(raw) && lang === 'en' ? raw.pl : ph, onChange: (e: { target: { value: string } }) => setText(p, e.target.value) };
  return (
    <div className="f">
      <label htmlFor={id}>{label}<Lang v={raw} /></label>
      {multi ? <textarea ref={ref} rows={3} {...common} /> : <input type={type} {...common} />}
      {hint && <small>{hint}</small>}<EnNote v={raw} />
    </div>
  );
}

/* ---------- tekst z pogrubieniem ---------- */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s: string): string => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\[(.+?)\]\((\S+?)\)/g, '<a href="$2">$1</a>');
const toHtml = (s: string) => (s.trim() ? s.split(/\n{2,}/).map((x) => `<p>${inline(x)}</p>`).join('') : '<p><br></p>');
function toText(root: HTMLElement): string {
  const out: string[] = [];
  let cur = '';
  const wrap = (m: string, t: string) => { const a = /^(\s*)([\s\S]*?)(\s*)$/.exec(t)!; return a[2] ? a[1] + m + a[2] + m + a[3] : t; };
  const walk = (n: Node, b: boolean, i: boolean): string => {
    if (n.nodeType === 3) return n.textContent!.replace(/[\u00a0\n]/g, ' ').replace(/\*/g, '');
    const el = n as HTMLElement, tag = el.tagName, st = el.style;
    if (tag === 'BR') return ' ';
    if (tag === 'STYLE' || tag === 'SCRIPT') return '';
    const nb = !b && (/^(B|STRONG)$/.test(tag) && st?.fontWeight !== 'normal' || Number(st?.fontWeight) >= 600 || st?.fontWeight === 'bold');
    const ni = !i && (/^(I|EM)$/.test(tag) || st?.fontStyle === 'italic');
    let t = [...el.childNodes].map((c) => walk(c, b || nb, i || ni)).join('');
    const href = tag === 'A' ? el.getAttribute('href') : null;
    if (href && t.trim()) t = `[${t.trim()}](${href.replace(/\s/g, '%20')})`;
    if (ni) t = wrap('*', t);
    if (nb) t = wrap('**', t);
    return t;
  };
  const block = /^(P|DIV|H[1-6]|LI|UL|OL|BLOCKQUOTE|SECTION|ARTICLE|TABLE|TR)$/;
  const go = (n: Node) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 1 && block.test((c as HTMLElement).tagName)) { out.push(cur); cur = ''; go(c); out.push(cur); cur = ''; }
      else if (c.nodeType === 1 && [...(c as HTMLElement).children].some((x) => block.test(x.tagName))) go(c); // np. <b> z Dokumentów Google
      else cur += walk(c, false, false);
    }
  };
  go(root);
  out.push(cur);
  return out.map((x) => x.replace(/ {2,}/g, ' ').replace(/\*\*(\s*)\*\*/g, '$1').trim()).filter(Boolean).join('\n\n');
}
export function Rich({ p, label, hint }: { p: string; label: string; hint?: string }) {
  const { data, lang } = useStore();
  const box = useRef<HTMLDivElement>(null), last = useRef('');
  const raw = get(data, p) as L, v = raw[lang];
  const [link, setLink] = useState<{ url: string; r: Range } | null>(null);
  useEffect(() => { if (box.current && last.current !== lang + v) { box.current.innerHTML = toHtml(v); last.current = lang + v; } }, [v, lang]);
  const read = () => { const t = toText(box.current!); last.current = lang + t; setText(p, t); };
  const cmd = (c: string, a?: string) => { box.current!.focus(); document.execCommand(c, false, a); read(); };
  const B = ({ c, t, children }: { c: string; t: string; children: ReactNode }) => <button type="button" title={t} aria-label={t} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd(c)}>{children}</button>;
  return (
    <div className="f">
      <span className="f__l">{label}<Lang v={raw} /></span>
      <div className="rt">
        <div className="rt__t">
          <B c="bold" t="Pogrubienie (Ctrl+B)"><b>B</b></B><B c="italic" t="Kursywa (Ctrl+I)"><i>I</i></B>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => {
            const s = getSelection();
            if (!s?.rangeCount || s.isCollapsed || !box.current!.contains(s.anchorNode)) return toast('Najpierw zaznacz słowa, które mają być linkiem.', true);
            setLink({ url: '', r: s.getRangeAt(0).cloneRange() });
          }}>Link</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { document.execCommand('unlink'); cmd('removeFormat'); }}>Usuń formatowanie</button>
        </div>
        {link && (
          <form className="rt__k" onSubmit={(e) => {
            e.preventDefault();
            const s = getSelection()!, u = link.url.trim();
            if (u) { box.current!.focus(); s.removeAllRanges(); s.addRange(link.r); cmd('createLink', /^(https?:|mailto:|tel:|\/|#)/.test(u) ? u : u.includes('@') ? 'mailto:' + u : 'https://' + u); }
            setLink(null);
          }}><input className="in" autoFocus placeholder="Wklej adres, np. https://…" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} /><button className="b b--on">Wstaw</button><button type="button" className="b" onClick={() => setLink(null)}>Anuluj</button></form>
        )}
        <div ref={box} data-p={p} className="rt__b" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label}
          onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')} onInput={read}
          onPaste={(e) => {
            // wklejanie z Worda/PDF: zostają akapity, pogrubienie, kursywa i linki
            e.preventDefault();
            const h = e.clipboardData.getData('text/html'), t = e.clipboardData.getData('text/plain');
            let clean: string;
            if (h) { const d = new DOMParser().parseFromString(h, 'text/html'); clean = toText(d.body); } else clean = t.replace(/\r/g, '').replace(/\*/g, '');
            const ps = clean.split(/\n{2,}/).filter((x) => x.trim());
            document.execCommand('insertHTML', false, ps.length > 1 ? ps.map((x) => `<p>${inline(x)}</p>`).join('') : inline(ps[0] ?? ''));
            read();
          }} />
      </div>
      <small>{hint ?? 'Enter zaczyna nowy akapit. Zaznacz słowa i kliknij B, aby je pogrubić.'}</small><EnNote v={raw} />
    </div>
  );
}

/* ---------- zdjęcie ---------- */
export const newPic = (id = ''): Pic => ({ id, bw: false, alt: { pl: '', en: '' } });
export function PicField({ p, label = 'Zdjęcie', alt = true, optional }: { p: string; label?: string; alt?: boolean; optional?: boolean }) {
  const { data, media } = useStore();
  const [open, setOpen] = useState(false);
  const v = get(data, p) as Pic, m = media.find((x) => x.id === v.id);
  return (
    <div className="f pf" data-p={p}>
      <span className="f__l">{label}</span>
      <div className="pf__r">
        <button type="button" className="pf__i" style={v.bw ? { filter: 'grayscale(1)' } : undefined} onClick={() => setOpen(true)} aria-label={m ? 'Zmień zdjęcie' : 'Wybierz zdjęcie'}><Thumb m={m} /></button>
        <div className="pf__c">
          <button type="button" className="b" onClick={() => setOpen(true)}>{m ? 'Zmień zdjęcie' : 'Wybierz zdjęcie'}</button>
          {optional && m && <button type="button" className="b b--t" onClick={() => set(p, { ...v, id: '' })}>Usuń</button>}
          {m && <Switch on={v.bw} set={(x) => set(`${p}.bw`, x)} label="Czarno-białe" />}
        </div>
      </div>
      {alt && m && <Text p={`${p}.alt`} label="Opis zdjęcia" hint="Jedno zdanie o tym, co widać. Czyta je Google i programy dla osób niewidomych." />}
      {open && <Picker kind="image" onClose={() => setOpen(false)} onPick={([x]) => set(p, { ...v, id: x.id })} />}
    </div>
  );
}

/* ---------- lista z kolejnością ---------- */
type Row = { uid: string };
export function List<T extends Row>({ p, label, add, make, title, thumb, children, onAdd, top }: {
  p: string; label: string; add: string; make?: () => T; title: (x: T) => string; thumb?: (x: T) => string; children: (p: string, x: T) => ReactNode; onAdd?: () => void; top?: boolean;
}) {
  const { data, media } = useStore();
  const items = get(data, p) as T[];
  const [open, setOpen] = useState('');
  const [del, setDel] = useState<T | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const move = (a: number, b: number) => { if (b < 0 || b >= items.length || a === b) return; const c = [...items]; c.splice(b, 0, ...c.splice(a, 1)); set(p, c); };
  // klik w podglądzie otwiera właściwą pozycję
  useEffect(() => {
    const f = (e: Event) => { const t = (e as CustomEvent<string>).detail; if (t.startsWith(p + '.')) { const x = items[Number(t.slice(p.length + 1).split('.')[0])]; if (x) setOpen(x.uid); } };
    addEventListener('adm:focus', f);
    return () => removeEventListener('adm:focus', f);
  }, [p, items]);
  const addBtn = <button type="button" className="b b--add" onClick={() => { if (onAdd) return onAdd(); const x = make!(); set(p, top ? [x, ...items] : [...items, x]); setOpen(x.uid); }}><I n="plus" s={18} />{add}</button>;
  return (
    <div className="f ls" data-p={p}>
      <span className="f__l">{label}<em>{items.length}</em></span>
      {top && addBtn}
      <ol>
        {items.map((x, i) => (
          <li key={x.uid} data-p={`${p}.${i}`} className={`${open === x.uid ? 'is-open' : ''}${drag?.to === i && drag.from !== i ? (drag.from < i ? ' is-after' : ' is-before') : ''}`}
            onDragOver={(e) => { if (drag) { e.preventDefault(); if (drag.to !== i) setDrag({ ...drag, to: i }); } }}
            onDrop={(e) => { if (drag) { e.preventDefault(); move(drag.from, i); setDrag(null); } }}>
            <div className="ls__h">
              <span className="ls__g" draggable title="Przeciągnij, aby zmienić kolejność" onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.uid); setDrag({ from: i, to: i }); }} onDragEnd={() => setDrag(null)}><I n="grip" s={18} /></span>
              {thumb && <Thumb m={media.find((m) => m.id === thumb(x))} />}
              <button type="button" className="ls__t" aria-expanded={open === x.uid} onClick={() => setOpen(open === x.uid ? '' : x.uid)}>{title(x) || 'Bez nazwy'}</button>
              <button type="button" className="ic" disabled={!i} onClick={() => move(i, i - 1)} aria-label="Wyżej"><I n="up" s={18} /></button>
              <button type="button" className="ic" disabled={i === items.length - 1} onClick={() => move(i, i + 1)} aria-label="Niżej"><I n="down" s={18} /></button>
              <button type="button" className="ic ic--bad" onClick={() => setDel(x)} aria-label="Usuń"><I n="trash" s={18} /></button>
            </div>
            {open === x.uid && <div className="ls__b">{children(`${p}.${i}`, x)}</div>}
          </li>
        ))}
      </ol>
      {!top && addBtn}
      {del && <Confirm title="Usunąć tę pozycję?" text={<p>„{title(del) || 'Bez nazwy'}” zniknie z listy. Możesz to cofnąć strzałką „Cofnij”.</p>} yes="Usuń" danger onClose={() => setDel(null)} onYes={() => set(p, items.filter((x) => x.uid !== del.uid))} />}
    </div>
  );
}

/** Czas wpisywany jako min:s. */
export function Time({ p, label, hint }: { p: string; label: string; hint?: string }) {
  const { data } = useStore();
  const v = Number(get(data, p)) || 0;
  const [t, setT] = useState(mmss(v));
  useEffect(() => setT(mmss(v)), [v]);
  const id = useId();
  const commit = () => { const n = t.trim().split(/[:.,]/).map(Number); if (n.some(Number.isNaN)) setT(mmss(v)); else set(p, n.reduce((a, b) => a * 60 + b, 0)); };
  return <div className="f f--s"><label htmlFor={id}>{label}</label><input id={id} className="in" value={t} onChange={(e) => setT(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} placeholder="min:s" />{hint && <small>{hint}</small>}</div>;
}
export function Choice({ p, label, opts }: { p: string; label: string; opts: [string, string][] }) {
  const { data } = useStore();
  const v = get(data, p);
  return <div className="f"><span className="f__l">{label}</span><div className="seg" role="group" aria-label={label}>{opts.map(([k, t]) => <button type="button" key={k} aria-pressed={v === k} onClick={() => set(p, k)}>{t}</button>)}</div></div>;
}

/* ---------- film ---------- */
export const newClip = (): Clip => ({ uid: uid(), kind: 'yt', yt: '', file: '', composer: '', work: { pl: '', en: '' }, place: { pl: '', en: '' }, duration: 0, uploaded: '', start: 0, poster: newPic() });
export function ClipFields({ p }: { p: string }) {
  const { data, media } = useStore();
  const v = get(data, p) as Clip;
  const [url, setUrl] = useState(v.yt ? `https://youtu.be/${v.yt}` : '');
  const [busy, setBusy] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState('5');
  const file = media.find((m) => m.id === v.file);
  const now = () => get(nowData(), p) as Clip;
  const fetchYt = async (text: string) => {
    const id = ytId(text);
    if (!id) return toast('To nie wygląda na adres filmu z YouTube.', true);
    if (id === v.yt && v.poster.id && v.duration) return;
    setBusy('Pobieram dane z YouTube…');
    try {
      const r = await ytInfo(id);
      if (r.poster) addMedia([r.poster]);
      const c = now();
      set(p, { ...c, kind: 'yt', yt: id, duration: r.duration || c.duration, start: id === c.yt ? c.start : 0, uploaded: id === c.yt ? c.uploaded : '',
        work: c.work.pl ? c.work : { ...c.work, pl: r.title }, poster: r.poster && (id !== c.yt || !c.poster.id) ? { ...c.poster, id: r.poster.id, bw: true } : c.poster });
      toast('Film dodany. Uzupełnij kompozytora i tytuł utworu.');
    } catch (e) { toast(errText(e), true); } finally { setBusy(''); }
  };
  return (
    <>
      <Choice p={`${p}.kind`} label="Skąd jest film?" opts={[['yt', 'YouTube'], ['file', 'Plik z komputera']]} />
      {v.kind === 'yt' ? (
        <div className="f"><label>Adres filmu na YouTube</label>
          <div className="row2"><input className="in" value={url} placeholder="Wklej adres, np. https://youtu.be/…" onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') fetchYt(url); }}
            onPaste={(e) => { const t = e.clipboardData.getData('text'); if (ytId(t)) setTimeout(() => fetchYt(t)); }} />
            <button type="button" className="b" disabled={Boolean(busy)} onClick={() => fetchYt(url)}>Pobierz</button></div>
          <small>{busy || 'Okładka i czas trwania pobiorą się same.'}</small></div>
      ) : (
        <div className="f"><span className="f__l">Plik filmu</span>
          <div className="row2"><Thumb m={file} /><div><p className="nm">{file?.name ?? 'Nie wybrano filmu'}</p><button type="button" className="b" onClick={() => setOpen(true)}>{file ? 'Zmień film' : 'Wybierz film'}</button></div></div>
          <small>Do ok. 8 minut. Dłuższe nagrania dodaj na YouTube.</small></div>
      )}
      <Text p={`${p}.composer`} label="Kompozytor lub nagłówek" ph="np. F. Chopin" />
      <Text p={`${p}.work`} label="Tytuł utworu" />
      <Text p={`${p}.place`} label="Miejsce" hint="Nie widać go na stronie. Pomaga Google opisać film." />
      <div className="row2"><Time p={`${p}.start`} label="Zacznij od" /><Time p={`${p}.duration`} label="Czas trwania" /></div>
      <PicField p={`${p}.poster`} label="Okładka filmu" alt={false} />
      {v.kind === 'file' && file && (
        <div className="f f--s"><label>Okładka z filmu, sekunda</label><div className="row2"><input className="in" inputMode="numeric" value={at} onChange={(e) => setAt(e.target.value)} />
          <button type="button" className="b" disabled={Boolean(busy)} onClick={async () => {
            setBusy('…');
            try { const r = await frameOf(file, Number(at.replace(',', '.')) || 0); addMedia([r]); set(`${p}.poster`, { ...now().poster, id: r.id }); } catch (e) { toast(errText(e), true); } finally { setBusy(''); }
          }}>Weź tę klatkę</button></div></div>
      )}
      {open && <Picker kind="video" onClose={() => setOpen(false)} onPick={([m]) => {
        const poster = nowMedia().find((x) => x.kind === 'image' && x.name === `Okładka: ${m.name}`), c = now();
        set(p, { ...c, kind: 'file', file: m.id, start: 0, duration: Math.round(m.duration ?? 0), uploaded: m.created_at.slice(0, 10), poster: poster ? { ...c.poster, id: poster.id } : c.poster });
      }} />}
    </>
  );
}
// bieżący stan poza renderem (po zakończonym pobieraniu treść mogła się już zmienić)
const nowData = () => st().data;
const nowMedia = () => st().media;
