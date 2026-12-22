// Model treści strony. Cała strona to jeden dokument JSON: szkic w Supabase → wersja → build.
export type Lang = 'pl' | 'en';
export type L = { pl: string; en: string };
/** Zdjęcie z biblioteki mediów (id) + ustawienia w danym miejscu. */
export type Pic = { id: string; bw: boolean; alt: L };
export type Clip = {
  uid: string;
  kind: 'yt' | 'file';
  yt: string; // id filmu w YouTube
  file: string; // id filmu z biblioteki
  composer: string;
  work: L;
  place: L;
  duration: number; // s
  uploaded: string; // YYYY-MM-DD
  start: number; // s
  poster: Pic;
};
export type Release = { uid: string; title: string; type: 'album' | 'single'; year: string; cover: Pic; href: string };
export type Track = { uid: string; title: string; album: string; duration: number; href: string };

type Base = { uid: string; on: boolean; menu: boolean; nav: L; kick: L; h: L; s: L };
export type RecSection = Base & { type: 'recordings'; note: L; items: Clip[] };
export type EiricSection = Base & { type: 'eiric'; eh: L; es: L; note: L; url: string; releases: Release[]; tracks: Track[] };
export type StageSection = Base & { type: 'stages'; photo: Pic; rows: { uid: string; name: L; city: L }[]; abroad: { uid: string; name: L }[]; edu: L };
export type MediaSection = Base & {
  type: 'media'; sub: L; who: L; text: L; clip: Clip;
  gal: { on: boolean; h: L; s: L; speed: 'slow' | 'normal' | 'fast'; items: (Pic & { uid: string })[] };
};
export type AwardSection = Base & { type: 'awards'; photo: Pic; rows: { uid: string; prize: L; event: L; place: L }[] };
export type AboutSection = Base & { type: 'about'; bio: L; opOn: boolean; oh: L; os: L; opinions: { uid: string; text: L; author: string; role: L }[] };
export type CustomSection = Base & {
  type: 'custom'; layout: 'text' | 'left' | 'right'; text: L;
  pics: (Pic & { uid: string })[]; clips: Clip[]; btn: L; url: string;
};
export type Section = RecSection | EiricSection | StageSection | MediaSection | AwardSection | AboutSection | CustomSection;
export type SubPage = { uid: string; slug: string; on: boolean; menu: boolean; title: L; lead: L; desc: L; blocks: CustomSection[] };

export type SiteData = {
  v: 1;
  seo: { title: L; desc: L };
  alias: string;
  music: { on: boolean; title: string; file: string };
  hero: { first: string; last: string; role: L; lead: L; cta1: L; cta2: L; stage: Pic; portrait: Pic };
  sections: Section[];
  contact: {
    nav: L; kick: L; small: L; h: L; text: L;
    email: string; phone: string; youtube: string; spotify: string; tidal: string; instagram: string; facebook: string;
  };
  pages: SubPage[];
};

/** Plik gotowy do wyświetlenia (na stronie: kopie z /m/, w panelu: adresy z magazynu). */
export type Asset = { kind: 'image' | 'video' | 'audio'; w: number; h: number; duration: number; src: string; srcset: string; full: string };
export type Assets = Record<string, Asset>;
/** Wynik tools/fetch-content.mjs */
export type Published = { id: number; at: string; data: SiteData; assets: Assets };

export const RESERVED = ['en', 'admin', 'm', 'audio', '404', 'version.json', '_astro'];
