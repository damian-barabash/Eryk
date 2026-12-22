import { siFacebook, siInstagram, siSpotify, siTidal, siYoutube } from 'simple-icons';
import type { AboutSection, AwardSection, Clip, CustomSection, EiricSection, MediaSection, RecSection, Section, StageSection } from '../content/types';
import { Img, nb, paras, rich, useC } from './ctx';
import { Logo } from './Header';
import Player, { type Item, type PlayerProps } from './Player';
import { mmss, pad } from './ui';

type P<T> = { s: T; p: string; n: number };

/** Film da się pokazać: ma id z YouTube albo plik, który istnieje. */
export function useItems(clips: Clip[]): Item[] {
  const { assets, raw } = useC();
  return clips.filter((v) => (v.kind === 'yt' ? v.yt : assets[v.file])).map((v) => {
    const a = assets[v.poster.id];
    return {
      key: v.uid, yt: v.kind === 'yt' ? v.yt : '', src: v.kind === 'file' ? assets[v.file].src : '', composer: v.composer, work: raw(v.work),
      duration: v.duration, start: v.start, img: a ? { src: a.src, srcset: a.srcset, w: a.w, h: a.h, bw: v.poster.bw } : null,
    };
  });
}
/** Statyczny HTML odtwarzacza; src/scripts/players.ts ożywia go w przeglądarce. */
function Island(props: PlayerProps) {
  if (!props.items.length) return null;
  return <div data-player={JSON.stringify(props)}><Player {...props} /></div>;
}

function Kick({ s, p, n, right }: P<Section> & { right?: boolean }) {
  const { tx } = useC();
  return <p className={`side-label${right ? ' side-label--r' : ''} lbl`} aria-hidden="true">{`${pad(n)} — ${tx(s.kick)}`}</p>;
}
function Head({ s, p, n }: P<Section>) {
  const { tx, e } = useC();
  return (
    <>
      <p className="kicker lbl" data-in="">{`${pad(n)} — `}<span {...e(`${p}.kick`)}>{tx(s.kick)}</span></p>
      <h2 className="display" id={`${s.uid}-title`} data-in="">
        <span {...e(`${p}.h`)}>{tx(s.h)}</span>{' '}{tx(s.s) && <em className="accent" {...e(`${p}.s`)}>{tx(s.s)}</em>}
      </h2>
    </>
  );
}

function Recordings({ s, p, n }: P<RecSection>) {
  const { tx, e, ui, lang } = useC();
  return (
    <section className="rec section" id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      <Kick s={s} p={p} n={n} />
      <header className="sec-head">
        <Head s={s} p={p} n={n} />
        {tx(s.note) && <p className="sec-note" data-in="" {...e(`${p}.note`)}>{tx(s.note)}</p>}
      </header>
      <div {...e(`${p}.items`)}><Island items={useItems(s.items)} variant="list" t={ui.player} lang={lang} /></div>
    </section>
  );
}

