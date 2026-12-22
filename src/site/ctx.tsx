import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import type { Asset, Assets, L, Lang, Pic, SiteData } from '../content/types';
import { UI } from './ui';

export type C = {
  data: SiteData;
  assets: Assets;
  lang: Lang;
  /** tryb edycji w panelu: elementy dostają data-e (ścieżka pola), puste zdjęcia widać jako ramki */
  edit: boolean;
  /** podstrona: linki menu prowadzą do strony głównej */
  sub: boolean;
  /** wersja PL/EN tej samej strony */
  alt: Record<Lang, string>;
};
const Ctx = createContext<C>(null!);
export const Provider = Ctx.Provider;

/** Polska typografia: jednoliterowe słowa nie zostają na końcu wiersza. */
export const nb = (s: string) => s.replace(/(^|[\s(„])([aiouwzAIOUWZ]) (?=\S)/g, '$1$2\u00a0');

export function useC() {
  const c = useContext(Ctx);
  const raw = (l: L) => (c.lang === 'en' ? l.en.trim() || l.pl : l.pl);
  return {
    ...c,
    ui: UI[c.lang],
    /** tekst w bieżącym języku; brak EN → PL */
    tx: (l: L) => (c.lang === 'pl' ? nb(raw(l)) : raw(l)),
    raw,
    /** atrybut edycji */
    e: (path: string): Record<string, string> => (c.edit ? { 'data-e': path } : {}),
  };
}

const okUrl = (u: string) => (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(u) ? u : '#');
/** Lekki format tekstu: **pogrubienie**, *kursywa*, [tekst](adres). */
export function rich(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((\S+?)\)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    if (m[1]) out.push(<strong key={k++}>{rich(m[1])}</strong>);
    else if (m[2]) out.push(<em key={k++}>{rich(m[2])}</em>);
    else {
      const href = okUrl(m[4]);
      out.push(<a key={k++} href={href} {...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener' } : {})}>{m[3]}</a>);
    }
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}
export const paras = (s: string) => s.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

export function Img({ pic, sizes, eager, high, decorative }: { pic: Pic; sizes: string; eager?: boolean; high?: boolean; decorative?: boolean }) {
  const { assets, edit, raw } = useC();
  const a: Asset | undefined = assets[pic.id];
  if (!a) return edit ? <span className="ph">Kliknij, aby dodać zdjęcie</span> : null;
  const style: CSSProperties | undefined = pic.bw ? { filter: 'grayscale(1)' } : undefined;
  return (
    <picture style={style}>
      {a.srcset && <source type="image/avif" srcSet={a.srcset} sizes={sizes} />}
      <img src={a.src} width={a.w} height={a.h} alt={decorative ? '' : raw(pic.alt)} loading={eager ? 'eager' : 'lazy'}
        decoding="async" {...(high ? { fetchPriority: 'high' as const } : {})} />
    </picture>
  );
}
