import { useEffect, useState, type FormEvent } from 'react';
import { RESERVED } from '../content/types';
import { db, FILES, fn, login, mb, QUOTA, rpc, uid, when, type Me, type MediaRow } from './api';
import { audio } from './convert';
import Editor, { newCustom } from './Editor';
import { Text } from './fields';
import { I } from './icons';
import { addMedia, errText, flush, get, hasChanges, load, publish, put, redo, restore, set, toast, undo, useStore } from './store';
import { Confirm, Modal, Picker, Switch, Thumb, Uploader } from './ui';
import './admin.css';

const NAV = [['', 'Pulpit', 'home'], ['edytor', 'Edytor strony', 'edit'], ['podstrony', 'Podstrony', 'pages'], ['media', 'Zdjęcia i filmy', 'media'], ['ustawienia', 'Ustawienia', 'gear'], ['wersje', 'Historia wersji', 'clock'], ['konta', 'Konta', 'users']] as const;
const HELP = '/admin/instrukcja.pdf';

function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '');
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => { setR(read()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

function Login({ onIn }: { onIn: () => void }) {
  const [u, setU] = useState(''), [p, setP] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  const go = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    const { error } = await login(u, p);
    setBusy(false);
    if (error) setErr(/invalid/i.test(error.message) ? 'Nieprawidłowy login lub hasło.' : /rate|many/i.test(error.message) ? 'Za dużo prób. Odczekaj kilka minut.' : 'Brak połączenia. Spróbuj ponownie.');
    else onIn();
  };
  return (
    <main className="lgn"><form onSubmit={go}>
      <h1>Eryk Ploplis</h1><p>Panel do edycji strony</p>
      <div className="f"><label htmlFor="u">Login</label><input id="u" className="in" autoFocus autoComplete="username" autoCapitalize="none" required value={u} onChange={(e) => setU(e.target.value)} /></div>
      <div className="f"><label htmlFor="p">Hasło</label><div className="row2"><input id="p" className="in" type={show ? 'text' : 'password'} autoComplete="current-password" required value={p} onChange={(e) => setP(e.target.value)} /><button type="button" className="b" onClick={() => setShow(!show)}>{show ? 'Ukryj' : 'Pokaż'}</button></div></div>
      {err && <p className="warnbox" role="alert">{err}</p>}
      <button className="b b--on b--big" disabled={busy}>{busy ? 'Loguję…' : 'Zaloguj się'}</button>
    </form></main>
  );
}

/* ---------- pasek stanu ---------- */
function Status() {
  const { save, saveError, pubId, liveId, dispatched } = useStore();
  const ch = hasChanges();
  if (save === 'error') return <span className="stt is-bad" title={saveError}>Nie zapisano. Próbuję ponownie…</span>;
  if (save === 'dirty' || save === 'saving') return <span className="stt">Zapisuję szkic…</span>;
  if (ch) return <span className="stt is-wait">Zapisano w szkicu. Goście jeszcze tego nie widzą</span>;
  if (liveId !== null && liveId < pubId) return <span className="stt is-wait">{dispatched ? 'Strona się aktualizuje, zwykle 2–3 minuty' : 'Strona się aktualizuje, może to potrwać do pół godziny'}</span>;
  return <span className="stt is-ok"><I n="check" s={16} />Strona jest aktualna</span>;
}

function Dash() {
  const { me, data, versions, media } = useStore();
  const at = (t: string) => data.sections.findIndex((s) => s.type === t);
  const quick = ([['recordings', 'Dodaj nagranie', 'video'], ['media', 'Dodaj zdjęcia do galerii', 'media'], ['about', 'Zmień życiorys', 'edit'], ['awards', 'Dodaj nagrodę', 'plus']] as const).filter(([t]) => at(t) >= 0);
  const used = useUsed();
  return (
    <div className="pg-a">
      <h1>Dzień dobry{me!.name && me!.name !== 'Admin' ? `, ${me!.name}` : ''}</h1>
      <p className="sub">Co chcesz dziś zmienić na stronie?</p>
      <ul className="tiles">
        {quick.map(([t, l, i]) => <li key={t}><a href={`#/edytor/sections.${at(t)}`}><I n={i} s={24} />{l}</a></li>)}
        <li><a href="#/edytor/contact"><I n="users" s={24} />Zmień kontakt</a></li>
        <li><a href="#/edytor"><I n="edit" s={24} />Otwórz całą stronę</a></li>
      </ul>
      <div className="cols">
        <section className="card"><h2>Ostatnia publikacja</h2><p>{when(versions[0].created_at)}</p><a href="#/wersje">Historia wersji</a></section>
        <section className="card"><h2>Miejsce na pliki</h2><Usage used={used} /><p>Zdjęcia: {media.filter((m) => m.kind === 'image').length}, filmy: {media.filter((m) => m.kind === 'video').length}</p></section>
        <section className="card"><h2>Pomoc</h2><p>Instrukcja ze zrzutami ekranu, krok po kroku.</p><a href={HELP} target="_blank" rel="noopener">Otwórz instrukcję (PDF)</a></section>
      </div>
    </div>
  );
}
function useUsed() {
  const { media } = useStore();
  const [n, setN] = useState<number | null>(null);
  useEffect(() => { rpc<number>('storage_used').then(setN, () => setN(null)); }, [media.length]);
  return n;
}
function Usage({ used }: { used: number | null }) {
  if (used === null) return <p>Sprawdzam…</p>;
  const pc = (used / QUOTA) * 100;
  return <div className={`use${pc > 85 ? ' is-bad' : ''}`}><progress value={used} max={QUOTA} /><p>Zajęte {mb(used)} z 1 GB{pc > 85 ? '. Usuń niepotrzebne filmy.' : ''}</p></div>;
}

/* ---------- podstrony ---------- */
const slugify = (s: string) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
function Pages() {
  const { data } = useStore();
  const [add, setAdd] = useState(false), [t, setT] = useState(''), [del, setDel] = useState<string | null>(null);
  const slug = slugify(t), bad = !slug ? '' : RESERVED.includes(slug) || data.pages.some((p) => p.slug === slug) ? 'Taki adres jest już zajęty. Zmień tytuł.' : '';
  return (
    <div className="pg-a">
      <header className="hd"><div><h1>Podstrony</h1><p className="sub">Osobne strony z własnym adresem, np. o projekcie albo koncercie.</p></div><button type="button" className="b b--on" onClick={() => { setT(''); setAdd(true); }}><I n="plus" s={18} />Nowa podstrona</button></header>
      {!data.pages.length && <p className="empty">Nie ma jeszcze podstron. Strona główna działa bez nich.</p>}
      <ul className="tbl">
        {data.pages.map((p, i) => (
          <li key={p.uid}><div><a href={`#/edytor/pages.${i}`}><b>{p.title.pl || 'Bez tytułu'}</b></a><small>erykploplis.com/{p.slug}/{!p.on && ' · ukryta'}{p.on && !p.menu && ' · nie ma jej w menu'}</small></div>
            <Switch on={p.on} set={(v) => set(`pages.${i}.on`, v)} label="Widoczna" /><a className="b" href={`#/edytor/pages.${i}`}>Edytuj</a><button type="button" className="ic ic--bad" aria-label={`Usuń: ${p.title.pl}`} onClick={() => setDel(p.uid)}><I n="trash" /></button></li>
        ))}
      </ul>
      {add && <Modal title="Nowa podstrona" onClose={() => setAdd(false)}><form onSubmit={(e) => {
        e.preventDefault(); if (!slug || bad) return;
        const n = data.pages.length, title = t.trim();
        set('pages', [...data.pages, { uid: uid(), slug, on: true, menu: true, title: { pl: title, en: '' }, lead: { pl: '', en: '' }, desc: { pl: '', en: '' }, blocks: [{ ...newCustom(), menu: false }] }]);
        setAdd(false); location.hash = `#/edytor/pages.${n}`;
      }}><div className="f"><label htmlFor="pt">Tytuł</label><input id="pt" className="in" autoFocus required value={t} onChange={(e) => setT(e.target.value)} placeholder="np. Lekcje fortepianu" />{slug && <small>Adres: erykploplis.com/{slug}/</small>}{bad && <small className="warn">{bad}</small>}</div>
        <footer><button type="button" className="b" onClick={() => setAdd(false)}>Anuluj</button><button className="b b--on" disabled={!slug || Boolean(bad)}>Utwórz</button></footer></form></Modal>}
      {del && <Confirm title="Usunąć podstronę?" danger yes="Usuń podstronę" onClose={() => setDel(null)} onYes={() => set('pages', data.pages.filter((p) => p.uid !== del))} text={<p>Po publikacji jej adres przestanie działać. Aby tylko ją schować, wyłącz „Widoczna”.</p>} />}
    </div>
  );
}

/* ---------- biblioteka ---------- */
function Library() {
  const { media } = useStore();
  const [k, setK] = useState<'' | MediaRow['kind']>(''), [q, setQ] = useState(''), [open, setOpen] = useState<MediaRow | null>(null), [used, setUsed] = useState<Set<string> | null>(null), [ask, setAsk] = useState(false);
  const size = useUsed();
  useEffect(() => { flush().then(() => rpc<string[]>('media_in_use')).then((r) => setUsed(new Set(r)), () => setUsed(null)); }, [media.length]);
  const list = media.filter((m) => (!k || m.kind === k) && m.name.toLowerCase().includes(q.toLowerCase()));
  const remove = async (m: MediaRow) => {
    try {
      const now = await rpc<string[]>('media_in_use');
      if (now.includes(m.id)) return toast('Ten plik jest używany na stronie. Najpierw usuń go stamtąd i opublikuj zmiany.', true);
      const { error } = await db.from('media').delete().eq('id', m.id);
      if (error) throw new Error(error.message);
      const r = await db.storage.from('media').remove([m.path, m.thumb].filter(Boolean) as string[]);
      if (r.error) throw new Error(r.error.message);
      put({ media: media.filter((x) => x.id !== m.id) });
      setOpen(null); toast('Plik usunięty.');
    } catch (e) { toast(errText(e), true); }
  };
  return (
    <div className="pg-a">
      <header className="hd"><div><h1>Zdjęcia i filmy</h1><p className="sub">Wszystkie pliki strony. Stąd wybierasz je w edytorze.</p></div><div className="hd__u"><Usage used={size} /></div></header>
      <Uploader />
      <div className="flt"><div className="seg" role="group" aria-label="Rodzaj plików">{([['', 'Wszystkie'], ['image', 'Zdjęcia'], ['video', 'Filmy'], ['audio', 'Nagrania']] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={k === v} onClick={() => setK(v)}>{l}</button>)}</div><input className="in" type="search" placeholder="Szukaj po nazwie" aria-label="Szukaj" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ul className="lib">{list.map((m) => <li key={m.id}><button type="button" onClick={() => setOpen(m)}><Thumb m={m} />{m.kind === 'video' && <em><I n="video" s={16} /></em>}<span>{m.name}</span>{used && !used.has(m.id) && <small>nieużywane</small>}</button></li>)}{!list.length && <li className="lib__no">Brak plików.</li>}</ul>
      {open && (
        <Modal title={open.name} onClose={() => { setOpen(null); setAsk(false); }} wide>
          <div className="big">{open.kind === 'image' ? <img src={FILES + open.path} alt="" /> : open.kind === 'video' ? <video src={FILES + open.path} controls playsInline /> : <audio src={FILES + open.path} controls />}</div>
          <p className="note">{[open.w && `${open.w} × ${open.h} px`, mb(open.size), `dodano ${when(open.created_at)}`].filter(Boolean).join(' · ')}</p>
          <footer>{used?.has(open.id) ? <p className="note">Plik jest używany na stronie, dlatego nie można go usunąć.</p> : <button type="button" className="b b--bad" onClick={() => setAsk(true)}>Usuń plik</button>}</footer>
          {ask && <Confirm title="Usunąć plik na stałe?" danger yes="Usuń na stałe" onClose={() => setAsk(false)} onYes={() => remove(open)} text={<p>Tego nie da się cofnąć. Starsze wersje strony, które go używały, stracą ten plik.</p>} />}
        </Modal>
      )}
    </div>
  );
}

/* ---------- ustawienia ---------- */
function Music() {
  const { data, media } = useStore();
  const [f, setF] = useState<File | null>(null), [src, setSrc] = useState(''), [from, setFrom] = useState('0:00'), [to, setTo] = useState('1:00'), [st, setSt] = useState(''), [pick, setPick] = useState(false);
  const cur = media.find((m) => m.id === data.music.file);
  useEffect(() => { if (!f) return; const u = URL.createObjectURL(f); setSrc(u); return () => URL.revokeObjectURL(u); }, [f]);
  const sec = (t: string) => t.split(/[:.,]/).map(Number).reduce((a, b) => a * 60 + b, 0);
  const go = async () => {
    const a = sec(from), b = sec(to);
    if (!(b > a)) return toast('Koniec fragmentu musi być później niż początek.', true);
    try { const r = await audio(f!, (_, l) => setSt(l), a, b); addMedia([r]); set('music', { ...get(data, 'music'), file: r.id, on: true, title: f!.name.replace(/\.\w+$/, '') }); setF(null); toast('Fragment gotowy. Sprawdź tytuł utworu.'); } catch (e) { toast(errText(e), true); } finally { setSt(''); }
  };
  return (
    <section className="card"><h2>Muzyka w tle</h2><p className="note">Gra po pierwszym kliknięciu na stronie, w pętli. Gość może ją wyciszyć.</p>
      <Switch on={data.music.on} set={(v) => set('music.on', v)} label="Muzyka włączona" />
      {cur && <audio controls src={FILES + cur.path} preload="none" />}
      <Text p="music.title" label="Tytuł utworu w menu" />
      <div className="row2"><label className="b">Nowe nagranie z komputera<input type="file" accept="audio/*" hidden onChange={(e) => { setF(e.target.files![0] ?? null); e.target.value = ''; }} /></label><button type="button" className="b" onClick={() => setPick(true)}>Wybierz z biblioteki</button></div>
      {f && <div className="cut"><b>{f.name}</b><audio controls src={src} /><p className="note">Posłuchaj i wpisz, od której do której minuty ma grać.</p><div className="row2"><div className="f f--s"><label htmlFor="cf">Od</label><input id="cf" className="in" value={from} onChange={(e) => setFrom(e.target.value)} /></div><div className="f f--s"><label htmlFor="ct">Do</label><input id="ct" className="in" value={to} onChange={(e) => setTo(e.target.value)} /></div></div><button type="button" className="b b--on" disabled={Boolean(st)} onClick={go}>{st || 'Użyj tego fragmentu'}</button></div>}
      {pick && <Picker kind="audio" onClose={() => setPick(false)} onPick={([m]) => set('music', { ...data.music, file: m.id })} />}
    </section>
  );
}
function Settings() {
  const { data, lang } = useStore();
  const n = data.seo.desc[lang].length;
  return (
    <div className="pg-a pg-a--n"><h1>Ustawienia</h1>
      <div className="seg" role="group" aria-label="Język treści">{(['pl', 'en'] as const).map((l) => <button type="button" key={l} aria-pressed={lang === l} onClick={() => put({ lang: l })}>{l === 'pl' ? 'Polski' : 'English'}</button>)}</div>
      <section className="card"><h2>Strona w Google</h2><div className="goo"><small>erykploplis.com</small><b>{data.seo.title[lang]}</b><p>{data.seo.desc[lang]}</p></div><Text p="seo.title" label="Tytuł w Google" hint="Najlepiej do 60 znaków." /><Text p="seo.desc" label="Opis w Google" multi hint={`Najlepiej do 160 znaków. Teraz: ${n}.`} /></section>
      <Music />
      <section className="card"><h2>Telefon, e-mail i profile</h2><p className="note">Zmienisz je w edytorze, w dziale Kontakt.</p><a className="b" href="#/edytor/contact">Otwórz Kontakt</a></section>
    </div>
  );
}

/* ---------- wersje ---------- */
function Versions() {
  const { versions, pubId, liveId } = useStore();
  const [ask, setAsk] = useState<number | null>(null);
  return (
    <div className="pg-a pg-a--n"><h1>Historia wersji</h1><p className="sub">Każda publikacja zostaje zapisana. Panel przechowuje 60 ostatnich.</p>
      <ul className="tbl">{versions.map((v) => <li key={v.id}><div><b>{when(v.created_at)}</b><small>Wersja {v.id}{v.note && `, ${v.note.toLowerCase()}`}{v.created_by && v.created_by !== 'start' && `, ${v.created_by}`}{v.id === liveId && ' · teraz na stronie'}</small></div><button type="button" className="b" onClick={() => setAsk(v.id)}>{v.id === pubId ? 'Odrzuć zmiany w szkicu' : 'Przywróć'}</button></li>)}</ul>
      {ask !== null && <Confirm title="Przywrócić tę wersję?" yes="Przywróć" onClose={() => setAsk(null)} onYes={() => restore(ask)} text={<p>Szkic wróci do treści z tej wersji. Na stronie nic się nie zmieni, dopóki nie klikniesz „Opublikuj”.</p>} />}
    </div>
  );
}

/* ---------- konta ---------- */
function Accounts() {
  const { me } = useStore();
  const [list, setList] = useState<Me[]>([]), [mode, setMode] = useState<{ t: 'add' } | { t: 'pass'; u: Me } | { t: 'del'; u: Me } | null>(null);
  const [f, setF] = useState({ login: '', name: '', password: '', role: 'editor' }), [busy, setBusy] = useState(false);
  const admin = me!.role === 'admin';
  const read = () => db.from('profiles').select('id, login, name, role').order('created_at').then(({ data }) => setList((data as Me[]) ?? []));
  useEffect(() => { read(); }, []);
  const call = async (body: Record<string, unknown>, ok: string) => { setBusy(true); try { await fn('users', body); toast(ok); setMode(null); read(); } catch (e) { toast(errText(e), true); } finally { setBusy(false); } };
  const start = (m: typeof mode) => { setF({ login: '', name: '', password: '', role: 'editor' }); setMode(m); };
  const pass = <div className="f"><label htmlFor="np">Hasło</label><input id="np" className="in" type="text" autoComplete="off" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /><small>Co najmniej 8 znaków. Zapisz je w bezpiecznym miejscu.</small></div>;
  return (
    <div className="pg-a pg-a--n"><header className="hd"><div><h1>Konta</h1><p className="sub">Osoby, które mogą edytować stronę.</p></div>{admin && <button type="button" className="b b--on" onClick={() => start({ t: 'add' })}><I n="plus" s={18} />Nowe konto</button>}</header>
      <ul className="tbl">{list.map((u) => <li key={u.id}><div><b>{u.name || u.login}</b><small>login: {u.login} · {u.role === 'admin' ? 'administrator' : 'redaktor'}{u.id === me!.id && ' · to Ty'}</small></div>{(admin || u.id === me!.id) && <button type="button" className="b" onClick={() => start({ t: 'pass', u })}>Zmień hasło</button>}{admin && u.id !== me!.id && <button type="button" className="ic ic--bad" aria-label={`Usuń konto ${u.login}`} onClick={() => setMode({ t: 'del', u })}><I n="trash" /></button>}</li>)}</ul>
      {mode?.t === 'add' && <Modal title="Nowe konto" onClose={() => setMode(null)}><form onSubmit={(e) => { e.preventDefault(); call({ action: 'create', ...f }, 'Konto utworzone.'); }}>
        <div className="f"><label htmlFor="nl">Login</label><input id="nl" className="in" autoFocus required autoCapitalize="none" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} /></div><div className="f"><label htmlFor="ni">Imię</label><input id="ni" className="in" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>{pass}
        <div className="f"><span className="f__l">Uprawnienia</span><div className="seg">{[['editor', 'Redaktor'], ['admin', 'Administrator']].map(([k, l]) => <button type="button" key={k} aria-pressed={f.role === k} onClick={() => setF({ ...f, role: k })}>{l}</button>)}</div><small>Obie role edytują i publikują stronę. Administrator zarządza też kontami.</small></div>
        <footer><button type="button" className="b" onClick={() => setMode(null)}>Anuluj</button><button className="b b--on" disabled={busy}>Utwórz konto</button></footer></form></Modal>}
      {mode?.t === 'pass' && <Modal title={`Nowe hasło: ${mode.u.login}`} onClose={() => setMode(null)}><form onSubmit={(e) => { e.preventDefault(); call({ action: 'password', id: mode.u.id, password: f.password }, 'Hasło zmienione.'); }}>{pass}<footer><button type="button" className="b" onClick={() => setMode(null)}>Anuluj</button><button className="b b--on" disabled={busy}>Zmień hasło</button></footer></form></Modal>}
      {mode?.t === 'del' && <Confirm title="Usunąć konto?" danger yes="Usuń konto" onClose={() => setMode(null)} onYes={() => call({ action: 'delete', id: mode.u.id }, 'Konto usunięte.')} text={<p>{mode.u.login} nie będzie już mógł się zalogować.</p>} />}
    </div>
  );
}

