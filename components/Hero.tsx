"use client";

import { useEffect, useRef } from "react";

/**
 * Split a line into animated character spans, staggered left to right.
 *
 * `letterClass` exists because a clipped-gradient fill (`gold-text`) has to sit
 * on each letter rather than the wrapper: the `filter` in the keyframes breaks
 * `background-clip: text` on an ancestor and renders the whole word invisible.
 */
function Lettered({
  text,
  className = "",
  letterClass = "",
  start = 0,
  step = 45,
}: {
  text: string;
  className?: string;
  letterClass?: string;
  start?: number;
  step?: number;
}) {
  return (
    <span className={className} aria-label={text}>
      {text.split("").map((char, i) => (
        <span
          key={`${char}-${i}`}
          aria-hidden
          className={`letter ${letterClass}`}
          style={{ "--d": `${start + i * step}ms` } as React.CSSProperties}
        >
          {char === " " ? " " : char}
        </span>
      ))}
    </span>
  );
}

export default function Hero({ count }: { count: number }) {
  const inner = useRef<HTMLDivElement>(null);

  // Drift the hero upward and out of focus as the page scrolls past it.
  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const progress = Math.min(1, y / (window.innerHeight * 0.9));
      // transform and opacity only. Animating `filter: blur()` per scroll frame
      // forces a full repaint of the hero every frame instead of staying on the
      // compositor, which is what made scrolling stutter on phones.
      el.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(${1 - progress * 0.06})`;
      el.style.opacity = `${1 - progress * 0.95}`;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className="relative flex min-h-[92svh] flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[18%] h-[560px] w-[560px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(192,152,60,0.22) 0%, rgba(120,80,200,0.16) 40%, transparent 70%)",
        }}
      />

      <div ref={inner} className="flex flex-col items-center will-change-transform">
        <p className="animate-rise font-display text-[0.82rem] uppercase tracking-[0.55em] text-gold/70 sm:text-sm">
          Grade One · Standard Book of Spells
        </p>

        <h1 className="mt-6 font-display text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
          <Lettered
            text="The Grimoire"
            className="block"
            letterClass="gold-text"
            start={150}
          />
          <Lettered
            text="of Practical Wandwork"
            className="mt-3 block font-script text-4xl tracking-normal text-parchment/75 sm:text-5xl lg:text-6xl"
            start={700}
            step={22}
          />
        </h1>

        <div aria-hidden className="rule-gold mt-10 h-px w-56 sm:w-80" />

        <p className="animate-rise mt-8 max-w-xl text-lg leading-relaxed text-parchment/65 sm:text-xl [animation-delay:1.4s]">
          {count} spells, each with its incantation, its colour and the movement
          of the wand that carries it. Choose one, and practise the movement
          yourself — the wand will know whether you meant it.
        </p>

        <a
          href="#spells"
          className="tap group animate-rise mt-12 inline-flex items-center gap-3 rounded-full border border-gold/30 bg-gold/5 px-7 py-3 font-display text-sm uppercase tracking-[0.3em] text-gold-soft [animation-delay:1.7s] hover:border-gold/70 hover:bg-gold/10 hover:shadow-[0_0_40px_-8px_rgba(192,152,60,0.6)]"
        >
          Open the book
          <span className="transition-transform duration-500 group-hover:translate-y-0.5">
            ↓
          </span>
        </a>
      </div>

      {/* A wand, resting at an angle, drawn in pure CSS. */}
      <div
        aria-hidden
        className="animate-float pointer-events-none absolute bottom-[8%] right-[8%] hidden h-48 w-48 lg:block"
      >
        <div className="absolute left-1/2 top-1/2 h-[2px] w-40 -translate-x-1/2 -translate-y-1/2 -rotate-[32deg] rounded-full bg-gradient-to-r from-[#2a1c12] via-[#5a4230] to-[#c9a227]" />
        <div className="animate-flicker absolute right-[6px] top-[36px] h-3 w-3 rounded-full bg-gold-soft blur-[2px]" />
        <div className="animate-flicker absolute right-[-14px] top-[16px] h-12 w-12 rounded-full bg-gold/30 blur-2xl" />
      </div>
    </header>
  );
}
