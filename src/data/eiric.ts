// Muzyka elektroniczna Eryka jako EIRIC (Spotify). Dane zebrane 2026-12-18 ze stron open.spotify.com
// (top utwory + albumy) i katalogu iTunes (single bez znanego ID w Spotify → link do profilu artysty).
// Okładki: scripts/eiric_covers.py → src/assets/eiric/<cover>.jpg (B/W).
export const EIRIC_ARTIST = 'https://open.spotify.com/artist/6gZ7mmEaEDQ2P2n40kG91T';
const album = (id: string) => `https://open.spotify.com/album/${id}`;
const track = (id: string) => `https://open.spotify.com/track/${id}`;

export type Release = { title: string; type: 'album' | 'single'; year: number; cover: string; href: string };

// od najnowszych
export const RELEASES: Release[] = [
  { title: 'SP!T', type: 'single', year: 2026, cover: 'sp-t', href: album('16oW42zPMa0VzyH196uhR1') },
  { title: 'glueee!', type: 'single', year: 2025, cover: 'glueee', href: EIRIC_ARTIST },
  { title: 'SONORA', type: 'album', year: 2025, cover: 'sonora', href: album('0hR13k3Yma1K5q7udNRzXr') },
  { title: 'aftermath', type: 'single', year: 2024, cover: 'aftermath', href: EIRIC_ARTIST },
  { title: 'slow burn', type: 'single', year: 2023, cover: 'slow-burn', href: EIRIC_ARTIST },
  { title: 'Alt', type: 'single', year: 2022, cover: 'alt', href: EIRIC_ARTIST },
  { title: 'FUTURA', type: 'album', year: 2020, cover: 'futura', href: album('0umtjo4YoKo95h5gilv9b2') },
  { title: 'Ambient', type: 'single', year: 2020, cover: 'ambient', href: EIRIC_ARTIST },
];

// najpopularniejsze utwory w Spotify (kolejność jak w profilu)
export const TOP_TRACKS = [
  { title: 'Sink!', album: 'FUTURA', duration: 122, href: track('54fLBknwXFKnePTDH3iXvW') },
  { title: 'Kulture', album: 'FUTURA', duration: 123, href: track('7lw3aorHRg2EmgmugCYX0m') },
  { title: 'asthme', album: 'SONORA', duration: 235, href: track('5zjKGHTe0ZGCiCpMc8ZyZi') },
  { title: 'FUTURA', album: 'FUTURA', duration: 248, href: track('5D72LfwBuInPtSDlZK7sKx') },
  { title: 'glue', album: 'SONORA', duration: 189, href: track('1DInBvJEtg62INTMDCRoOe') },
  { title: 'SP!T', album: 'SP!T', duration: 248, href: track('3sFK1B9tRwVrLHFTcrOaaA') },
  { title: 'gate', album: 'SONORA', duration: 187, href: track('1Fjh0OsW6iiZnfvmc5L6wJ') },
  { title: 'Ambient', album: 'FUTURA', duration: 166, href: track('67qQOP4Ztlt285CgHmaeGQ') },
];

/* Muzyka w tle na stronie głównej: 30-sekundowe podglądy (iTunes preview, przekodowane do AAC 128k) w public/audio */
export const AMBIENT = [
  { title: 'Sink!', src: '/audio/sink.m4a' },
  { title: 'SP!T', src: '/audio/spit.m4a' },
  { title: 'glue', src: '/audio/glue.m4a' },
  { title: 'Kulture', src: '/audio/kulture.m4a' },
];
