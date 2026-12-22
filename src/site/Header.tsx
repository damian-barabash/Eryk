import logo from '../data/logo.json';
import { home, pad } from './ui';
import { useC } from './ctx';

export function LogoSymbol() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <symbol id="ep-logo" viewBox={logo.viewBox}>{logo.glyphs.map((d, i) => <path key={i} d={d} />)}</symbol>
    </svg>
  );
}
const [, , LW, LH] = logo.viewBox.split(' ').map(Number);
export const Logo = ({ cls = '' }: { cls?: string }) => (
  <svg className={`logo ${cls}`} viewBox={`0 0 ${LW} ${LH}`} role="img" aria-label="Eryk Ploplis" fill="currentColor"><use href="#ep-logo" /></svg>
);

/** Pozycje menu: działy, podstrony, na końcu kontakt. */
export function useLinks() {
  const { data, tx, sub, lang, e } = useC();
  const base = sub ? home(lang) : '';
  return [
    ...data.sections.map((s, i) => ({ s, i })).filter(({ s }) => s.on && s.menu).map(({ s, i }) => ({ href: `${base}#${s.uid}`, label: tx(s.nav), cta: false, e: e(`sections.${i}.nav`) })),
    ...data.pages.map((p, i) => ({ p, i })).filter(({ p }) => p.on && p.menu).map(({ p, i }) => ({ href: `${home(lang)}${p.slug}/`, label: tx(p.title), cta: false, e: e(`pages.${i}.title`) })),
    { href: `#kontakt`, label: tx(data.contact.nav), cta: true, e: e('contact.nav') },
  ];
}

export function Header() {
  const { data, assets, ui, lang, sub, alt, e } = useC();
  const links = useLinks();
  const other = lang === 'pl' ? 'en' : 'pl';
  const song = data.music.on ? assets[data.music.file] : undefined;
  // pełny pasek mieści ok. siedmiu krótkich nazw; przy dłuższym menu zostaje przycisk „Menu”
  const many = links.length > 8 || links.reduce((n, l) => n + l.label.length + 3, 0) > 84;
  return (
    <>
      <header className={`hdr${many ? ' hdr--many' : ''}`} id="hdr">
        <a href={sub ? home(lang) : '#top'} className="hdr__brand" aria-label={ui.home}>
          <span className="hdr__logo"><Logo /></span>
          {data.alias && <span className="hdr__alias" aria-hidden="true"><span className="hdr__slash">/</span><span {...e('alias')}>{data.alias}</span></span>}
        </a>
        <nav className="hdr__nav lbl" aria-label={ui.mainNav}>
          {links.map((l) => <a key={l.href} href={l.href} className={l.cta ? 'is-cta' : undefined} {...l.e}>{l.label}</a>)}
        </nav>
        <div className="hdr__right">
          {song && (
            <button className="snd lbl" id="snd" type="button" aria-pressed="false" title={ui.sndOn}
              data-on={ui.sndOn} data-off={ui.sndOff} data-tracks={JSON.stringify([{ title: data.music.title, src: song.src }])} {...e('music')}>
              <span className="snd__bars" aria-hidden="true"><i /><i /><i /><i /></span>
              <span className="snd__txt"><span className="snd__k">{data.alias}</span> <span className="snd__t">{data.music.title}</span></span>
              <span className="sr">{ui.snd}</span>
            </button>
          )}
          <div className="lang lbl" role="group" aria-label={ui.language}>
            <a href={alt.pl} hrefLang="pl" lang="pl" aria-current={lang === 'pl' ? 'true' : undefined}>PL</a>
            <span aria-hidden="true">/</span>
            <a href={alt.en} hrefLang="en" lang="en" aria-current={lang === 'en' ? 'true' : undefined}>EN</a>
          </div>
          <button className="hdr__burger lbl" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu">
            <span className="hdr__burger-open">{ui.menu}</span><span className="hdr__burger-close">{ui.close}</span>
          </button>
        </div>
      </header>
      <div className="menu" id="menu" hidden>
        <nav aria-label={ui.menu}>
          <ol>
            {links.map((l, i) => <li key={l.href} style={{ ['--i' as string]: i }}><a href={l.href}><span className="lbl">{pad(i + 1)}</span>{l.label}</a></li>)}
          </ol>
        </nav>
        <p className="menu__foot lbl"><a href={alt[other]} hrefLang={other}>{ui.other}</a></p>
      </div>
    </>
  );
}
