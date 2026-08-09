"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The site's score: the two film cues, alternating, played through YouTube's
 * embedded player so YouTube carries the licence rather than this server.
 *
 * Browsers refuse to start audio before the visitor has interacted with the
 * page, so the player is created on the first click, tap or keypress anywhere
 * on the document — not on load. After that it runs on its own, moving to the
 * other cue whenever one finishes.
 *
 * These are third-party uploads rather than official label channels, so an id
 * can go dead if the uploader pulls the video. Swap one in here if that happens.
 */
const CUES = [
  {
    videoId: "iXo6QQB5sOc",
    title: "Harry in Winter",
    composer: "Patrick Doyle",
  },
  {
    videoId: "hxVQMXlT1Nc",
    title: "Slughorn's Confession",
    composer: "Nicholas Hooper",
  },
] as const;

const API_SRC = "https://www.youtube.com/iframe_api";

/* The slice of the YouTube IFrame API this component actually touches. */
type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  setVolume: (v: number) => void;
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** Injects the IFrame API once and resolves when it's ready. */
let apiReady: Promise<void> | null = null;
function loadApi(): Promise<void> {
  apiReady ??= new Promise<void>((resolve) => {
    if (window.YT?.Player) return resolve();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    if (!document.querySelector(`script[src="${API_SRC}"]`)) {
      const script = document.createElement("script");
      script.src = API_SRC;
      document.head.appendChild(script);
    }
  });
  return apiReady;
}