export default function Admin() {
  const s = useStore();
  const [phase, setPhase] = useState<'wait' | 'login' | 'ok' | 'err'>('wait'), [err, setErr] = useState(''), [menu, setMenu] = useState(false), [ask, setAsk] = useState(false);
  const route = useRoute(), [page, ...rest] = route.split('/');
  const boot = () => { setPhase('wait'); load().then(() => setPhase('ok'), (e) => { setErr(errText(e)); setPhase('err'); }); };
  useEffect(() => { db.auth.getSession().then(({ data }) => (data.session ? boot() : setPhase('login'))); const { data } = db.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') setPhase('login'); }); return () => data.subscription.unsubscribe(); }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase(), t = e.target as HTMLElement;
      if (k === 's') { e.preventDefault(); flush(); }
      if (k === 'z' && !t.closest('input, textarea, [contenteditable]')) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
  useEffect(() => setMenu(false), [route]);
  if (phase === 'login') return <Login onIn={boot} />;
  if (phase === 'wait') return <main className="lgn"><p>Wczytuję panel…</p></main>;
  if (phase === 'err') return <main className="lgn"><div><p className="warnbox">{err}</p><button type="button" className="b b--on" onClick={boot}>Spróbuj ponownie</button> <button type="button" className="b" onClick={() => db.auth.signOut()}>Zaloguj się na nowo</button></div></main>;
  const ch = hasChanges();
  return (
    <div className={`app${menu ? ' is-menu' : ''}`}>
      <aside><p className="brand">Eryk Ploplis<small>Panel strony</small></p>
        <nav aria-label="Panel">{NAV.map(([h, l, i]) => <a key={h} href={`#/${h}`} aria-current={page === h ? 'page' : undefined}><I n={i} />{l}</a>)}</nav>
        <div className="aside__b"><a href={HELP} target="_blank" rel="noopener"><I n="help" />Instrukcja</a><a href="/" target="_blank" rel="noopener"><I n="ext" />Zobacz stronę</a><button type="button" onClick={async () => { if (await flush()) await db.auth.signOut({ scope: 'local' }); else toast('Zmiany nie są jeszcze zapisane. Spróbuj za chwilę.', true); }}><I n="out" />Wyloguj</button></div>
      </aside>
      <button type="button" className="veil" aria-label="Zamknij menu" onClick={() => setMenu(false)} />
      <div className="main">
        <header className="top"><button type="button" className="ic top__m" aria-label="Menu" onClick={() => setMenu(!menu)}><I n="menu" /></button>
          <button type="button" className="ic" disabled={!s.undo.length} onClick={undo} aria-label="Cofnij" title="Cofnij"><I n="undo" /></button><button type="button" className="ic" disabled={!s.redo.length} onClick={redo} aria-label="Ponów" title="Ponów"><I n="redo" /></button>
          <Status /><button type="button" className="b b--on b--pub" disabled={!ch || s.publishing || s.save === 'conflict'} onClick={() => setAsk(true)}>{s.publishing ? 'Publikuję…' : 'Opublikuj'}</button></header>
        {page === 'edytor' ? <Editor key={rest.join('/')} start={rest.join('/')} /> : page === 'podstrony' ? <Pages /> : page === 'media' ? <Library /> : page === 'ustawienia' ? <Settings /> : page === 'wersje' ? <Versions /> : page === 'konta' ? <Accounts /> : <Dash />}
      </div>
      {ask && <Confirm title="Opublikować zmiany?" yes="Opublikuj" onClose={() => setAsk(false)} onYes={() => publish()} text={<p>Wszystkie zmiany ze szkicu pojawią się na erykploplis.com. Poprzednia wersja zostanie w historii.</p>} />}
      {s.save === 'conflict' && <Modal title="Strona zmieniła się w innym oknie" onClose={() => {}}><div className="dlg__text"><p>Ktoś edytował ją w tym samym czasie, na innym komputerze lub w drugiej karcie. Wczytaj najnowszą treść i powtórz ostatnią zmianę.</p></div><footer><button type="button" className="b b--on" onClick={boot}>Wczytaj najnowszą treść</button></footer></Modal>}
      {s.toast && <p className={`toast${s.toast.bad ? ' is-bad' : ''}`} role="status">{s.toast.text}</p>}
    </div>
  );
}
