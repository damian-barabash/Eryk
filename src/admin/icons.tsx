const P = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', pages: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6',
  media: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01', gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.5 1.5M16.2 16.2l1.5 1.5M17.7 6.3l-1.5 1.5M7.8 16.2l-1.5 1.5',
  clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2', users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 010 6M18 14.5c2 .8 3 2.8 3 5.5',
  help: 'M12 4a8 8 0 100 16 8 8 0 000-16zM9.8 9.5a2.3 2.3 0 114 1.6c-.9.7-1.8 1.1-1.8 2.4M12 16.5h.01', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', left: 'M15 5l-7 7 7 7',
  plus: 'M12 5v14M5 12h14', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5', eye: 'M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  off: 'M4 4l16 16M9 6.6A9.6 9.6 0 0112 6c6 0 9.5 6 9.5 6a17 17 0 01-3.2 3.7M6 8.3A17 17 0 002.500 12S6 18 12 18c1 0 2-.2 2.900-.5', undo: 'M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-3', redo: 'M16 5l4 4-4 4M20 9H10a6 6 0 000 12h3',
  desk: 'M3 5h18v11H3zM9 20h6M12 16v4', phone: 'M8 3h8v18H8zM11.500 18h1', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7.500', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  out: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9', ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', upload: 'M12 16V5M7 10l5-5 5 5M4 19h16', video: 'M4 6h11v12H4zM15 10.500l5-3v9l-5-3', music: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM19 16a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0z', menu: 'M4 7h16M4 12h16M4 17h16',
};
export const I = ({ n, s = 20 }: { n: keyof typeof P; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === 'grip' ? 2.6 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
);
