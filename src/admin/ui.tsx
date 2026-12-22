import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FILES, mb, type MediaRow } from './api';
import { convert, kindOf, UserError } from './convert';
import { I } from './icons';
import { addMedia, errText, toast, useStore } from './store';

export function Modal({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} className={`dlg${wide ? ' dlg--wide' : ''}`} aria-label={title} onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose(); } }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dlg__in">
        <header><h2>{title}</h2><button type="button" className="ic" onClick={onClose} aria-label="Zamknij"><I n="close" /></button></header>
        {children}
      </div>
    </dialog>
  );
}
export function Confirm({ title, text, yes, danger, onYes, onClose }: { title: string; text: ReactNode; yes: string; danger?: boolean; onYes: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="dlg__text">{text}</div>
      <footer><button type="button" className="b" onClick={onClose}>Anuluj</button><button type="button" className={`b ${danger ? 'b--bad' : 'b--on'}`} onClick={() => { onClose(); onYes(); }}>{yes}</button></footer>
    </Modal>
  );
}
export const Switch = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => (
  <label className="sw"><input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} /><i /><span>{label}</span></label>
);

/** Miniatura pliku z biblioteki. */
export function Thumb({ m }: { m?: MediaRow }) {
  if (!m) return <span className="th th--no"><I n="media" /></span>;
  return m.thumb ? <img className="th" src={FILES + m.thumb} alt="" loading="lazy" /> : <span className="th th--no"><I n="music" s={26} /></span>;
}

type Job = { name: string; p: number; label: string; err?: string };
/** Pole wgrywania: przeciągnij pliki albo wybierz. Pliki są zmniejszane na tym komputerze i dopiero wysyłane. */
export function Uploader({ kind, multiple = true, onDone, small }: { kind?: MediaRow['kind']; multiple?: boolean; onDone?: (rows: MediaRow[]) => void; small?: boolean }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const busy = jobs.some((j) => !j.err && j.p < 1);
  useEffect(() => {
    if (!busy) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', f);
    return () => removeEventListener('beforeunload', f);
  }, [busy]);

  const run = async (list: File[]) => {
    const files = multiple ? list : list.slice(0, 1);
    if (!files.length || busy) return;
    setJobs(files.map((f) => ({ name: f.name, p: 0, label: 'Czeka' })));
    const up = (i: number, j: Partial<Job>) => setJobs((a) => a.map((x, k) => (k === i ? { ...x, ...j } : x)));
    const done: MediaRow[] = [];
    let bad = false;
    for (let i = 0; i < files.length; i++) {
      try {
        if (kind && kindOf(files[i]) !== kind) throw new UserError(kind === 'image' ? 'To nie jest zdjęcie.' : kind === 'video' ? 'To nie jest film.' : 'To nie jest nagranie dźwiękowe.');
        const rows = await convert(files[i], (p, label) => up(i, { p, label }));
        addMedia(rows);
        done.push(...rows);
        const saved = files[i].size - rows[0].size;
        up(i, { p: 1, label: saved > 0 ? `Gotowe: ${mb(files[i].size)} → ${mb(rows[0].size)}` : 'Gotowe' });
      } catch (e) {
        bad = true;
        if (!(e instanceof UserError)) console.error(e);
        up(i, { err: errText(e) });
      }
    }
    if (done.length) onDone?.(done);
    if (!bad) setTimeout(() => setJobs([]), 3500);
  };
  const accept = kind === 'image' ? 'image/*,.heic,.heif' : kind === 'video' ? 'video/*,.mkv' : kind === 'audio' ? 'audio/*' : 'image/*,video/*,audio/*,.heic,.heif,.mkv';
  return (
    <div className={`up${over ? ' is-over' : ''}${small ? ' up--s' : ''}`} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); run([...e.dataTransfer.files]); }}>
      <button type="button" className="up__b" onClick={() => input.current!.click()} disabled={busy}>
        <I n="upload" /><b>{kind === 'image' ? 'Dodaj zdjęcia z komputera' : kind === 'video' ? 'Dodaj film z komputera' : kind === 'audio' ? 'Dodaj nagranie z komputera' : 'Dodaj pliki z komputera'}</b>
        {!small && <span>Kliknij albo przeciągnij tu pliki. Panel sam je zmniejszy.</span>}
      </button>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => { run([...e.target.files!]); e.target.value = ''; }} />
      {jobs.length > 0 && (
        <ul className="up__l" aria-live="polite">
          {jobs.map((j, i) => <li key={i} className={j.err ? 'is-bad' : ''}><span>{j.name}</span><em>{j.err ?? j.label}</em>{!j.err && <progress value={j.p} max={1} />}</li>)}
        </ul>
      )}
    </div>
  );
}

/** Okno wyboru pliku z biblioteki. */
export function Picker({ kind, multiple, onPick, onClose }: { kind: MediaRow['kind']; multiple?: boolean; onPick: (rows: MediaRow[]) => void; onClose: () => void }) {
  const { media } = useStore();
  const [sel, setSel] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const list = media.filter((m) => m.kind === kind && m.name.toLowerCase().includes(q.toLowerCase()));
  const done = (ids: string[]) => { onPick(ids.map((id) => media.find((m) => m.id === id)!).filter(Boolean)); onClose(); };
  const title = kind === 'image' ? (multiple ? 'Wybierz zdjęcia' : 'Wybierz zdjęcie') : kind === 'video' ? 'Wybierz film' : 'Wybierz nagranie';
  return (
    <Modal title={title} onClose={onClose} wide>
      <Uploader kind={kind} multiple={multiple} small onDone={(rows) => {
        const r = rows.filter((x) => x.kind === kind);
        if (multiple) setSel((s) => [...s, ...r.map((x) => x.id)]); else if (r[0]) { onPick([r[0]]); onClose(); }
      }} />
      {media.filter((m) => m.kind === kind).length > 12 && <input className="in" type="search" placeholder="Szukaj po nazwie" value={q} onChange={(e) => setQ(e.target.value)} />}
      <ul className="lib lib--pick">
        {list.map((m) => {
          const n = sel.indexOf(m.id);
          return <li key={m.id}><button type="button" className={n >= 0 ? 'is-on' : ''} aria-pressed={n >= 0} onClick={() => (multiple ? setSel(n >= 0 ? sel.filter((x) => x !== m.id) : [...sel, m.id]) : done([m.id]))}><Thumb m={m} /><span>{m.name}</span>{n >= 0 && <b>{n + 1}</b>}</button></li>;
        })}
        {!list.length && <li className="lib__no">Nic tu jeszcze nie ma. Dodaj pierwszy plik z komputera.</li>}
      </ul>
      {multiple && <footer><button type="button" className="b" onClick={onClose}>Anuluj</button><button type="button" className="b b--on" disabled={!sel.length} onClick={() => done(sel)}>{sel.length ? `Dodaj wybrane (${sel.length})` : 'Zaznacz zdjęcia'}</button></footer>}
    </Modal>
  );
}
export { toast };
