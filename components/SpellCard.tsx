"use client";

import { useCallback, useMemo, useRef } from "react";
import { GESTURES } from "@/lib/gestures";
import { sourceOf, type Spell } from "@/lib/spells";

/** Turn a gesture's normalized points into an SVG path in a 100×100 box. */
export function gestureToPath(key: string): string {
  const pts = GESTURES[key] ?? [];
  return pts
    .map((p, i) => {
      // Normalized space is y-up; SVG is y-down, so flip.
      const x = (p.x * 0.42 + 0.5) * 100;
      const y = (-p.y * 0.42 + 0.5) * 100;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

export default function SpellCard({
  spell,
  onSelect,
  best,
}: {
  spell: Spell;
  onSelect: (spell: Spell) => void;
  /** Best accuracy this browser has achieved, 0–1. Undefined if never tried. */
  best?: number;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const path = useMemo(() => gestureToPath(spell.gesture), [spell.gesture]);

  const handleMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    // Tilt away from the cursor, gently.
    el.style.setProperty("--ry", `${(px - 0.5) * 13}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 13}deg`);
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
  }, []);

  const handleLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={() => onSelect(spell)}
      style={{ "--spell": spell.color } as React.CSSProperties}
      // No backdrop-blur here. Each blurred element gets its own compositing
      // layer that re-samples the backdrop every frame, and with an animated
      // star canvas plus drifting aurora behind them, all 74 were invalidating
      // continuously. Over a near-black background the blur was invisible
      // anyway, so this is free performance.
      // w-full is load-bearing: a <button> defaults to width:auto, which is
      // shrink-to-fit rather than stretch, so cards with short descriptions
      // came up narrower than their grid cell and the columns looked ragged.
      className="spell-card group relative isolate flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-white/[0.025] p-6 text-left hover:border-[color-mix(in_srgb,var(--spell)_55%,transparent)] hover:shadow-[0_24px_70px_-30px_var(--spell)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
    >
      {/* Cursor-tracked sheen in the spell's own colour. */}
      <span
        aria-hidden
        className="spell-card__sheen pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
      />
      {/* Faint diagonal rune-hatching, revealed on hover. */}
      <span
        aria-hidden
        className="spell-card__runes pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-700 group-hover:opacity-40"
      />

      {/* The wand movement, drawing itself across the card on hover. */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        className="pointer-events-none absolute -right-4 -top-4 -z-10 h-40 w-40 opacity-[0.09] transition-all duration-700 group-hover:scale-110 group-hover:opacity-45"
      >
        <path
          d={path}
          fill="none"
          stroke={spell.color}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[1100ms] ease-out group-hover:[stroke-dashoffset:0]"
        />
      </svg>

      <div className="flex items-start justify-between gap-3">
        <span
          className="rounded-full border px-2.5 py-1 font-display text-[0.7rem] uppercase tracking-[0.18em]"
          style={{
            color: spell.color,
            borderColor: `color-mix(in srgb, ${spell.color} 35%, transparent)`,
            background: `color-mix(in srgb, ${spell.color} 9%, transparent)`,
          }}
        >
          {spell.type}
        </span>

        {/* Only the non-book spells are marked. Book canon is the default and
            carries no label, so the tag means "this one is unusual". */}
        {spell.source && (
          <span className="ml-auto mr-2 shrink-0 self-center rounded-full border border-white/10 px-2 py-0.5 font-display text-[0.62rem] uppercase tracking-[0.16em] text-parchment/40">
            {sourceOf(spell) === "Films" ? "Film only" : "Game only"}
          </span>
        )}

        <span
          aria-label={`Difficulty ${spell.difficulty} of 5`}
          className="flex gap-1 pt-1.5"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className="h-1 w-1 rounded-full transition-colors duration-500"
              style={{
                background:
                  n <= spell.difficulty
                    ? spell.color
                    : "rgba(239,227,200,0.16)",
              }}
            />
          ))}
        </span>
      </div>

      <h3
        className="mt-5 font-display text-2xl font-semibold leading-tight transition-colors duration-500"
        style={{ color: spell.color }}
      >
        {spell.incantation}
      </h3>
      <p className="mt-1 font-display text-[0.75rem] uppercase tracking-[0.24em] text-parchment/45">
        {spell.effect}
      </p>

      <p className="mt-4 flex-1 text-[1.06rem] leading-relaxed text-parchment/65">
        {spell.description}
      </p>

      <span className="mt-6 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 font-display text-[0.75rem] uppercase tracking-[0.28em] text-parchment/35 transition-all duration-500 group-hover:gap-3 group-hover:text-[color:var(--spell)]">
          {best === undefined ? "Practise" : "Practise again"}
          <span
            aria-hidden
            className="transition-transform duration-500 group-hover:translate-x-1"
          >
            →
          </span>
        </span>

        {best !== undefined && (
          <span
            title={`Your best: ${Math.round(best * 100)}%`}
            className="shrink-0 rounded-full border px-2 py-0.5 font-display text-[0.72rem] tracking-wide"
            style={{
              color: spell.color,
              borderColor: `color-mix(in srgb, ${spell.color} 40%, transparent)`,
              background: `color-mix(in srgb, ${spell.color} 10%, transparent)`,
            }}
          >
            {Math.round(best * 100)}%
          </span>
        )}
      </span>

      {/* Light bleeding up from the bottom edge on hover. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `linear-gradient(90deg, transparent, ${spell.color}, transparent)`,
        }}
      />
    </button>
  );
}
