import { useEffect, useRef, useState } from 'react';
import type { AboutSection, AwardSection, Clip, CustomSection, Release, Section, StageSection, SubPage, Track } from '../content/types';
import { toAssets, uid } from './api';
import { ClipFields, Choice, List, newClip, newPic, PicField, Rich, Text, Time } from './fields';
import { I } from './icons';
import type { FromPreview, ToPreview } from './Preview';
import { get, put, redo, set, setText, undo, useStore } from './store';
import { Confirm, Modal, Picker, Switch } from './ui';

const TYPE: Record<Section['type'], string> = { recordings: 'Nagrania', eiric: 'Muzyka EIRIC', stages: 'Miejsca koncertów', media: 'W mediach i galeria', awards: 'Nagrody', about: 'Życiorys i opinie', custom: 'Własny dział' };
const LL = () => ({ pl: '', en: '' });
export const newCustom = (title = ''): CustomSection => ({
  uid: 'dzial-' + uid(), type: 'custom', on: true, menu: false, nav: { pl: title, en: '' }, kick: { pl: title, en: '' }, h: { pl: title, en: '' }, s: LL(), layout: 'text', text: LL(), pics: [], clips: [], btn: LL(), url: '',
});

/** Co jest edytowane: 'hero' | 'contact' | 'sections.N' | 'pages.N' | 'pages.N.blocks.M' */
const targetOf = (path: string) => /^(pages\.\d+\.blocks\.\d+|pages\.\d+|sections\.\d+|contact|hero)/.exec(path)?.[1] ?? 'hero';

function Heads({ p, menu = true }: { p: string; menu?: boolean }) {
  const { data } = useStore();
  return (
    <>
      <Text p={`${p}.h`} label="Nagłówek" />
      <Text p={`${p}.s`} label="Nagłówek, część kursywą" />
      {menu && (
        <details className="more"><summary>Nazwa w menu i nad nagłówkiem</summary>
          <Switch on={get(data, `${p}.menu`)} set={(v) => set(`${p}.menu`, v)} label="Pokaż w menu" />
          <Text p={`${p}.nav`} label="Nazwa w menu" /><Text p={`${p}.kick`} label="Mały napis nad nagłówkiem" hint="Numer działu dopisuje się sam." />
        </details>
      )}
    </>
  );
}
function GalleryList({ p, label, add }: { p: string; label: string; add: string }) {
  const { data } = useStore();
  const [open, setOpen] = useState(false);
  type G = ReturnType<typeof newPic> & { uid: string };
  return (
    <>
      <List<G> p={p} label={label} add={add} onAdd={() => setOpen(true)} title={(x) => x.alt.pl || 'Zdjęcie bez opisu'} thumb={(x) => x.id}>{(q) => <PicField p={q} />}</List>
      {open && <Picker kind="image" multiple onClose={() => setOpen(false)} onPick={(rows) => set(p, [...get(data, p), ...rows.map((m) => ({ uid: uid(), ...newPic(m.id) }))])} />}
    </>
  );
}
const clipTitle = (x: Clip) => [x.composer, x.work.pl].filter(Boolean).join(' — ');
const Clips = ({ p, label = 'Nagrania' }: { p: string; label?: string }) => <List<Clip> p={p} label={label} add="Dodaj nagranie" top make={newClip} title={clipTitle} thumb={(x) => x.poster.id}>{(q) => <ClipFields p={q} />}</List>;

