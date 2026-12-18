"use client";
import { useEffect, useRef, useState } from "react";

// Plays a lesson with YouTube's own player, so views, watch time and ads count on the channel.
// While the video plays we note which 5-second parts were seen; once about 90% of the
// video has been seen, onWatched runs once.

type YTPlayer = { getCurrentTime: () => number; getDuration: () => number; getPlayerState: () => number; destroy: () => void };
type YTApi = { Player: new (el: HTMLElement, o: { videoId: string; playerVars?: Record<string, number | string>; events?: Record<string, (e: { data: number }) => void> }) => YTPlayer };
declare global { interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void } }

let apiReady: Promise<YTApi> | undefined;
function loadApi(): Promise<YTApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiReady ??= new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT!); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return apiReady;
}

const PART = 5; // seconds
export const WATCH_SHARE = 0.9;

/** paid: a paid course's video, so no direct YouTube link is shown (it would be easy to pass on). */
export function YouTubeLesson({ videoId, title, onWatched, onProgress, paid }: { videoId: string; title: string; onWatched?: () => void; onProgress?: (pct: number) => void; paid?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef({ onWatched, onProgress });
  cb.current = { onWatched, onProgress };
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let player: YTPlayer | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let gone = false;
    const seen = new Set<number>();
    let fired = false;
    setPct(0);
    loadApi().then((YT) => {
      if (gone || !box.current) return;
      const el = document.createElement("div");
      box.current.replaceChildren(el);
      player = new YT.Player(el, { videoId, playerVars: { rel: 0, playsinline: 1, enablejsapi: 1, origin: window.location.origin } });
      timer = setInterval(() => {
        if (!player || typeof player.getPlayerState !== "function" || player.getPlayerState() !== 1) return; // 1 = playing
        const d = player.getDuration();
        if (!d) return;
        seen.add(Math.floor(player.getCurrentTime() / PART));
        const share = Math.min(1, seen.size / Math.ceil(d / PART));
        const p = Math.round(share * 100);
        setPct(p);
        cb.current.onProgress?.(p);
        if (!fired && share >= WATCH_SHARE) { fired = true; cb.current.onWatched?.(); }
      }, 1000);
    });
    return () => { gone = true; if (timer) clearInterval(timer); try { player?.destroy(); } catch { /* already gone */ } };
  }, [videoId]);

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-900 [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:h-full [&_iframe]:w-full" ref={box} aria-label={title} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Watched {pct}% · lesson is marked done at {Math.round(WATCH_SHARE * 100)}%</span>
        {!paid && <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener" className="font-semibold text-rose-600 hover:underline">👍 Like &amp; subscribe on YouTube</a>}
      </div>
    </div>
  );
}
