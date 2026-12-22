// Własny odtwarzacz: filmy z YouTube (IFrame API ładowane przy pierwszej interakcji) i pliki MP4 z biblioteki.
import { useCallback, useEffect, useRef, useState } from 'react';
import { mmss, pad } from './ui';

export type Item = {
  key: string; yt: string; src: string; composer: string; work: string; duration: number; start: number;
  img: { src: string; srcset: string; w: number; h: number; bw: boolean } | null;
};
type Labels = { play: string; listen: string; pause: string; prev: string; next: string; seek: string; of: string; mute: string; unmute: string; fs: string };
export type PlayerProps = { items: Item[]; variant: 'list' | 'single'; t: Labels; lang: 'pl' | 'en' };

declare global {
  interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void }
}
let apiPromise: Promise<any> | null = null;
export function loadYT(): Promise<any> {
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

export default function Player({ items, variant, t, lang }: PlayerProps) {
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
  const vid = useRef<HTMLVideoElement>(null);
  const yt = useRef<any>(null);
  const idxRef = useRef(0);
  const tick = useRef<number>(0);
  const self = useRef({ pause: () => { yt.current?.pauseVideo?.(); vid.current?.pause(); } });

  const item = items[Math.min(idx, items.length - 1)];
  const hasFile = items.some((i) => i.src);
  const hasYT = items.some((i) => !i.src);

  useEffect(() => {
    players.add(self.current);
    const onBg = () => self.current.pause();
    addEventListener('ep:bg-play', onBg);
    return () => { removeEventListener('ep:bg-play', onBg); players.delete(self.current); clearInterval(tick.current); yt.current?.destroy?.(); };
  }, []);

  const onPlaying = () => {
    setPlaying(true); setLoading(false);
    players.forEach((p) => p !== self.current && p.pause());
    dispatchEvent(new CustomEvent('ep:media-play'));
  };
  const isFile = () => Boolean(items[idxRef.current].src);

  const play = useCallback(async (i: number) => {
    idxRef.current = i;
    const it = items[i];
    setIdx(i);
    setTime(it.start);
    setDur(it.duration);
    setStarted(true);
    setLoading(true);
    players.forEach((p) => p !== self.current && p.pause());
    if (it.src) {
      yt.current?.pauseVideo?.();
      const v = vid.current!;
      if (v.getAttribute('src') !== it.src) v.src = it.src;
      v.currentTime = it.start;
      v.play().catch(() => setLoading(false));
      return;
    }
    vid.current?.pause();
    if (yt.current?.loadVideoById) {
      yt.current.loadVideoById({ videoId: it.yt, startSeconds: it.start });
      return;
    }
    const YT = await loadYT();
    if (yt.current || !mount.current) return;
    yt.current = new YT.Player(mount.current, {
      host: 'https://www.youtube-nocookie.com',
      videoId: items[idxRef.current].yt,
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, modestbranding: 1, iv_load_policy: 3, disablekb: 1, fs: 0, start: it.start },
      events: {
        onReady: (e: any) => {
          if (!isFile()) e.target.playVideo();
          clearInterval(tick.current);
          tick.current = window.setInterval(() => {
            const p = yt.current;
            if (isFile() || !p?.getCurrentTime) return;
            setTime(p.getCurrentTime());
            const d = p.getDuration?.();
            if (d) setDur(d);
          }, 250);
        },
        onStateChange: (e: any) => {
          if (isFile()) return;
          const S = YT.PlayerState;
          if (e.data === S.PLAYING) onPlaying();
          else if (e.data === S.PAUSED || e.data === S.CUED) { setPlaying(false); setLoading(false); }
          else if (e.data === S.BUFFERING) setLoading(true);
          else if (e.data === S.ENDED) ended();
        },
      },
    });
  }, [items, variant]);
  const ended = () => {
    setPlaying(false);
    if (variant === 'list' && idxRef.current < items.length - 1) play(idxRef.current + 1);
  };

  const toggle = () => {
    if (!started) return play(idx);
    if (item.src) { const v = vid.current!; if (v.paused) v.play(); else v.pause(); return; }
    const p = yt.current;
    if (!p?.getPlayerState) return;
    if (playing) p.pauseVideo(); else p.playVideo();
  };
  const seek = (s: number) => {
    if (item.src) { if (vid.current) vid.current.currentTime = s; } else yt.current?.seekTo?.(s, true);
    setTime(s);
  };
  const step = (d: number) => {
    const n = (idx + d + items.length) % items.length;
    if (started) play(n); else { idxRef.current = n; setIdx(n); setDur(items[n].duration); }
  };
  const toggleMute = () => {
    if (vid.current) vid.current.muted = !muted;
    if (muted) yt.current?.unMute?.(); else yt.current?.mute?.();
    setMuted(!muted);
  };
  const fullscreen = () => {
    const el: any = frame.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else if (item.src) (vid.current as any)?.webkitEnterFullscreen?.();
    else window.open(`https://www.youtube.com/watch?v=${item.yt}&t=${Math.floor(time)}`, '_blank', 'noopener');
  };

  const shown = scrub ?? time;
  const pct = dur ? Math.min(100, (shown / dur) * 100) : 0;

  return (
    <div className={`pl pl--${variant}${started ? ' is-started' : ''}${playing ? ' is-playing' : ''}${loading ? ' is-loading' : ''}`}
      onPointerEnter={hasYT ? warm : undefined} onTouchStart={hasYT ? warm : undefined} onFocus={hasYT ? warm : undefined}>
      <div className="pl__main">
        <div className="pl__frame" ref={frame}>
          {hasYT && <div className="pl__video" style={{ visibility: item.src ? 'hidden' : 'visible' }}><div ref={mount} /></div>}
          {hasFile && (
            <video className="pl__file" ref={vid} playsInline preload="none" style={{ visibility: item.src ? 'visible' : 'hidden' }} onClick={toggle}
              onPlaying={onPlaying} onPause={() => { if (isFile()) { setPlaying(false); setLoading(false); } }}
              onWaiting={() => { if (isFile()) setLoading(true); }} onEnded={() => { if (isFile()) ended(); }}
              onTimeUpdate={(e) => { if (isFile()) setTime(e.currentTarget.currentTime); }}
              onLoadedMetadata={(e) => { if (isFile() && Number.isFinite(e.currentTarget.duration)) setDur(e.currentTarget.duration); }} />
          )}

          {!started && (
            <button className="pl__poster" type="button" onClick={() => play(idx)} aria-label={`${cta}: ${item.composer} — ${item.work}`}>
              {item.img && (
                <picture key={item.key} style={item.img.bw ? { filter: 'grayscale(1)' } : undefined}>
                  {item.img.srcset && <source type="image/avif" srcSet={item.img.srcset} sizes="(min-width: 1100px) 62vw, 100vw" />}
                  <img src={item.img.src} alt={`Eryk Ploplis — ${item.composer}, ${item.work}`} lang={lang} width={item.img.w} height={item.img.h} loading="lazy" decoding="async" />
                </picture>
              )}
              <span className="pl__big"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg></span>
              <span className="pl__cap">
                <span className="lbl">{(variant === 'list' ? `${pad(idx + 1)} / ${pad(items.length)} · ` : '') + item.composer}</span>
                <span className="pl__work">{item.work}</span>
              </span>
              <span className="pl__cta lbl">{cta}</span>
            </button>
          )}
          {started && <div className="pl__spin" aria-hidden="true" />}
        </div>

        <div className="pl__bar">
          <button className="pl__btn" type="button" onClick={toggle} aria-label={playing ? t.pause : t.play}>
            {playing
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>}
          </button>
          {variant === 'list' && items.length > 1 && (
            <>
              <button className="pl__btn pl__btn--sm" type="button" onClick={() => step(-1)} aria-label={t.prev}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM19 5.5v13L9 12z" /></svg>
              </button>
              <button className="pl__btn pl__btn--sm" type="button" onClick={() => step(1)} aria-label={t.next}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM5 5.5v13L15 12z" /></svg>
              </button>
            </>
          )}
          <span className="pl__time lbl">{mmss(shown)}</span>
          <div className="pl__track" style={{ ['--p' as any]: pct + '%' }}>
            <input type="range" min={0} max={Math.max(1, Math.floor(dur))} step={1} value={Math.floor(shown)}
              aria-label={t.seek} aria-valuetext={`${mmss(shown)} ${t.of} ${mmss(dur)}`}
              disabled={!started}
              onChange={(e) => setScrub(+e.target.value)}
              onPointerUp={(e) => { seek(+(e.target as HTMLInputElement).value); setScrub(null); }}
              onKeyUp={(e) => { seek(+(e.target as HTMLInputElement).value); setScrub(null); }} />
          </div>
          <span className="pl__time lbl pl__time--dur">{mmss(dur)}</span>
          <button className="pl__btn pl__btn--sm" type="button" onClick={toggleMute} disabled={!started} aria-label={muted ? t.unmute : t.mute}>
            {muted
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>}
          </button>
          <button className="pl__btn pl__btn--sm" type="button" onClick={fullscreen} aria-label={t.fs} data-fs="">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
        </div>
      </div>

      {variant === 'list' && (
        <ol className="pl__list">
          {items.map((v, i) => (
            <li key={v.key}>
              <button className={`pl__row${i === idx ? ' is-active' : ''}`} type="button" onClick={() => play(i)}
                aria-current={i === idx ? 'true' : undefined}>
                <span className="pl__n lbl">{pad(i + 1)}</span>
                <span className="pl__t">
                  <span className="pl__c lbl">{v.composer}</span>
                  <span className="pl__w">{v.work}</span>
                </span>
                <span className="pl__eq" aria-hidden="true"><i /><i /><i /></span>
                <span className="pl__d lbl">{v.duration ? mmss(v.duration) : ''}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