export default function AmbientScore() {
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  /** Tucked away to a small disc so it isn't sitting there the whole visit. */
  const [collapsed, setCollapsed] = useState(false);

  const host = useRef<HTMLDivElement>(null);
  /**
   * Only ever assigned from onReady. `new YT.Player()` hands back an object
   * whose control methods do not exist yet — calling pauseVideo() on it throws
   * — so the constructor's return value is useless for anything but teardown.
   */
  const player = useRef<YTPlayer | null>(null);
  /** The raw instance, kept solely so it can be destroyed if we never got ready. */
  const instance = useRef<YTPlayer | null>(null);
  /** Guards against a second player being built while the first is still loading. */
  const starting = useRef(false);
  const indexRef = useRef(0);

  const cue = CUES[index];

  /**
   * Build the player and start it. Only ever called from a user gesture.
   *
   * Deliberately NOT async on the hot path: iOS only honours playback that
   * begins synchronously inside a user gesture, and awaiting the API script
   * dropped us out of that window — which is why the score never started on
   * mobile. The API is preloaded on mount, so by the time anyone taps, this
   * runs straight through. The await below is only the cold fallback.
   */
  const build = useCallback(() => {
    if (player.current || starting.current || !host.current) return;
    if (!window.YT?.Player) {
      starting.current = false;
      return;
    }
    starting.current = true;

    // Start on whichever cue the page happened to pick, so repeat visits
    // don't always open with the same one.
    const first = Math.floor(Math.random() * CUES.length);
    indexRef.current = first;
    setIndex(first);

    instance.current = new window.YT.Player(host.current, {
      videoId: CUES[first].videoId,
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
      },
      events: {
        // The event target is the fully-wired player; this is the only place
        // it's safe to start treating it as controllable.
        onReady: (e: { target: YTPlayer }) => {
          player.current = e.target;
          starting.current = false;
          e.target.setVolume(38);
          e.target.playVideo();
          setReady(true);
          setPlaying(true);
        },
        onStateChange: (e: { data: number }) => {
          const state = window.YT?.PlayerState;
          if (!state) return;
          if (e.data === state.ENDED) {
            // Hand over to the other cue.
            const next = (indexRef.current + 1) % CUES.length;
            indexRef.current = next;
            setIndex(next);
            player.current?.loadVideoById(CUES[next].videoId);
          }
          if (e.data === state.PLAYING) setPlaying(true);
          if (e.data === state.PAUSED) setPlaying(false);
        },
        onError: () => {
          starting.current = false;
          setPlaying(false);
        },
      },
    });
  }, []);

  /** Start from a gesture, falling back to awaiting the API if it's cold. */
  const begin = useCallback(() => {
    if (window.YT?.Player) {
      build();
      return;
    }
    void loadApi().then(build);
  }, [build]);

  // Fetch the API up front, on idle, so a later tap can start playback without
  // waiting on a network round trip inside the gesture window.
  useEffect(() => {
    void loadApi();
  }, []);

  // Arm on the first interaction anywhere. On iOS this often will not be
  // honoured — Safari wants the gesture to be on the control itself — so the
  // Sonorus button remains the reliable way in.
  useEffect(() => {
    const onFirst = () => begin();
    const opts = { once: true, passive: true } as const;
    window.addEventListener("pointerdown", onFirst, opts);
    window.addEventListener("keydown", onFirst, opts);
    return () => {
      window.removeEventListener("pointerdown", onFirst);
      window.removeEventListener("keydown", onFirst);
    };
  }, [begin]);

  useEffect(() => {
    return () => {
      try {
        // Destroy the raw instance — it exists even if onReady never fired.
        instance.current?.destroy?.();
      } catch {
        /* the iframe may already be gone */
      }
      player.current = null;
      instance.current = null;
      starting.current = false;
    };
  }, []);

  const toggle = useCallback(() => {
    const p = player.current;
    // Belt and braces: only treat it as a player once it really has controls.
    if (!p || typeof p.playVideo !== "function") {
      begin();
      return;
    }
    if (playing) p.pauseVideo();
    else p.playVideo();
  }, [begin, playing]);

  return (
    <>
      {/* The player itself is never meant to be looked at — this is a score,
          not a video. Kept in the layout at 1px rather than display:none,
          which browsers treat as "not playing" and throttle. */}
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-0 left-0 h-px w-px overflow-hidden opacity-0"
      >
        <div ref={host} />
      </div>

      {/* Equaliser bars, shared by both states. */}
      {(() => {
        const bars = (
          <span aria-hidden className="flex h-4 items-end gap-[3px]">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="w-[2px] rounded-full bg-gold-soft transition-all duration-300"
                style={
                  playing
                    ? {
                        height: "100%",
                        animation: `twinkle ${1.1 + i * 0.37}s ease-in-out ${i * 0.15}s infinite`,
                      }
                    : { height: "4px", opacity: 0.4 }
                }
              />
            ))}
          </span>
        );

        // Collapsed: a small disc, out of the way but still reachable.
        if (collapsed) {
          return (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Show the score controls"
              className="tap fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-gold/25 bg-ink/80 backdrop-blur-md hover:border-gold/70"
            >
              {bars}
            </button>
          );
        }

        return (
          <div className="fixed bottom-6 right-6 z-40 flex items-center gap-1.5 rounded-full border border-gold/25 bg-ink/85 pl-4 pr-1.5 py-2 backdrop-blur-md">
            <button
              type="button"
              onClick={toggle}
              aria-pressed={playing}
              aria-label={playing ? "Silence the score" : "Play the score"}
              className="tap flex items-center gap-3 rounded-full px-1 py-0.5"
            >
              {bars}
              <span className="flex flex-col items-start leading-tight">
                <span className="font-display text-[0.75rem] uppercase tracking-[0.24em] text-gold-soft">
                  {playing ? "Silencio" : "Sonorus"}
                </span>
                {/* Only claim to be playing something once we actually are. */}
                {ready && (
                  <span className="max-w-[9rem] truncate text-[0.8rem] text-parchment/70">
                    {playing ? cue.title : "Paused"}
                  </span>
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Hide the score controls"
              className="tap flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[1.05rem] leading-none text-parchment/55 hover:bg-white/10 hover:text-parchment"
            >
              ×
            </button>
          </div>
        );
      })()}
    </>
  );
}
