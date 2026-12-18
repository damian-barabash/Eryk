// Jedno źródło treści strony (PL + EN). Teksty — z wersji próbnej (eryk2.ratnik.pl) z poprawkami klientki:
// bez „młody”, bez „komponuje od dzieciństwa”; zamiast „O mnie” — nagrania z koncertów.

export type Lang = 'pl' | 'en';
export const LANGS: Lang[] = ['pl', 'en'];
export const BASE_URL = 'https://eryk.barabashflow.pl';
export const path = (lang: Lang) => (lang === 'pl' ? '/' : '/en/');

// Dane od klientki (2026-12-18). Puste pole = element się nie wyświetla.
// Spotify: artysta „EIRIC” (muzyka elektroniczna) — do potwierdzenia przez klientkę.
// TODO: TIDAL (EIRIC), Instagram, Facebook — nie znaleziono w sieci, czekamy na linki.
export const CONTACT = {
  email: 'erykploplis@gmail.com',
  phone: '+48 508 700 777',
  youtube: 'https://www.youtube.com/channel/UCtOLx8HA9gHBCa1Rnx3I97g',
  spotify: 'https://open.spotify.com/artist/6gZ7mmEaEDQ2P2n40kG91T',
  tidal: '',
  instagram: '',
  facebook: '',
};

type L = Record<Lang, string>;

export type VideoDef = {
  id: string;
  composer: string;
  work: L;
  place: L;
  duration: number; // sekundy
  uploaded: string; // YYYY-MM-DD
  poster: string; // klucz zdjęcia w src/assets/photos
  start?: number;
};

const PASJA = { pl: 'Yamaha CFX · Pasja', en: 'Yamaha CFX · Pasja' };
const CONCERT = { pl: 'Koncert', en: 'Concert' };

const VIDEO_DEFS: VideoDef[] = [
  { id: 'zMT0lwV7Go8', composer: 'F. Chopin', work: { pl: 'Etiuda cis-moll op. 10 nr 4', en: 'Étude in C-sharp minor, Op. 10 No. 4' }, place: PASJA, duration: 137, uploaded: '2020-07-11', poster: 'v01' },
  { id: 'DF52j53Bzwk', composer: 'F. Chopin', work: { pl: 'Scherzo cis-moll op. 39', en: 'Scherzo in C-sharp minor, Op. 39' }, place: PASJA, duration: 435, uploaded: '2020-07-31', poster: 'v02' },
  { id: 'LZ0mCfITAeg', composer: 'J. S. Bach', work: { pl: 'Preludium i fuga d-moll', en: 'Prelude and Fugue in D minor' }, place: PASJA, duration: 215, uploaded: '2020-07-25', poster: 'v03' },
  { id: '_vvooDoN1Rk', composer: 'L. van Beethoven', work: { pl: 'Sonata Es-dur op. 81a „Les Adieux”, cz. I', en: 'Sonata in E-flat major, Op. 81a “Les Adieux”, I' }, place: PASJA, duration: 331, uploaded: '2020-07-17', poster: 'v04' },
  { id: 'yQAZpFhQii8', composer: 'M. Ravel', work: { pl: 'Miroirs nr 2 — Oiseaux tristes', en: 'Miroirs No. 2 — Oiseaux tristes' }, place: PASJA, duration: 281, uploaded: '2024-10-18', poster: 'v05' },
  { id: 'auF10DGc8EA', composer: 'G. Bacewicz', work: { pl: 'Etiuda nr 9', en: 'Étude No. 9' }, place: PASJA, duration: 90, uploaded: '2024-10-11', poster: 'v06' },
  { id: 'jU4DSmuvW9g', composer: 'G. Bacewicz', work: { pl: 'Toccata z II Sonaty', en: 'Toccata from Piano Sonata No. 2' }, place: CONCERT, duration: 234, uploaded: '2017-05-28', poster: 'v07' },
  { id: '6Arg3TX39jg', composer: 'G. Bacewicz', work: { pl: 'II Sonata fortepianowa — Maestoso. Agitato', en: 'Piano Sonata No. 2 — Maestoso. Agitato' }, place: CONCERT, duration: 397, uploaded: '2019-05-30', poster: 'v08' },
  { id: 'iNvyDwX6sP4', composer: 'K. Serocki', work: { pl: 'Preludium II', en: 'Prelude No. 2' }, place: { pl: 'Studio S1 Polskiego Radia', en: 'Polish Radio Studio S1' }, duration: 150, uploaded: '2016-04-28', poster: 'v09' },
];