function Form({ p }: { p: string }) {
  const { data } = useStore();
  if (p === 'hero') return (
    <>
      <Text p="hero.role" label="Kim jest" /><Text p="hero.lead" label="Krótki opis" multi />
      <PicField p="hero.stage" label="Duże zdjęcie" /><PicField p="hero.portrait" label="Mniejsze zdjęcie" />
      <Text p="hero.cta1" label="Pierwszy przycisk" hint="Prowadzi do nagrań. Puste pole ukrywa przycisk." /><Text p="hero.cta2" label="Drugi przycisk" hint="Prowadzi do kontaktu." />
      <details className="more"><summary>Imię i nazwisko, pseudonim</summary><Text p="hero.first" label="Imię" /><Text p="hero.last" label="Nazwisko" /><Text p="alias" label="Pseudonim obok podpisu" /></details>
    </>
  );
  if (p === 'contact') return (
    <>
      <Text p="contact.h" label="Duży napis" /><Text p="contact.small" label="Mały napis nad nim" /><Text p="contact.text" label="Tekst" multi />
      <Text p="contact.phone" label="Telefon" /><Text p="contact.email" label="E-mail" />
      <h3>Profile w sieci</h3><p className="note">Wklej pełny adres profilu. Puste pole ukrywa ikonę.</p>
      <Text p="contact.youtube" label="YouTube" /><Text p="contact.spotify" label="Spotify" /><Text p="contact.tidal" label="TIDAL" /><Text p="contact.instagram" label="Instagram" /><Text p="contact.facebook" label="Facebook" />
      <details className="more"><summary>Nazwa w menu i nad nagłówkiem</summary><Text p="contact.nav" label="Nazwa w menu" /><Text p="contact.kick" label="Mały napis nad nagłówkiem" /></details>
    </>
  );
  if (/^pages\.\d+$/.test(p)) return <PageForm p={p} />;
  const s = get(data, p) as Section | undefined;
  if (!s) return null;
  switch (s.type) {
    case 'recordings': return <><Clips p={`${p}.items`} /><Heads p={p} /><Text p={`${p}.note`} label="Tekst obok nagłówka" /></>;
    case 'eiric': return (
      <>
        <List<Release> p={`${p}.releases`} label="Wydawnictwa" add="Dodaj wydawnictwo" top title={(x) => [x.title, x.year].filter(Boolean).join(', ')} thumb={(x) => x.cover.id}
          make={() => ({ uid: uid(), title: '', type: 'single', year: String(new Date().getFullYear()), href: '', cover: newPic() })}>
          {(q) => <><Text p={`${q}.title`} label="Tytuł" /><Choice p={`${q}.type`} label="Rodzaj" opts={[['single', 'Singiel'], ['album', 'Album']]} /><Text p={`${q}.year`} label="Rok" /><Text p={`${q}.href`} label="Adres w Spotify" hint="W Spotify: Udostępnij → Kopiuj link." /><PicField p={`${q}.cover`} label="Okładka" alt={false} /></>}
        </List>
        <List<Track> p={`${p}.tracks`} label="Najpopularniejsze utwory" add="Dodaj utwór" title={(x) => x.title} make={() => ({ uid: uid(), title: '', album: '', duration: 0, href: '' })}>
          {(q) => <><Text p={`${q}.title`} label="Tytuł" /><Text p={`${q}.album`} label="Album" /><Time p={`${q}.duration`} label="Czas trwania" /><Text p={`${q}.href`} label="Adres w Spotify" /></>}
        </List>
        <Heads p={p} /><Text p={`${p}.eh`} label="Drugi nagłówek" /><Text p={`${p}.es`} label="Drugi nagłówek, część kursywą" /><Text p={`${p}.note`} label="Opis" multi /><Text p={`${p}.url`} label="Adres profilu w Spotify" />
      </>
    );
    case 'stages': return (
      <>
        <List<StageSection['rows'][number]> p={`${p}.rows`} label="Sale koncertowe" add="Dodaj miejsce" title={(x) => x.name.pl} make={() => ({ uid: uid(), name: LL(), city: LL() })}>{(q) => <><Text p={`${q}.name`} label="Nazwa" /><Text p={`${q}.city`} label="Miasto" /></>}</List>
        <List<StageSection['abroad'][number]> p={`${p}.abroad`} label="Za granicą" add="Dodaj kraj" title={(x) => x.name.pl} make={() => ({ uid: uid(), name: LL() })}>{(q) => <Text p={`${q}.name`} label="Kraj" />}</List>
        <Text p={`${p}.edu`} label="Edukacja" multi /><PicField p={`${p}.photo`} optional /><Heads p={p} />
      </>
    );
    case 'media': return (
      <>
        <h3>Galeria zdjęć</h3>
        <GalleryList p={`${p}.gal.items`} label="Zdjęcia" add="Dodaj zdjęcia" />
        <Choice p={`${p}.gal.speed`} label="Szybkość przesuwania" opts={[['slow', 'Wolno'], ['normal', 'Średnio'], ['fast', 'Szybko']]} />
        <Text p={`${p}.gal.h`} label="Nagłówek galerii" /><Text p={`${p}.gal.s`} label="Nagłówek galerii, część kursywą" />
        <Switch on={s.gal.on} set={(v) => set(`${p}.gal.on`, v)} label="Pokaż galerię" />
        <h3>Audycja lub wywiad</h3>
        <Heads p={p} /><Text p={`${p}.sub`} label="Podpis pod nagłówkiem" /><ClipFields p={`${p}.clip`} /><Text p={`${p}.who`} label="Jasna karta: podpis" /><Text p={`${p}.text`} label="Jasna karta: tekst" multi />
      </>
    );
    case 'awards': return (
      <>
        <List<AwardSection['rows'][number]> p={`${p}.rows`} label="Nagrody" add="Dodaj nagrodę" top title={(x) => [x.prize.pl, x.event.pl].filter(Boolean).join(' — ')} make={() => ({ uid: uid(), prize: LL(), event: LL(), place: LL() })}>
          {(q) => <><Text p={`${q}.prize`} label="Nagroda" ph="np. I miejsce" /><Text p={`${q}.event`} label="Konkurs" multi /><Text p={`${q}.place`} label="Miejscowość" /></>}
        </List>
        <PicField p={`${p}.photo`} optional /><Heads p={p} />
      </>
    );
    case 'about': return (
      <>
        <Rich p={`${p}.bio`} label="Życiorys" /><Heads p={p} />
        <h3>Rekomendacje i opinie</h3>
        <Switch on={s.opOn} set={(v) => set(`${p}.opOn`, v)} label="Pokaż opinie" />
        <List<AboutSection['opinions'][number]> p={`${p}.opinions`} label="Opinie" add="Dodaj opinię" title={(x) => x.author || x.text.pl.slice(0, 40)} make={() => ({ uid: uid(), text: LL(), author: '', role: LL() })}>
          {(q) => <><Text p={`${q}.text`} label="Treść opinii" multi /><Text p={`${q}.author`} label="Autor" /><Text p={`${q}.role`} label="Kim jest autor" /></>}
        </List>
        <Text p={`${p}.oh`} label="Nagłówek opinii" /><Text p={`${p}.os`} label="Nagłówek opinii, część kursywą" />
      </>
    );
    case 'custom': return (
      <>
        <Heads p={p} menu={!p.startsWith('pages')} />
        <Rich p={`${p}.text`} label="Tekst" />
        <Choice p={`${p}.layout`} label="Zdjęcia" opts={[['text', 'Pod tekstem'], ['left', 'Po lewej'], ['right', 'Po prawej']]} />
        <GalleryList p={`${p}.pics`} label="Zdjęcia" add="Dodaj zdjęcia" />
        <Clips p={`${p}.clips`} label="Filmy" />
        <h3>Przycisk</h3><Text p={`${p}.btn`} label="Napis na przycisku" hint="Puste pole ukrywa przycisk." /><Text p={`${p}.url`} label="Dokąd prowadzi" ph="https://…" />
      </>
    );
  }
}
export function PageForm({ p }: { p: string }) {
  const { data } = useStore();
  const pg = get(data, p) as SubPage;
  return (
    <>
      <Text p={`${p}.title`} label="Tytuł strony" /><Text p={`${p}.lead`} label="Wstęp pod tytułem" multi />
      <Switch on={pg.on} set={(v) => set(`${p}.on`, v)} label="Strona widoczna" /><Switch on={pg.menu} set={(v) => set(`${p}.menu`, v)} label="Pokaż w menu" />
      <Text p={`${p}.desc`} label="Opis dla Google" multi hint="Jedno lub dwa zdania, do 160 znaków." />
      <p className="note">Adres: erykploplis.com/{pg.slug}/</p>
    </>
  );
}