const Sp = () => <svg className="eir__sp" viewBox="0 0 24 24" aria-hidden="true"><path d={siSpotify.path} /></svg>;
function Eiric({ s, p, n }: P<EiricSection>) {
  const { tx, e, ui } = useC();
  return (
    <section className="wrk section" id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      <Kick s={s} p={p} n={n} right />
      <header className="sec-head"><Head s={s} p={p} n={n} /></header>
      <div className="eir">
        <header className="eir__head">
          <h3 className="eir__title" data-in=""><span {...e(`${p}.eh`)}>{tx(s.eh)}</span>{' '}<em className="accent" {...e(`${p}.es`)}>{tx(s.es)}</em></h3>
          <p className="sec-note eir__note" data-in="" {...e(`${p}.note`)}>{tx(s.note)}</p>
          {s.url && <a className="pill eir__open" href={s.url} target="_blank" rel="noopener" data-in=""><Sp />{`${ui.open} ↗`}</a>}
        </header>
        <div className="eir__body">
          {s.releases.length > 0 && (
            <section className="eir__rel" aria-label={ui.releases} {...e(`${p}.releases`)}>
              <p className="lbl eir__label">{ui.releases}</p>
              <ul className="eir__grid">
                {s.releases.map((r, i) => (
                  <li key={r.uid} data-in="" {...e(`${p}.releases.${i}`)}>
                    <a className="eir__card" href={r.href || s.url} target="_blank" rel="noopener" aria-label={`${r.title} — ${ui[r.type]} ${r.year}, ${ui.listenSp}`}>
                      <span className="eir__cover">
                        <Img pic={r.cover} sizes="(min-width: 900px) 14vw, 42vw" decorative />
                        <span className="eir__play" aria-hidden="true"><Sp /></span>
                      </span>
                      <span className="eir__name">{r.title}</span>
                      <span className="eir__meta lbl">{[ui[r.type], r.year].filter(Boolean).join(' · ')}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {s.tracks.length > 0 && (
            <section className="eir__top" aria-label={ui.top} {...e(`${p}.tracks`)}>
              <p className="lbl eir__label">{ui.top}</p>
              <ol className="eir__list">
                {s.tracks.map((x, i) => (
                  <li key={x.uid} {...e(`${p}.tracks.${i}`)}>
                    <a className="eir__row" href={x.href || s.url} target="_blank" rel="noopener">
                      <span className="eir__n lbl">{pad(i + 1)}</span>
                      <span className="eir__t"><span className="eir__w">{x.title}</span><span className="eir__a lbl">{['EIRIC', x.album].filter(Boolean).join(' · ')}</span></span>
                      <span className="eir__d lbl">{x.duration ? mmss(x.duration) : ''}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}

function Stages({ s, p, n }: P<StageSection>) {
  const { tx, e, ui, assets, edit } = useC();
  const pic = assets[s.photo.id] || edit;
  return (
    <section className="stg section" id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      <Kick s={s} p={p} n={n} />
      <div className={pic ? 'stg__grid' : undefined}>
        {pic && <div className="stg__pics"><figure className="stg__wide" data-in="img" {...e(`${p}.photo`)}><Img pic={s.photo} sizes="(min-width: 900px) 48vw, 100vw" /></figure></div>}
        <div className="stg__text">
          <Head s={s} p={p} n={n} />
          <ol className="rows" {...e(`${p}.rows`)}>
            {s.rows.map((r, i) => (
              <li className="row" key={r.uid} data-in="">
                <span className="row__n lbl">{pad(i + 1)}</span>
                <span className="row__main" {...e(`${p}.rows.${i}.name`)}>{tx(r.name)}</span>
                <span className="row__side lbl" {...e(`${p}.rows.${i}.city`)}>{tx(r.city)}</span>
              </li>
            ))}
          </ol>
          {s.abroad.length > 0 && (
            <div className="abroad" data-in="" {...e(`${p}.abroad`)}>
              <p className="lbl abroad__label">{ui.abroad}</p>
              <ul className="abroad__list">{s.abroad.map((x, i) => <li key={x.uid}><span {...e(`${p}.abroad.${i}.name`)}>{tx(x.name)}</span></li>)}</ul>
            </div>
          )}
          {tx(s.edu) && <p className="edu" data-in=""><span className="lbl">{ui.edu}</span><span {...e(`${p}.edu`)}>{tx(s.edu)}</span></p>}
        </div>
      </div>
    </section>
  );
}

const SPEED = { slow: 34, normal: 60, fast: 95 };
function Gallery({ g, p }: { g: MediaSection['gal']; p: string }) {
  const { tx, raw, e, ui, assets, edit } = useC();
  const pics = g.items.filter((x) => assets[x.id]);
  if (!g.on || (!pics.length && !edit)) return null;
  // przy małej liczbie zdjęć pasek powtarza je, żeby wypełnić szeroki ekran
  const times = pics.length ? Math.max(1, Math.ceil(7 / pics.length)) : 0;
  const set = Array.from({ length: times }, () => pics).flat();
  return (
    <div className="gal" id="galeria" role="region" aria-labelledby="gal-title" {...e(p)}>
      <header className="gal__head">
        <h3 className="gal__title" id="gal-title" data-in=""><span {...e(`${p}.h`)}>{tx(g.h)}</span>{' '}<em className="accent" {...e(`${p}.s`)}>{tx(g.s)}</em></h3>
        <button className="gal__toggle lbl" type="button" data-stop={ui.stop} data-play={ui.move} hidden>{ui.stop}</button>
      </header>
      <div className="gal__strip" data-gallery={SPEED[g.speed]}>
        {/* druga kopia tylko dla ciągłości przesuwania — ukryta przed czytnikami i klawiaturą */}
        {(edit ? [false] : [false, true]).map((copy) => (
          <ul className="gal__set" key={String(copy)} aria-hidden={copy ? 'true' : undefined}>
            {set.map((x, i) => {
              const a = assets[x.id], rep = copy || i >= pics.length;
              return (
                <li key={i} aria-hidden={rep && !copy ? 'true' : undefined} {...e(`${p}.items.${i % pics.length}`)}>
                  <button type="button" className="gal__item" data-full={a.full} data-w={a.w} data-h={a.h} data-alt={raw(x.alt)} data-bw={x.bw ? '1' : undefined}
                    aria-label={`${ui.zoom}: ${raw(x.alt)}`} tabIndex={rep ? -1 : undefined}>
                    <Img pic={x} sizes="(min-width: 900px) 460px, 70vw" decorative={rep} />
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
      <dialog className="gal__box" aria-label={raw(g.h)}><img alt="" /><button className="gal__close lbl" type="button">{ui.close}</button></dialog>
    </div>
  );
}

function Media({ s, p, n }: P<MediaSection>) {
  const { tx, e, ui, lang } = useC();
  const items = useItems([s.clip]);
  return (
    <section className="med section" id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      <Kick s={s} p={p} n={n} />
      <header className="med__head">
        <Head s={s} p={p} n={n} />
        <p className="med__sub lbl" data-in="" {...e(`${p}.sub`)}>{tx(s.sub)}</p>
        <span className="vline" data-in="line" aria-hidden="true" />
      </header>
      <div className="med__body">
        <div className="med__player" data-in="" {...e(`${p}.clip`)}><Island items={items} variant="single" t={ui.player} lang={lang} /></div>
        <div className="med__card" data-in="">
          <p className="lbl med__date" {...e(`${p}.who`)}>{tx(s.who)}</p>
          <p className="med__text" {...e(`${p}.text`)}>{tx(s.text)}</p>
          {s.clip.kind === 'yt' && s.clip.yt && <a className="tag lbl" href={`https://www.youtube.com/watch?v=${s.clip.yt}&t=${s.clip.start}`} target="_blank" rel="noopener">YouTube ↗</a>}
        </div>
      </div>
      <Gallery g={s.gal} p={`${p}.gal`} />
    </section>
  );
}

function Awards({ s, p, n }: P<AwardSection>) {
  const { tx, e, assets, edit } = useC();
  return (
    <section className="awd section" id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      <Kick s={s} p={p} n={n} />
      <div className="awd__in">
        {['tl', 'tr', 'bl', 'br'].map((k) => <span key={k} className={`awd__cm awd__cm--${k}`} aria-hidden="true" />)}
        <span className="awd__staff" aria-hidden="true" data-in="line"><i /><i /><i /><i /><i /></span>
        <header className="awd__head">
          <Head s={s} p={p} n={n} />
          {(assets[s.photo.id] || edit) && <figure className="awd__pic" data-in="img" {...e(`${p}.photo`)}><Img pic={s.photo} sizes="(min-width: 900px) 24vw, 60vw" /></figure>}
        </header>
        <ol className="rows rows--awd" {...e(`${p}.rows`)}>
          {s.rows.map((a, i) => (
            <li className="row row--award" key={a.uid} data-in="">
              <span className="row__n lbl">{pad(i + 1)}</span>
              <span className="row__main" {...e(`${p}.rows.${i}.prize`)}>{tx(a.prize)}</span>
              <span className="row__desc"><span {...e(`${p}.rows.${i}.event`)}>{tx(a.event)}</span>{tx(a.place) && <span className="lbl">{' · '}<span {...e(`${p}.rows.${i}.place`)}>{tx(a.place)}</span></span>}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function About({ s, p, n }: P<AboutSection>) {
  const { tx, e, ui } = useC();
  return (
    <section className="abt section" id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      <Kick s={s} p={p} n={n} />
      <div className="abt__grid">
        <header className="abt__head"><Head s={s} p={p} n={n} /></header>
        <div className="abt__bio" {...e(`${p}.bio`)}>{paras(tx(s.bio)).map((x, i) => <p key={i} data-in="">{rich(x)}</p>)}</div>
      </div>
      {s.opOn && (
        <div className="abt__grid abt__op" id="opinie" {...e(`${p}.opinions`)}>
          <h3 className="abt__h3" data-in=""><span {...e(`${p}.oh`)}>{tx(s.oh)}</span>{' '}<em className="accent" {...e(`${p}.os`)}>{tx(s.os)}</em></h3>
          {s.opinions.length === 0
            ? <p className="abt__empty" data-in="">{ui.noOpinions}</p>
            : (
              <ul className="abt__quotes">
                {s.opinions.map((o, i) => (
                  <li key={o.uid} data-in="">
                    <blockquote {...e(`${p}.opinions.${i}.text`)}>{tx(o.text)}</blockquote>
                    <p className="lbl">{[o.author, tx(o.role)].filter(Boolean).join(' · ')}</p>
                  </li>
                ))}
              </ul>
            )}
        </div>
      )}
    </section>
  );
}

/** Dział dodany w panelu: nagłówek, tekst, zdjęcia, filmy, przycisk. */
function Custom({ s, p, n }: P<CustomSection>) {
  const { tx, raw, e, ui, lang, assets, edit } = useC();
  const items = useItems(s.clips);
  const pics = s.pics.map((x, i) => ({ x, i })).filter(({ x }) => assets[x.id] || edit);
  const side = s.layout !== 'text' && pics.length > 0;
  const photos = pics.length > 0 && (
    <div className={`cst__pics${pics.length > 1 ? ' cst__pics--many' : ''}`} {...e(`${p}.pics`)}>
      {pics.map(({ x, i }) => <figure key={x.uid} data-in="img" {...e(`${p}.pics.${i}`)}><Img pic={x} sizes={side || pics.length > 1 ? '(min-width: 900px) 46vw, 92vw' : '92vw'} /></figure>)}
    </div>
  );
  const ext = /^https?:/.test(s.url);
  return (
    <section className={`cst section cst--${side ? s.layout : 'text'}`} id={s.uid} aria-labelledby={`${s.uid}-title`} {...e(p)}>
      {n > 0 && <Kick s={s} p={p} n={n} />}
      <div className="cst__grid">
        {side && photos}
        <div className="cst__body">
          {n > 0 ? <Head s={s} p={p} n={n} /> : (raw(s.h) || edit) && (
            <h2 className="display" id={`${s.uid}-title`} data-in=""><span {...e(`${p}.h`)}>{tx(s.h)}</span>{' '}{tx(s.s) && <em className="accent" {...e(`${p}.s`)}>{tx(s.s)}</em>}</h2>
          )}
          <div className="cst__text" {...e(`${p}.text`)}>{paras(tx(s.text)).map((x, i) => <p key={i} data-in="">{rich(x)}</p>)}</div>
          {raw(s.btn) && s.url && <a className="pill" href={/^(https?:|mailto:|tel:|\/|#)/.test(s.url) ? s.url : `https://${s.url}`} {...(ext ? { target: '_blank', rel: 'noopener' } : {})} data-in=""><span {...e(`${p}.btn`)}>{tx(s.btn)}</span></a>}
        </div>
      </div>
      {!side && photos}
      {items.length > 0 && <div className="cst__clips" {...e(`${p}.clips`)}><Island items={items} variant={items.length > 1 ? 'list' : 'single'} t={ui.player} lang={lang} /></div>}
    </section>
  );
}

export function SectionView({ s, p, n }: P<Section>) {
  switch (s.type) {
    case 'recordings': return <Recordings s={s} p={p} n={n} />;
    case 'eiric': return <Eiric s={s} p={p} n={n} />;
    case 'stages': return <Stages s={s} p={p} n={n} />;
    case 'media': return <Media s={s} p={p} n={n} />;
    case 'awards': return <Awards s={s} p={p} n={n} />;
    case 'about': return <About s={s} p={p} n={n} />;
    case 'custom': return <Custom s={s} p={p} n={n} />;
  }
}

export function Hero() {
  const { data: { hero: h, sections }, tx, raw, e } = useC();
  const target = sections.find((x) => x.on && x.type === 'recordings') ?? sections.find((x) => x.on);
  return (
    <section className="hero" id="top" aria-labelledby="hero-title" {...e('hero')}>
      <div className="hero__in">
        <h1 className="hero__title" id="hero-title">
          <span aria-hidden="true" {...e('hero.first')}>{h.first}</span>
          <span aria-hidden="true" {...e('hero.last')}>{h.last}</span>
          <span className="sr">{`${h.first} ${h.last} — ${raw(h.role).toLowerCase()}`}</span>
        </h1>
        <div className="hero__pics">
          <figure className="hero__stage" {...e('hero.stage')}><Img pic={h.stage} sizes="(min-width: 900px) 46vw, 92vw" eager high /></figure>
          <figure className="hero__portrait" data-depth="-0.05" {...e('hero.portrait')}><Img pic={h.portrait} sizes="(min-width: 900px) 21vw, 50vw" eager /></figure>
        </div>
        <div className="hero__copy">
          <p className="hero__role" data-in="" {...e('hero.role')}>{tx(h.role)}</p>
          <p className="hero__lead" data-in="" {...e('hero.lead')}>{tx(h.lead)}</p>
          <div className="hero__cta" data-in="">
            {raw(h.cta1) && target && <a className="pill pill--solid" href={`#${target.uid}`}><span {...e('hero.cta1')}>{tx(h.cta1)}</span></a>}
            {raw(h.cta2) && <a className="pill" href="#kontakt"><span {...e('hero.cta2')}>{tx(h.cta2)}</span></a>}
          </div>
        </div>
      </div>
    </section>
  );
}

const SOC = [['youtube', 'YouTube', siYoutube], ['spotify', 'Spotify — EIRIC', siSpotify], ['tidal', 'TIDAL — EIRIC', siTidal], ['instagram', 'Instagram', siInstagram], ['facebook', 'Facebook', siFacebook]] as const;
export function Contact({ n }: { n: number }) {
  const { data: { contact: c, hero }, tx, raw, e, ui } = useC();
  const soc = SOC.filter(([k]) => c[k]);
  return (
    <section className="ctc" id="kontakt" aria-labelledby="ctc-title" {...e('contact')}>
      <p className="giant" aria-hidden="true">{hero.last.toUpperCase()}</p>
      <div className="ctc__in">
        <div className="ctc__seal" data-in="">
          <svg className="ctc__ring" viewBox="0 0 200 200" aria-hidden="true">
            <defs><path id="ring" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" /></defs>
            <text><textPath href="#ring" textLength="512" lengthAdjust="spacing">{ui.ring}</textPath></text>
          </svg>
          <Logo cls="ctc__logo" />
        </div>
        <p className="kicker lbl" data-in="">{`${pad(n)} — `}<span {...e('contact.kick')}>{tx(c.kick)}</span></p>
        <h2 className="display ctc__title" id="ctc-title" data-in="">
          {raw(c.small) && <span className="ctc__small" {...e('contact.small')}>{tx(c.small)}</span>}{' '}
          <span className="ctc__big" {...e('contact.h')}>{tx(c.h)}</span>
        </h2>
        <p className="ctc__text" data-in="" {...e('contact.text')}>{tx(c.text)}</p>
        <dl className="ctc__list" data-in="">
          {c.phone && <div><dt className="lbl">{ui.tel}</dt><dd><a className="ctc__mail" href={`tel:${c.phone.replace(/[^+\d]/g, '')}`} {...e('contact.phone')}>{nb(c.phone).replace(/ /g, '\u00a0')}</a></dd></div>}
          {c.email && <div><dt className="lbl">{ui.mail}</dt><dd><a className="ctc__mail" href={`mailto:${c.email}`} {...e('contact.email')}>{c.email}</a></dd></div>}
        </dl>
        {soc.length > 0 && (
          <ul className="ctc__soc" data-in="">
            {soc.map(([k, label, icon]) => (
              <li key={k}><a className="soc" href={c[k]} target="_blank" rel="noopener" aria-label={label} title={label} {...e(`contact.${k}`)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} /></svg></a></li>
            ))}
          </ul>
        )}
      </div>
      <footer className="foot lbl"><span>{`© ${new Date().getFullYear()} Eryk Ploplis`}</span><a href="#top">{ui.toTop}</a></footer>
    </section>
  );
}
