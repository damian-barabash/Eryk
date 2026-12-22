import type { PlayerProps } from '../site/Player';
/* Odtwarzacze są w HTML jako statyczna treść; React dociąga się dopiero, gdy przeglądarka ma chwilę. */
export function players() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-player]')];
  if (!els.length) return;
  const run = async () => {
    const [{ hydrateRoot }, { createElement }, { default: Player }] = await Promise.all([import('react-dom/client'), import('react'), import('../site/Player')]);
    for (const el of els) hydrateRoot(el, createElement(Player, JSON.parse(el.dataset.player!) as PlayerProps));
  };
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 300);
}
