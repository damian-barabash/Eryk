import { useCallback, useEffect, useRef, useState } from 'react';

type Poster = { src: string; srcset: string; w: number; h: number };
export type Item = {
  id: string;
  composer: string;
  work: string;
  place: string;
  duration: number;
  poster: string;
  start?: number;
  img: Poster;
};

type Labels = { play: string; listen: string; pause: string; prev: string; next: string; seek: string; of: string; mute: string; unmute: string; fs: string };
type Props = { items: Item[]; variant: 'list' | 'single'; t: Labels; lang: 'pl' | 'en' };

/* ---------- YouTube IFrame API: ładowane dopiero przy pierwszej interakcji ---------- */
declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}
let apiPromise: Promise<any> | null = null;
function loadYT(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  });
  return apiPromise;
}
function warm() {
  if (document.querySelector('link[data-yt-warm]')) return;
  for (const href of ['https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://i.ytimg.com']) {
    const l = document.createElement('link');
    l.rel = 'preconnect'; l.href = href; l.dataset.ytWarm = '';
    document.head.appendChild(l);
  }
  loadYT();
}

/* tylko jeden odtwarzacz gra naraz */
const players = new Set<{ pause: () => void }>();

const fmt = (s: number) => {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(sec).padStart(2, '0');
};
const pad = (n: number) => String(n).padStart(2, '0');