export default function Editor({ start }: { start: string }) {
  const st = useStore();
  const { data, media, lang } = st;
  const pi = /^pages\.(\d+)/.exec(start)?.[1];
  const [page, setPage] = useState(pi ? data.pages[Number(pi)]?.uid ?? '' : '');
  const [sel, setSel] = useState(start && start !== 'list' ? targetOf(start) : '');
  const [hot, setHot] = useState(''); // dokładna ścieżka klikniętego elementu
  const [mobile, setMobile] = useState(innerWidth <= 900), [view, setView] = useState<'form' | 'prev'>('form');
  const [adding, setAdding] = useState(false), [del, setDel] = useState<number | null>(null), [name, setName] = useState('');
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null), pane = useRef<HTMLDivElement>(null), form = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(0), [box, setBox] = useState({ w: 0, h: 0 });

  const pIdx = data.pages.findIndex((x) => x.uid === page);
  const base = page ? `pages.${pIdx}.blocks` : 'sections';
  const list: Section[] = page ? data.pages[pIdx]?.blocks ?? [] : data.sections;

  useEffect(() => { if (page && pIdx < 0) { setPage(''); setSel(''); } }, [page, pIdx]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(pane.current!);
    return () => ro.disconnect();
  }, []);
  const msg = (m: ToPreview) => frame.current?.contentWindow?.postMessage(m, location.origin);
  useEffect(() => { if (ready) msg({ t: 'state', data, assets: toAssets(media), lang, page: page || undefined, sel }); }, [ready, data, media, lang, page, sel]);
  useEffect(() => { if (ready && sel) { const t = setTimeout(() => msg({ t: 'scroll', sel }), 150); return () => clearTimeout(t); } }, [ready, page, mobile]);
  useEffect(() => {
    const f = (e: MessageEvent<FromPreview>) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data;
      if (m.t === 'ready') setReady((n) => n + 1);
      else if (m.t === 'text') setText(m.path, m.value);
      else if (m.t === 'key') { if (m.key === 'undo') undo(); else redo(); }
      else if (m.t === 'select' && !m.path.startsWith('music')) {
        const t = m.path === 'alias' ? 'hero' : targetOf(m.path);
        // klik w pozycję menu strony głównej na podstronie nie zmienia edytowanej strony
        if (page && t.startsWith('sections')) return;
        setSel(t); setHot(m.path);
      }
    };
    addEventListener('message', f);
    return () => removeEventListener('message', f);
  }, [page]);
  // po kliknięciu w podglądzie: przewiń formularz do właściwego pola i je podświetl
  useEffect(() => {
    if (!hot) return;
    dispatchEvent(new CustomEvent('adm:focus', { detail: hot }));
    const t = setTimeout(() => {
      let q = hot;
      while (q.includes('.') || q) {
        const el = form.current?.querySelector<HTMLElement>(`[data-p="${CSS.escape(q)}"]`);
        if (el) {
          const d = el.closest('details'); if (d) d.open = true;
          el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          const w = el.closest('.f') ?? el; w.classList.add('is-hot'); setTimeout(() => w.classList.remove('is-hot'), 1400);
          break;
        }
        if (!q.includes('.')) break;
        q = q.slice(0, q.lastIndexOf('.'));
      }
    }, 60);
    setHot('');
    return () => { void t; };
  }, [hot]);

  const go = (t: string) => { setSel(t); if (t) msg({ t: 'scroll', sel: t }); form.current?.scrollTo(0, 0); };
  const move = (a: number, b: number) => { if (b < 0 || b >= list.length || a === b) return; const c = [...list]; c.splice(b, 0, ...c.splice(a, 1)); set(base, c); };
  const fw = mobile ? 390 : 1440, scale = box.w ? Math.min(1, (box.w - (mobile ? 40 : 0)) / fw, mobile ? box.h / 700 : 9) : 1;
  const label = (s: Section) => s.nav.pl || s.h.pl || TYPE[s.type];
  const cur = sel.startsWith(base + '.') ? (get(data, sel) as Section) : null;
  const title = sel === 'hero' ? 'Początek strony' : sel === 'contact' ? 'Kontakt' : /^pages\.\d+$/.test(sel) ? 'Ustawienia strony' : cur ? label(cur) : '';

  return (
    <div className={`ed ed--${view}`}>
      <div className="ed__f" ref={form}>
        {!sel ? (
          <>
            <div className="f"><label htmlFor="pg">Edytujesz stronę</label>
              <select id="pg" className="in" value={page} onChange={(e) => setPage(e.target.value)}><option value="">Strona główna</option>{data.pages.map((x) => <option key={x.uid} value={x.uid}>{x.title.pl || 'Bez tytułu'}</option>)}</select></div>
            <p className="note">Wybierz dział z listy albo kliknij go w podglądzie.</p>
            <ul className="secs">
              <li><button type="button" className="secs__t" onClick={() => go(page ? `pages.${pIdx}` : 'hero')}>{page ? 'Tytuł i ustawienia strony' : 'Początek strony'}</button></li>
              {list.map((s, i) => (
                <li key={s.uid} className={`${s.on ? '' : 'is-off'}${drag?.to === i && drag.from !== i ? (drag.from < i ? ' is-after' : ' is-before') : ''}`}
                  onDragOver={(e) => { if (drag) { e.preventDefault(); if (drag.to !== i) setDrag({ ...drag, to: i }); } }} onDrop={(e) => { if (drag) { e.preventDefault(); move(drag.from, i); setDrag(null); } }}>
                  <span className="ls__g" draggable title="Przeciągnij, aby zmienić kolejność" onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.uid); setDrag({ from: i, to: i }); }} onDragEnd={() => setDrag(null)}><I n="grip" s={18} /></span>
                  <button type="button" className="secs__t" onClick={() => go(`${base}.${i}`)}>{label(s)}<small>{s.on ? TYPE[s.type] : 'Ukryty na stronie'}</small></button>
                  <button type="button" className="ic" disabled={!i} onClick={() => move(i, i - 1)} aria-label={`${label(s)}: wyżej`}><I n="up" s={18} /></button>
                  <button type="button" className="ic" disabled={i === list.length - 1} onClick={() => move(i, i + 1)} aria-label={`${label(s)}: niżej`}><I n="down" s={18} /></button>
                  <button type="button" className="ic" onClick={() => set(`${base}.${i}.on`, !s.on)} aria-label={s.on ? `${label(s)}: ukryj` : `${label(s)}: pokaż`} title={s.on ? 'Ukryj dział' : 'Pokaż dział'}><I n={s.on ? 'eye' : 'off'} s={18} /></button>
                  {s.type === 'custom' && <button type="button" className="ic ic--bad" onClick={() => setDel(i)} aria-label={`${label(s)}: usuń`}><I n="trash" s={18} /></button>}
                </li>
              ))}
              <li><button type="button" className="secs__t" onClick={() => go('contact')}>Kontakt</button></li>
            </ul>
            <button type="button" className="b b--add" onClick={() => { setName(''); setAdding(true); }}><I n="plus" s={18} />Dodaj dział</button>
          </>
        ) : (
          <>
            <button type="button" className="back" onClick={() => setSel('')}><I n="left" s={18} />Wszystkie działy</button>
            <h2>{title}</h2>
            {cur && !cur.on && <p className="warnbox">Ten dział jest ukryty. Goście go nie widzą. <button type="button" onClick={() => set(`${sel}.on`, true)}>Pokaż dział</button></p>}
            <Form key={sel} p={sel} />
          </>
        )}
      </div>
      <div className="ed__p">
        <div className="ed__bar">
          <div className="seg seg--s" role="group" aria-label="Język treści">{(['pl', 'en'] as const).map((l) => <button type="button" key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'pl' ? 'Polski' : 'English'}</button>)}</div>
          <div className="seg seg--s" role="group" aria-label="Podgląd"><button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}><I n="desk" s={18} />Komputer</button><button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}><I n="phone" s={18} />Telefon</button></div>
        </div>
        <div className="ed__v" ref={pane}>
          <iframe ref={frame} title="Podgląd strony" src="/admin/preview/" style={{ width: fw, height: box.h / scale, transform: `scale(${scale})`, left: Math.max(0, (box.w - fw * scale) / 2) }} />
        </div>
      </div>
      <button type="button" className="ed__sw b b--on" onClick={() => setView(view === 'form' ? 'prev' : 'form')}>{view === 'form' ? 'Pokaż podgląd' : 'Wróć do edycji'}</button>
      {adding && (
        <Modal title="Nowy dział" onClose={() => setAdding(false)}>
          <form onSubmit={(e) => { e.preventDefault(); const s = newCustom(name.trim()); set(base, [...list, s]); setAdding(false); setSel(`${base}.${list.length}`); setTimeout(() => msg({ t: 'scroll', sel: `${base}.${list.length}` }), 200); }}>
            <div className="f"><label htmlFor="nn">Nazwa działu</label><input id="nn" className="in" autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="np. Aktualności" /><small>W dziale umieścisz tekst, zdjęcia, filmy i przycisk.</small></div>
            <footer><button type="button" className="b" onClick={() => setAdding(false)}>Anuluj</button><button className="b b--on">Dodaj dział</button></footer>
          </form>
        </Modal>
      )}
      {del !== null && <Confirm title="Usunąć dział?" danger yes="Usuń dział" onClose={() => setDel(null)} onYes={() => set(base, list.filter((_, i) => i !== del))} text={<p>„{label(list[del])}” zniknie razem z tekstem. Zdjęcia zostaną w bibliotece. Jeśli chcesz tylko schować dział, użyj ikony oka.</p>} />}
    </div>
  );
}
const setLang = (lang: 'pl' | 'en') => put({ lang });
