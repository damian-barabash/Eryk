/* ---- muzyka w tle (EIRIC) ----
   Przeglądarki blokują dźwięk bez gestu użytkownika: próbujemy od razu,
   a jeśli się nie da — startujemy przy pierwszym kliknięciu / tapnięciu / klawiszu.
   Wybór „wycisz” zapamiętujemy w localStorage. Gdy rusza odtwarzacz nagrań (YouTube), muzyka pauzuje. */
type Track = { title: string; src: string };
const KEY = 'ep-sound';
const VOL = 0.55;

export function sound() {
  const btn = document.getElementById('snd') as HTMLButtonElement | null;
  if (!btn) return;
  const tracks: Track[] = JSON.parse(btn.dataset.tracks || '[]');
  if (!tracks.length) return;
  const label = btn.querySelector('.snd__t');
  const audio = new Audio();
  audio.preload = 'none';
  audio.loop = tracks.length === 1;
  let i = 0, fade = 0, armed = false;

  const load = (n: number) => {
    i = (n + tracks.length) % tracks.length;
    audio.src = tracks[i].src;
    if (label) label.textContent = tracks[i].title;
  };
  const ui = (on: boolean) => {
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? btn.dataset.off! : btn.dataset.on!;
  };
  const ramp = (to: number, ms: number, done?: () => void) => {
    cancelAnimationFrame(fade);
    const from = audio.volume, t0 = performance.now();
    const step = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - t0) / ms));
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) fade = requestAnimationFrame(step); else done?.();
    };
    fade = requestAnimationFrame(step);
  };
  const start = () => {
    if (!audio.src) load(i);
    audio.volume = 0;
    return audio.play().then(() => {
      ui(true);
      ramp(VOL, 1200);
      dispatchEvent(new CustomEvent('ep:bg-play'));
    });
  };
  const stop = (remember: boolean) => {
    ui(false);
    if (remember) localStorage.setItem(KEY, 'off');
    ramp(0, 400, () => audio.pause());
  };

  audio.addEventListener('ended', () => { load(i + 1); start().catch(() => ui(false)); });

  btn.addEventListener('click', () => {
    disarm();
    if (!audio.paused && btn.getAttribute('aria-pressed') === 'true') stop(true);
    else { localStorage.removeItem(KEY); start().catch(() => ui(false)); }
  });

  /* inne odtwarzacze na stronie (nagrania YouTube) mają pierwszeństwo */
  addEventListener('ep:media-play', () => { if (!audio.paused) stop(false); disarm(); });

  /* autostart */
  const onGesture = (e: Event) => {
    const el = e.target as Element | null;
    if (el?.closest?.('#snd')) return;
    if (el?.closest?.('.pl')) { disarm(); return; } /* klik w odtwarzacz nagrań — nie zagłuszamy go */
    start().then(disarm, () => {});
  };
  const evs = ['mousedown', 'pointerup', 'keydown', 'touchend'] as const;
  function arm() { if (armed) return; armed = true; evs.forEach((t) => addEventListener(t, onGesture, { capture: true })); }
  function disarm() { if (!armed) return; armed = false; evs.forEach((t) => removeEventListener(t, onGesture, { capture: true })); }

  if (localStorage.getItem(KEY) !== 'off') {
    load(0);
    start().catch(() => arm());
  } else {
    load(0);
  }
}