export default function Player({ items, variant, t, lang }: Props) {
  const cta = variant === 'list' ? t.play : t.listen;
  const [idx, setIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(items[0].duration);
  const [muted, setMuted] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);

  const mount = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const yt = useRef<any>(null);
  const idxRef = useRef(0);
  const tick = useRef<number>(0);
  const self = useRef({ pause: () => yt.current?.pauseVideo?.() });

  const item = items[idx];

  useEffect(() => {
    players.add(self.current);
    const onBg = () => self.current.pause();
    addEventListener('ep:bg-play', onBg);
    return () => { removeEventListener('ep:bg-play', onBg); players.delete(self.current); clearInterval(tick.current); yt.current?.destroy?.(); };
  }, []);

  const startTick = () => {
    clearInterval(tick.current);
    tick.current = window.setInterval(() => {
      const p = yt.current;
      if (!p?.getCurrentTime) return;
      setTime(p.getCurrentTime());
      const d = p.getDuration?.();
      if (d) setDur(d);
    }, 250);
  };

  const play = useCallback(async (i: number) => {
    idxRef.current = i;
    setIdx(i);
    setTime(items[i].start ?? 0);
    setDur(items[i].duration);
    players.forEach((p) => p !== self.current && p.pause());
    if (yt.current?.loadVideoById) {
      yt.current.loadVideoById({ videoId: items[i].id, startSeconds: items[i].start ?? 0 });
      return;
    }
    setStarted(true);
    setLoading(true);
    const YT = await loadYT();
    if (yt.current || !mount.current) return;
    yt.current = new YT.Player(mount.current, {
      host: 'https://www.youtube-nocookie.com',
      videoId: items[i].id,
      playerVars: {
        autoplay: 1, controls: 0, rel: 0, playsinline: 1, modestbranding: 1,
        iv_load_policy: 3, disablekb: 1, fs: 0, start: items[i].start ?? 0,
      },
      events: {
        onReady: (e: any) => { e.target.playVideo(); startTick(); },
        onStateChange: (e: any) => {
          const S = YT.PlayerState;
          if (e.data === S.PLAYING) {
            setPlaying(true); setLoading(false);
            players.forEach((p) => p !== self.current && p.pause());
            dispatchEvent(new CustomEvent('ep:media-play'));
          } else if (e.data === S.PAUSED || e.data === S.CUED) {
            setPlaying(false); setLoading(false);
          } else if (e.data === S.BUFFERING) {
            setLoading(true);
          } else if (e.data === S.ENDED) {
            setPlaying(false);
            if (variant === 'list' && idxRef.current < items.length - 1) play(idxRef.current + 1);
          }
        },
      },
    });
  }, [items, variant]);

  const toggle = () => {
    const p = yt.current;
    if (!p?.getPlayerState) return play(idx);
    if (playing) p.pauseVideo(); else p.playVideo();
  };
  const seek = (s: number) => { yt.current?.seekTo?.(s, true); setTime(s); };
  const step = (d: number) => {
    const n = (idx + d + items.length) % items.length;
    if (started) play(n); else setIdx(n);
  };
  const toggleMute = () => {
    const p = yt.current; if (!p) return;
    if (muted) p.unMute(); else p.mute();
    setMuted(!muted);
  };
  const fullscreen = () => {
    const el: any = frame.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else window.open(`https://www.youtube.com/watch?v=${item.id}&t=${Math.floor(time)}`, '_blank', 'noopener');
  };

  const shown = scrub ?? time;
  const pct = dur ? Math.min(100, (shown / dur) * 100) : 0;

  return (
    <div className={`pl pl--${variant}${started ? ' is-started' : ''}${playing ? ' is-playing' : ''}${loading ? ' is-loading' : ''}`}
      onPointerEnter={warm} onTouchStart={warm} onFocus={warm}>
      <div className="pl__main">
        <div className="pl__frame" ref={frame}>
          <div className="pl__video"><div ref={mount} /></div>

          {!started && (
            <button className="pl__poster" onClick={() => play(idx)} aria-label={`${cta}: ${item.composer} — ${item.work}`}>
              <picture key={item.id}>
                <source type="image/avif" srcSet={item.img.srcset} sizes="(min-width: 1100px) 62vw, 100vw" />
                <img src={item.img.src} alt={`Eryk Ploplis — ${item.composer}, ${item.work}`} lang={lang} width={item.img.w} height={item.img.h} loading="lazy" decoding="async" />
              </picture>
              <span className="pl__big">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
              </span>
              <span className="pl__cap">
                <span className="lbl">{variant === 'list' ? `${pad(idx + 1)} / ${pad(items.length)} · ` : ''}{item.composer}</span>
                <span className="pl__work">{item.work}</span>
              </span>
              <span className="pl__cta lbl">{cta}</span>
            </button>
          )}
          {started && <div className="pl__spin" aria-hidden="true" />}
        </div>

        <div className="pl__bar">
          <button className="pl__btn" onClick={toggle} aria-label={playing ? t.pause : t.play}>
            {playing
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>}
          </button>
          {variant === 'list' && (
            <>
              <button className="pl__btn pl__btn--sm" onClick={() => step(-1)} aria-label={t.prev}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.5v13L9 12z" /></svg>
              </button>
              <button className="pl__btn pl__btn--sm" onClick={() => step(1)} aria-label={t.next}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
              </button>
            </>
          )}
          <span className="pl__time lbl">{fmt(shown)}</span>
          <div className="pl__track" style={{ ['--p' as any]: pct + '%' }}>
            <input type="range" min={0} max={Math.max(1, Math.floor(dur))} step={1} value={Math.floor(shown)}
              aria-label={t.seek} aria-valuetext={`${fmt(shown)} ${t.of} ${fmt(dur)}`}
              disabled={!started}
              onChange={(e) => setScrub(+e.target.value)}
              onPointerUp={(e) => { seek(+(e.target as HTMLInputElement).value); setScrub(null); }}
              onKeyUp={(e) => { seek(+(e.target as HTMLInputElement).value); setScrub(null); }} />
          </div>
          <span className="pl__time lbl pl__time--dur">{fmt(dur)}</span>
          <button className="pl__btn pl__btn--sm" onClick={toggleMute} disabled={!started} aria-label={muted ? t.unmute : t.mute}>
            {muted
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>}
          </button>
          <button className="pl__btn pl__btn--sm" onClick={fullscreen} aria-label={t.fs} data-fs>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
      </div>

      {variant === 'list' && (
        <ol className="pl__list">
          {items.map((v, i) => (
            <li key={v.id}>
              <button className={`pl__row${i === idx ? ' is-active' : ''}`} onClick={() => play(i)}
                aria-current={i === idx ? 'true' : undefined}>
                <span className="pl__n lbl">{pad(i + 1)}</span>
                <span className="pl__t">
                  <span className="pl__c lbl">{v.composer}</span>
                  <span className="pl__w">{v.work}</span>
                </span>
                <span className="pl__eq" aria-hidden="true"><i /><i /><i /></span>
                <span className="pl__d lbl">{fmt(v.duration)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
