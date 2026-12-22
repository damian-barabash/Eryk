/* Galeria: pasek zdjęć przesuwa się sam, można go też przewijać palcem / kółkiem.
   Staje przy najechaniu, dotyku, fokusie i poza ekranem; klik otwiera zdjęcie w <dialog>. */
export function gallery(reduce: boolean) {
  const root = document.querySelector<HTMLElement>('.gal');
  const strip = root?.querySelector<HTMLElement>('[data-gallery]');
  const box = root?.querySelector('dialog');
  if (!root || !strip || !box) return;

  /* powiększenie */
  const img = box.querySelector('img')!;
  strip.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.gal__item');
    if (!b) return;
    img.width = Number(b.dataset.w);
    img.height = Number(b.dataset.h);
    img.src = b.dataset.full!;
    img.alt = b.dataset.alt!;
    img.style.filter = b.dataset.bw ? 'grayscale(1)' : '';
    box.showModal();
  });
  box.addEventListener('click', () => box.close());
  box.addEventListener('close', () => img.removeAttribute('src'));

  /* przesuwanie */
  if (reduce) return;
  const SPEED = Number(strip.dataset.gallery) || 60; /* px/s — ustawiane w panelu */
  const set = strip.querySelector<HTMLElement>('.gal__set')!;
  const btn = root.querySelector<HTMLButtonElement>('.gal__toggle')!;
  let stopped = false, hover = false, focus = false, seen = false, holdUntil = 0;
  let pos = 0, last = 0, raf = 0;

  const tick = (t: number) => {
    raf = seen && !stopped ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(64, t - last);
    last = t;
    if (hover || focus || box.open || t < holdUntil) { pos = strip.scrollLeft; return; }
    if (Math.abs(strip.scrollLeft - pos) > 2) pos = strip.scrollLeft; /* użytkownik przewinął */
    pos += (SPEED * dt) / 1000;
    const w = set.offsetWidth;
    if (w && pos >= w) pos -= w;
    strip.scrollLeft = pos;
  };
  const run = () => { if (!raf && seen && !stopped) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const hold = () => { holdUntil = performance.now() + 2500; };

  strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  strip.addEventListener('pointerleave', () => { hover = false; });
  strip.addEventListener('focusin', (e) => { focus = (e.target as Element).matches(':focus-visible'); });
  strip.addEventListener('focusout', () => { focus = false; });
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'wheel'] as const) strip.addEventListener(ev, hold, { passive: true });

  btn.hidden = false;
  btn.addEventListener('click', () => {
    stopped = !stopped;
    btn.textContent = stopped ? btn.dataset.play! : btn.dataset.stop!;
    run();
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(strip);
}
