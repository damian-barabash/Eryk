// Cała strona jako zwykłe komponenty React: Astro renderuje je do statycznego HTML,
// a edytor w panelu pokazuje na żywo dokładnie to samo.
import type { Assets, Lang, SiteData } from '../content/types';
import { Provider, useC } from './ctx';
import { Header, LogoSymbol } from './Header';
import { Contact, Hero, SectionView } from './Sections';
import { home } from './ui';

export type SiteProps = { data: SiteData; assets: Assets; lang: Lang; page?: string; edit?: boolean };

function PageHead({ i }: { i: number }) {
  const { data, tx, raw, e } = useC();
  const pg = data.pages[i];
  return (
    <header className="pg" id="top" {...e(`pages.${i}`)}>
      <h1 className="display" data-in="" {...e(`pages.${i}.title`)}>{tx(pg.title)}</h1>
      {raw(pg.lead) && <p className="pg__lead" data-in="" {...e(`pages.${i}.lead`)}>{tx(pg.lead)}</p>}
    </header>
  );
}

export default function Site({ data, assets, lang, page, edit = false }: SiteProps) {
  const pi = page ? data.pages.findIndex((x) => x.uid === page) : -1;
  const sub = pi >= 0;
  const tail = sub ? `${data.pages[pi].slug}/` : '';
  const alt = { pl: home('pl') + tail, en: home('en') + tail };
  let n = 0;
  const list = sub ? data.pages[pi].blocks : data.sections;
  const base = sub ? `pages.${pi}.blocks` : 'sections';
  return (
    <Provider value={{ data, assets, lang, edit, sub, alt }}>
      <LogoSymbol />
      <Header />
      <main id="main">
        {sub ? <PageHead i={pi} /> : <Hero />}
        {list.map((s, i) => (s.on ? <SectionView key={s.uid} s={s} p={`${base}.${i}`} n={sub ? 0 : ++n} /> : null))}
      </main>
      <Contact n={(sub ? data.sections.filter((s) => s.on).length : n) + 1} />
    </Provider>
  );
}
