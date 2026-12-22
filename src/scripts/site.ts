import { sound } from './sound';
import { gallery } from './gallery';
import { players } from './players';
// Lekki ruch strony: odsłanianie przy przewijaniu, paralaksa, nagłówek, menu mobilne.
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- start dopiero po preloaderze ---- */
function whenReady(fn: () => void) {
  if (root.classList.contains('is-ready')) return fn();
  const mo = new MutationObserver(() => {
    if (root.classList.contains('is-ready')) { mo.disconnect(); fn(); }
  });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
}

/* ---- reveal ---- */
function reveal() {
  const els = document.querySelectorAll<HTMLElement>('[data-in]');
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    let n = 0;
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      el.style.setProperty('--d', `${Math.min(n++ * 0.08, 0.4)}s`);
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach((el) => io.observe(el));
}

/* ---- paralaksa (pasy w hero, portret) ---- */
function parallax() {
  if (reduce) return;
  const els = [...document.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({
    el, depth: parseFloat(el.dataset.depth || '0'), base: getComputedStyle(el).transform,
  }));
  if (!els.length) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const vh = innerHeight;
    for (const o of els) {
      const r = o.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const delta = (r.top + r.height / 2 - vh / 2) * o.depth;
      o.el.style.translate = `0 ${delta.toFixed(1)}px`;
    }
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(update); });
  update();
}

/* ---- nagłówek ---- */
function header() {
  const hdr = document.getElementById('hdr');
  if (!hdr) return;
  let last = scrollY;
  const on = () => {
    const y = scrollY;
    hdr.classList.toggle('is-scrolled', y > 40);
    hdr.classList.toggle('is-hidden', y > 400 && y > last + 4 && !root.classList.contains('menu-open'));
    if (y < last - 4) hdr.classList.remove('is-hidden');
    last = y;
  };
  addEventListener('scroll', on, { passive: true });
  on();
}

/* ---- menu mobilne ---- */
function menu() {
  const btn = document.getElementById('menu-btn');
  const panel = document.getElementById('menu');
  if (!btn || !panel) return;
  const set = (open: boolean) => {
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => set(Boolean(panel.hidden)));
  panel.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
}

header();
menu();
sound();
gallery(reduce);
players();
whenReady(() => setTimeout(() => { reveal(); parallax(); }, root.classList.contains('no-intro') ? 0 : 450));