const MEDIA_DEF: VideoDef = {
  id: 'WT1CT5u5QfA',
  composer: 'Polskie Radio RDC',
  work: { pl: '„Co słychać?” — Bartosz Chajdecki i Eryk Ploplis', en: '“Co słychać?” — Bartosz Chajdecki & Eryk Ploplis' },
  place: { pl: 'Nagranie archiwalne', en: 'Archive recording' },
  duration: 5713,
  uploaded: '2025-10-21',
  poster: 'media',
  start: 600,
};

export type Video = Omit<VideoDef, 'work' | 'place'> & { work: string; place: string };
const loc = (v: VideoDef, lang: Lang): Video => ({ ...v, work: v.work[lang], place: v.place[lang] });

const STAGES: { name: L; city: L }[] = [
  { name: { pl: 'Zamek Królewski', en: 'Royal Castle' }, city: { pl: 'Warszawa', en: 'Warsaw' } },
  { name: { pl: 'Studio Koncertowe Polskiego Radia im. Witolda Lutosławskiego', en: 'Witold Lutosławski Polish Radio Concert Studio' }, city: { pl: 'Warszawa', en: 'Warsaw' } },
  { name: { pl: 'Muzeum Fryderyka Chopina', en: 'Fryderyk Chopin Museum' }, city: { pl: 'Warszawa', en: 'Warsaw' } },
  { name: { pl: 'Dom Urodzenia Fryderyka Chopina', en: 'Chopin’s Birthplace' }, city: { pl: 'Żelazowa Wola', en: 'Żelazowa Wola' } },
];

const ABROAD: L[] = [
  { pl: 'Niemcy', en: 'Germany' }, { pl: 'Francja', en: 'France' }, { pl: 'Holandia', en: 'Netherlands' },
  { pl: 'Litwa', en: 'Lithuania' }, { pl: 'Belgia', en: 'Belgium' }, { pl: 'Włochy', en: 'Italy' }, { pl: 'Łotwa', en: 'Latvia' },
];

const AWARDS: { prize: L; event: L; place: L }[] = [
  { prize: { pl: 'Grand Prix', en: 'Grand Prix' }, event: { pl: 'Primavera International Piano Competition', en: 'Primavera International Piano Competition' }, place: { pl: 'Ryga', en: 'Riga' } },
  { prize: { pl: 'II miejsce', en: '2nd Prize' }, event: { pl: 'XXI De Girard International Piano Competition', en: '21st De Girard International Piano Competition' }, place: { pl: '', en: '' } },
  { prize: { pl: 'III miejsce', en: '3rd Prize' }, event: { pl: 'V Międzynarodowy Festiwal im. Apolinarego Szeluty', en: '5th Apolinary Szeluta International Festival' }, place: { pl: 'Słupca', en: 'Słupca' } },
  {
    prize: { pl: 'Wyróżnienia', en: 'Honourable mentions' },
    event: {
      pl: 'I Międzynarodowy Konkurs Chopinowski w Turznie; III Ogólnopolski Pianistyczny Konkurs Muzyki Polskiej',
      en: '1st International Chopin Competition in Turzno; 3rd National Piano Competition of Polish Music',
    },
    place: { pl: 'Skierniewice', en: 'Skierniewice' },
  },
];

