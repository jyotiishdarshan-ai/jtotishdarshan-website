"use client";

import { Loader2, Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { getLessonVideo } from "@/actions/learning";
import { cn } from "@/lib/utils";

/* Just the parts of the YouTube IFrame API this player uses. */
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  mute(): void;
  unMute(): void;
  setPlaybackRate(rate: number): void;
  destroy(): void;
};
type YTNamespace = {
  Player: new (el: HTMLElement, options: Record<string, unknown>) => YTPlayer;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number };
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiReady: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiReady ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT!);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      apiReady = null;
      reject(new Error("YouTube player did not load"));
    };
    document.head.appendChild(script);
  });
  return apiReady;
}

function unscramble({ v, k }: { v: string; k: string }) {
  const data = Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
  const pad = Uint8Array.from(atob(k), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(data.map((b, i) => b ^ pad[i % pad.length]));
}

const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
const RATES = [1, 1.25, 1.5, 2, 0.75];
const SPOTS = ["top-[12%] left-[8%]", "top-[20%] right-[10%]", "bottom-[28%] left-[14%]", "bottom-[24%] right-[8%]", "top-[45%] left-[38%]"];

/**
 * A YouTube lesson video without YouTube's own controls, logo, title, share or "watch on YouTube"
 * links. A transparent layer sits over the frame so nothing inside it can be clicked or
 * right-clicked, and the video id is fetched from the server only for students who may watch it.
 */
export function ProtectedVideo({ courseSlug, lessonKey, title, watermark }: { courseSlug: string; lessonKey: string; title: string; watermark?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [full, setFull] = useState(false);
  const [spot, setSpot] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await getLessonVideo(courseSlug, lessonKey);
      if (cancelled) return;
      if (!result.ok) return setError(result.error);
      let YT: YTNamespace;
      try {
        YT = await loadYouTubeApi();
      } catch {
        return setError("The video player could not load. Please check your connection and refresh.");
      }
      if (cancelled || !mount.current) return;
      const holder = document.createElement("div");
      mount.current.replaceChildren(holder);
      player.current = new YT.Player(holder, {
        host: "https://www.youtube-nocookie.com",
        videoId: unscramble(result.data),
        width: "100%",
        height: "100%",
        playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, playsinline: 1, cc_load_policy: 0, origin: window.location.origin },
        events: {
          onReady: () => {
            if (cancelled) return;
            setReady(true);
            setDuration(player.current?.getDuration() ?? 0);
          },
          onStateChange: (e: { data: number }) => {
            setPlaying(e.data === YT.PlayerState.PLAYING);
            setBuffering(e.data === YT.PlayerState.BUFFERING);
            setEnded(e.data === YT.PlayerState.ENDED);
            if (e.data === YT.PlayerState.PLAYING) {
              setStarted(true);
              setDuration(player.current?.getDuration() ?? 0);
            }
          },
          onError: () => setError("This video cannot be played right now."),
        },
      });
      const frame = mount.current.querySelector("iframe");
      frame?.setAttribute("tabindex", "-1");
      frame?.setAttribute("title", title);
    })();
    return () => {
      cancelled = true;
      player.current?.destroy();
      player.current = null;
    };
  }, [courseSlug, lessonKey, title]);

  // Move the clock while playing, and the watermark every few seconds.
  useEffect(() => {
    if (!playing) return;
    const tick = setInterval(() => setTime(player.current?.getCurrentTime() ?? 0), 250);
    return () => clearInterval(tick);
  }, [playing]);
  useEffect(() => {
    if (!watermark) return;
    const move = setInterval(() => setSpot((s) => (s + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length), 4000);
    return () => clearInterval(move);
  }, [watermark]);

  // Stop the video when the page guard sees developer tools.
  useEffect(() => {
    const pause = () => player.current?.pauseVideo();
    const onGuard = (e: Event) => (e as CustomEvent<boolean>).detail && pause();
    window.addEventListener("content-guard", onGuard);
    return () => window.removeEventListener("content-guard", onGuard);
  }, []);

  useEffect(() => {
    const onFull = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onFull);
    return () => document.removeEventListener("fullscreenchange", onFull);
  }, []);

  const toggle = useCallback(() => {
    const p = player.current;
    if (!p || !ready) return;
    if (ended) {
      p.seekTo(0, true);
      p.playVideo();
    } else if (playing) p.pauseVideo();
    else p.playVideo();
  }, [ready, ended, playing]);

  const seek = (to: number) => {
    const t = Math.min(Math.max(0, to), duration || to);
    player.current?.seekTo(t, true);
    setTime(t);
  };
  const toggleMute = () => {
    if (muted) player.current?.unMute();
    else player.current?.mute();
    setMuted(!muted);
  };
  const nextRate = () => {
    const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    player.current?.setPlaybackRate(r);
    setRate(r);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === " " || e.key === "k") toggle();
    else if (e.key === "ArrowRight") seek(time + 10);
    else if (e.key === "ArrowLeft") seek(time - 10);
    else if (e.key === "m") toggleMute();
    else if (e.key === "f") toggleFull();
    else return;
    e.preventDefault();
  };

  if (error) return <p className="flex aspect-video w-full items-center justify-center rounded-xl bg-black p-6 text-center text-white/80">{error}</p>;

  const cover = !started || ended;
  return (
    <div
      ref={box}
      tabIndex={0}
      role="region"
      aria-label={`Video: ${title}`}
      onKeyDown={onKey}
      onContextMenu={(e) => e.preventDefault()}
      className="group relative aspect-video w-full select-none overflow-hidden rounded-xl bg-black outline-none focus-visible:ring-2 focus-visible:ring-ring [&:fullscreen]:rounded-none"
    >
      {/* YouTube's iframe goes here. It is slightly oversized so its edges, where YouTube draws its title and logo, sit outside the box. */}
      <div ref={mount} aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[60px] -bottom-[60px] [&_iframe]:h-full [&_iframe]:w-full" />

      {/* Everything inside the frame is unreachable: this layer takes every click and right-click. */}
      <div className="absolute inset-0 z-10" onClick={toggle} onDoubleClick={toggleFull} />

      {watermark && (
        <>
          {/* A faint diagonal pattern across the whole video, so a recording cannot crop the name out. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            <div className="absolute -inset-1/2 grid -rotate-[24deg] grid-cols-3 content-center gap-x-10 gap-y-16">
              {Array.from({ length: 24 }, (_, i) => (
                <span key={i} className="text-center font-mono text-[10px] whitespace-nowrap text-white/25 [text-shadow:0_0_3px_rgb(0_0_0/0.45)] sm:text-xs">{watermark}</span>
              ))}
            </div>
          </div>
          {/* A clearer label that jumps to a new spot every few seconds. */}
          <span aria-hidden="true" className={cn("pointer-events-none absolute z-20 rounded bg-black/30 px-2 py-0.5 font-mono text-xs font-medium text-white/60 transition-all duration-1000 sm:text-sm", SPOTS[spot])}>
            {watermark}
          </span>
        </>
      )}

      {(cover || !ready) && (
        <div className={cn("pointer-events-none absolute inset-0 z-20 flex items-center justify-center", cover ? "bg-black" : "bg-black/40")}>
          {!ready ? (
            <Loader2 className="size-10 animate-spin text-white/70" aria-label="Loading video" />
          ) : (
            <span className="flex size-18 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              {ended ? <RotateCcw className="size-8" aria-hidden="true" /> : <Play className="ml-1 size-8" aria-hidden="true" />}
            </span>
          )}
        </div>
      )}
      {ready && buffering && !cover && <Loader2 className="pointer-events-none absolute top-1/2 left-1/2 z-20 size-10 -translate-1/2 animate-spin text-white/80" aria-hidden="true" />}

      {ready && (
        <div className={cn("absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/85 to-transparent px-3 pt-8 pb-2 text-white transition-opacity", playing ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : "opacity-100")}>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.5}
            value={Math.min(time, duration || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Seek"
            className="h-1.5 w-full cursor-pointer accent-primary"
          />
          <div className="mt-1 flex items-center gap-1">
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="flex size-10 items-center justify-center rounded-md hover:bg-white/15">
              {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
            </button>
            <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="flex size-10 items-center justify-center rounded-md hover:bg-white/15">
              {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
            </button>
            <span className="px-1 text-sm tabular-nums">{clock(time)} / {clock(duration)}</span>
            <span className="flex-1" />
            <button type="button" onClick={nextRate} aria-label={`Speed ${rate}x`} className="flex h-10 min-w-12 items-center justify-center rounded-md px-2 text-sm font-medium hover:bg-white/15">{rate}x</button>
            <button type="button" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"} className="flex size-10 items-center justify-center rounded-md hover:bg-white/15">
              {full ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
