// Stałe napisy interfejsu (przyciski odtwarzacza, menu, etykiety dla czytników) — poza CMS.
import type { Lang } from '../content/types';

export const BASE_URL = 'https://erykploplis.com';
export const home = (lang: Lang) => (lang === 'pl' ? '/' : '/en/');

const pl = {
  locale: 'pl_PL', menu: 'Menu', close: 'Zamknij', skip: 'Przejdź do treści', home: 'Eryk Ploplis — początek strony',
  mainNav: 'Główna', language: 'Język', other: 'English version', pre: 'Pianista · Kompozytor',
  releases: 'Wydawnictwa', top: 'Najpopularniejsze', album: 'Album', single: 'Singiel', open: 'Otwórz w Spotify', listenSp: 'Słuchaj w Spotify',
  abroad: 'Za granicą', edu: 'Edukacja', stop: 'Zatrzymaj', move: 'Przesuwaj', zoom: 'Powiększ', noOpinions: 'Opinie pojawią się wkrótce.',
  mail: 'E-mail', tel: 'Telefon', ring: 'PIANISTA · KOMPOZYTOR · WARSZAWA · PIANISTA · KOMPOZYTOR · WARSZAWA · ', toTop: 'Do góry ↑',
  sndOn: 'Włącz muzykę', sndOff: 'Wycisz muzykę', snd: 'Muzyka w tle', back: 'Strona główna',
  player: { play: 'Odtwórz', listen: 'Posłuchaj', pause: 'Pauza', prev: 'Poprzednie nagranie', next: 'Następne nagranie',
    seek: 'Pozycja odtwarzania', of: 'z', mute: 'Wycisz', unmute: 'Włącz dźwięk', fs: 'Pełny ekran' },
};
const en: typeof pl = {
  locale: 'en_GB', menu: 'Menu', close: 'Close', skip: 'Skip to content', home: 'Eryk Ploplis — back to top',
  mainNav: 'Main', language: 'Language', other: 'Wersja polska', pre: 'Pianist · Composer',
  releases: 'Releases', top: 'Popular', album: 'Album', single: 'Single', open: 'Open in Spotify', listenSp: 'Listen on Spotify',
  abroad: 'Abroad', edu: 'Education', stop: 'Pause', move: 'Play', zoom: 'Enlarge', noOpinions: 'Reviews coming soon.',
  mail: 'E-mail', tel: 'Phone', ring: 'PIANIST · COMPOSER · WARSAW · PIANIST · COMPOSER · WARSAW · PIANIST · ', toTop: 'Back to top ↑',
  sndOn: 'Play music', sndOff: 'Mute music', snd: 'Background music', back: 'Home',
  player: { play: 'Play', listen: 'Listen', pause: 'Pause', prev: 'Previous recording', next: 'Next recording',
    seek: 'Playback position', of: 'of', mute: 'Mute', unmute: 'Unmute', fs: 'Full screen' },
};
export const UI = { pl, en };

export const pad = (n: number) => String(n).padStart(2, '0');
export const mmss = (s: number) => {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + pad(m) : String(m)) + ':' + pad(s % 60);
};
export const isoDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + Math.floor(s % 60) + 'S';
};