const T = {
  pl: {
    htmlLang: 'pl', locale: 'pl_PL',
    title: 'Eryk Ploplis — pianista i kompozytor | Warszawa',
    description: 'Eryk Ploplis — pianista i kompozytor z Warszawy. Nagrania z koncertów: Chopin, Bach, Beethoven, Ravel, Bacewicz, Serocki. Koncerty, recitale i współpraca.',
    role: 'Pianista i kompozytor',
    lead: 'Pianista i kompozytor z Warszawy. Koncertuje w Polsce i za granicą, laureat konkursów pianistycznych. Absolwent Wydziału Instrumentalistyki – fortepianu Uniwersytetu Muzycznego im. Fryderyka Chopina w Warszawie. Obecnie student Wydziału Kompozycji Akademii Muzycznej w Szczecinie. Tworzy muzykę zarówno klasyczną, jak i rozrywkową, w tym głównie elektroniczną, którą komponuje pod pseudonimem Eiric.',
    meta: ['Pianista · Kompozytor', 'Warszawa'],
    nav: ['Nagrania', 'Sceny', 'Media', 'Wyróżnienia', 'Kontakt'],
    menu: 'Menu', close: 'Zamknij', skip: 'Przejdź do nagrań', home: 'Eryk Ploplis — początek strony',
    ctaListen: 'Posłuchaj nagrań', ctaContact: 'Kontakt',
    rec: { kicker: '01 — Nagrania', h: 'Z koncertów', s: 'i sesji', note: 'Dziewięć nagrań — od Bacha po Bacewicz. Wybierz utwór z listy.' },
    eir: { kicker: 'Muzyka elektroniczna', h: 'EIRIC', s: 'na Spotify',
      note: 'Pod pseudonimem EIRIC Eryk wydaje muzykę elektroniczną — od debiutanckiego albumu FUTURA (2020) po najnowszy singiel.',
      releases: 'Wydawnictwa', top: 'Najpopularniejsze', album: 'Album', single: 'Singiel', open: 'Otwórz w Spotify', listen: 'Słuchaj w Spotify' },
    stg: { kicker: '02 — Sceny', h: 'Sceny', s: 'koncertowe', abroad: 'Za granicą', edu: 'Edukacja',
      eduText: 'Uniwersytet Muzyczny Fryderyka Chopina w Warszawie, Wydział Instrumentalistyki — fortepian w klasie prof. Karola Radziwonowicza (2023), kameralistyka fortepianowa z wyróżnieniem (2024). Obecnie Wydział Kompozycji Akademii Muzycznej w Szczecinie.',
      alt: 'Eryk Ploplis przy fortepianie Yamaha CFX' },
    med: { kicker: '03 — W mediach', sub: '„Co słychać?” · nagranie archiwalne', who: 'Bartosz Chajdecki & Eryk Ploplis',
      text: 'Rozmowa i muzyka na żywo w studiu Polskiego Radia RDC. Fragment z fortepianem zaczyna się od dziesiątej minuty.' },
    awd: { kicker: '04 — Wyróżnienia', h: 'Konkursy', s: 'i nagrody', alt: 'Dłonie Eryka Ploplisa na klawiaturze fortepianu Bösendorfer' },
    ctc: { kicker: '05 — Kontakt', h: 'Koncerty', s: 'i recitale', text: 'Zapraszam do kontaktu w sprawie koncertów, recitali i współpracy.', mail: 'E-mail', tel: 'Telefon', listen: 'Słuchaj i oglądaj',
      ring: 'PIANISTA · KOMPOZYTOR · WARSZAWA · PIANISTA · KOMPOZYTOR · WARSZAWA · ', top: 'Do góry ↑' },
    pre: 'Pianista · Kompozytor',
    snd: { on: 'Włącz muzykę', off: 'Wycisz muzykę', label: 'Muzyka w tle' },
    heroAlt: ['Eryk Ploplis gra na otwartym fortepianie podczas koncertu plenerowego', 'Eryk Ploplis — portret przy fortepianie'],
    player: { play: 'Odtwórz', listen: 'Posłuchaj', pause: 'Pauza', prev: 'Poprzednie nagranie', next: 'Następne nagranie',
      seek: 'Pozycja odtwarzania', of: 'z', mute: 'Wycisz', unmute: 'Włącz dźwięk', fs: 'Pełny ekran' },
  },
  en: {
    htmlLang: 'en', locale: 'en_GB',
    title: 'Eryk Ploplis — pianist and composer | Warsaw',
    description: 'Eryk Ploplis — pianist and composer from Warsaw. Concert recordings: Chopin, Bach, Beethoven, Ravel, Bacewicz, Serocki. Concerts, recitals and collaborations.',
    role: 'Pianist and composer',
    lead: 'Pianist and composer from Warsaw. He performs in Poland and abroad and is a prize-winner of piano competitions. A graduate in piano of the Faculty of Instrumental Studies at the Fryderyk Chopin University of Music in Warsaw, he is now studying at the Faculty of Composition of the Academy of Music in Szczecin. He writes both classical and popular music — mostly electronic, which he composes under the pseudonym Eiric.',
    meta: ['Pianist · Composer', 'Warsaw'],
    nav: ['Recordings', 'Stages', 'Media', 'Awards', 'Contact'],
    menu: 'Menu', close: 'Close', skip: 'Skip to recordings', home: 'Eryk Ploplis — back to top',
    ctaListen: 'Listen', ctaContact: 'Contact',
    rec: { kicker: '01 — Recordings', h: 'Concerts', s: '& sessions', note: 'Nine recordings — from Bach to Bacewicz. Choose a piece from the list.' },
    eir: { kicker: 'Electronic music', h: 'EIRIC', s: 'on Spotify',
      note: 'As EIRIC, Eryk releases electronic music — from the debut album FUTURA (2020) to his latest single.',
      releases: 'Releases', top: 'Popular', album: 'Album', single: 'Single', open: 'Open in Spotify', listen: 'Listen on Spotify' },
    stg: { kicker: '02 — Stages', h: 'Concert', s: 'venues', abroad: 'Abroad', edu: 'Education',
      eduText: 'Fryderyk Chopin University of Music, Warsaw, Faculty of Instrumental Studies — piano with Prof. Karol Radziwonowicz (2023), chamber piano with distinction (2024). Now at the Faculty of Composition, Academy of Music in Szczecin.',
      alt: 'Eryk Ploplis at a Yamaha CFX grand piano' },
    med: { kicker: '03 — Media', sub: '“Co słychać?” · archive recording', who: 'Bartosz Chajdecki & Eryk Ploplis',
      text: 'A conversation and live music at Polish Radio RDC. The piano part starts around the tenth minute.' },
    awd: { kicker: '04 — Awards', h: 'Competitions', s: '& prizes', alt: 'Eryk Ploplis’s hands on a Bösendorfer keyboard' },
    ctc: { kicker: '05 — Contact', h: 'Concerts', s: '& recitals', text: 'Get in touch about concerts, recitals and collaborations.', mail: 'E-mail', tel: 'Phone', listen: 'Listen & watch',
      ring: 'PIANIST · COMPOSER · WARSAW · PIANIST · COMPOSER · WARSAW · PIANIST · ', top: 'Back to top ↑' },
    pre: 'Pianist · Composer',
    snd: { on: 'Play music', off: 'Mute music', label: 'Background music' },
    heroAlt: ['Eryk Ploplis playing an open grand piano at an outdoor concert', 'Eryk Ploplis — portrait at the piano'],
    player: { play: 'Play', listen: 'Listen', pause: 'Pause', prev: 'Previous recording', next: 'Next recording',
      seek: 'Playback position', of: 'of', mute: 'Mute', unmute: 'Unmute', fs: 'Full screen' },
  },
};

export const IDS = ['nagrania', 'sceny', 'media', 'wyroznienia', 'kontakt'];

export function content(lang: Lang) {
  return {
    lang,
    t: T[lang],
    videos: VIDEO_DEFS.map((v) => loc(v, lang)),
    media: loc(MEDIA_DEF, lang),
    stages: STAGES.map((s) => ({ name: s.name[lang], city: s.city[lang] })),
    abroad: ABROAD.map((c) => c[lang]),
    awards: AWARDS.map((a) => ({ prize: a.prize[lang], event: a.event[lang], place: a.place[lang] })),
  };
}
export type Content = ReturnType<typeof content>;

export const isoDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + sec + 'S';
};
