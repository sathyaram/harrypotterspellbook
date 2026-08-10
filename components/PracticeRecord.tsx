"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { clearRecord, summarise, type PracticeRecord } from "@/lib/scores";
import { SPELLS } from "@/lib/spells";

/**
 * The visitor's own standing: every spell they've attempted, ranked by best
 * accuracy. Lives in localStorage, so it's per-browser and needs no account.
 */
/**
 * How long the panel takes to close. The .wiping blur in globals.css runs
 * concurrently and is shorter, so the contents dissolve while the box shrinks
 * rather than after it.
 */
const COLLAPSE_MS = 460;

export default function PracticeRecordPanel({
  record,
}: {
  record: PracticeRecord;
}) {
  const rows = useMemo(() => {
    return Object.entries(record)
      .map(([id, r]) => ({ spell: SPELLS.find((s) => s.id === id), ...r }))
      .filter((r): r is typeof r & { spell: (typeof SPELLS)[number] } =>
        Boolean(r.spell),
      )
      .sort((a, b) => b.best - a.best);
  }, [record]);

  const stats = useMemo(() => summarise(record), [record]);

  /**
   * Obliviate runs in two beats before anything is actually deleted:
   * the record blurs away, then the space it occupied closes.
   *
   * The second beat matters as much as the first. Fading the contents and then
   * unmounting outright left the panel's full height vanishing in one frame,
   * so the whole index below snapped upward.
   */
  const [wiping, setWiping] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(window.clearTimeout);
  }, []);

  const obliviate = useCallback(() => {
    if (timers.current.length) return; // already going

    const el = panel.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clearRecord();
      return;
    }

    setWiping(true);

    // Pin the current height so there is something concrete to animate from.
    // `auto` cannot be interpolated, so without this the element would jump
    // straight to 0 no matter what transition is declared.
    el.style.height = `${el.scrollHeight}px`;
    el.style.overflow = "hidden";

    // Force a synchronous reflow so the pinned height is committed as the
    // transition's start value. Reading offsetHeight is what does it.
    //
    // Deliberately not requestAnimationFrame: rAF does not fire in a
    // backgrounded or hidden tab, which would leave the panel pinned open
    // until the timer below cleared it. A forced reflow always happens.
    void el.offsetHeight;

    el.style.transition = `height ${COLLAPSE_MS}ms cubic-bezier(0.4, 0, 0.2, 1), opacity ${COLLAPSE_MS}ms ease, margin-bottom ${COLLAPSE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
    el.style.height = "0px";
    el.style.opacity = "0";
    el.style.marginBottom = "0px";

    timers.current.push(
      window.setTimeout(() => {
        clearRecord();
        timers.current = [];
        setWiping(false);
      }, COLLAPSE_MS + 40),
    );
  }, []);

  // The phone bar is fixed, so on load it would sit on top of the hero title.
  // Hold it back until the hero has been scrolled past.
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      setPastHero(window.scrollY > window.innerHeight * 0.6);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  if (rows.length === 0) return null;

  return (
    <>
      {/* Phones: a slim bar pinned to the top with the headline figures only.
          Fixed, so it stays out of the page flow rather than pushing the index
          down, and it sits below the practice overlay's z-50 so opening a spell
          covers it. The ranked list is desktop-only — it needs the width. */}
      <div
        className={`fixed inset-x-0 top-0 z-30 border-b border-gold/15 bg-ink/90 backdrop-blur-md transition-all duration-500 sm:hidden ${
          pastHero && !wiping ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"
        }`}
      >
        <dl className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-2">
          {[
            { label: "Practised", value: `${stats.practised}/${SPELLS.length}` },
            { label: "Mastered", value: String(stats.mastered) },
            { label: "Attempts", value: String(stats.attempts) },
            { label: "Average", value: `${Math.round(stats.average * 100)}%` },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <dt className="font-display text-[0.6rem] uppercase tracking-[0.14em] text-parchment/60">
                {s.label}
              </dt>
              <dd className="font-display text-base text-gold-soft">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="mx-auto hidden max-w-3xl sm:block">
        <div
          ref={panel}
          className="mb-20 rounded-2xl border border-gold/15 bg-white/[0.02] p-7"
        >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="gold-text font-display text-2xl">Your Practice Record</h3>
            <p className="mt-1 font-script text-2xl text-parchment/72">
              kept in this browser alone
            </p>
          </div>

          <button
            type="button"
            onClick={obliviate}
            disabled={wiping}
            className="tap rounded-full border border-white/10 px-4 py-1.5 font-display text-[0.7rem] uppercase tracking-[0.2em] text-parchment/65 hover:border-gold/40 hover:text-parchment/80"
          >
            Obliviate
          </button>
        </div>

        {/* Headline numbers */}
        <dl
          className={`mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4 ${wiping ? "wiping" : ""}`}
        >
          {[
            { label: "Practised", value: `${stats.practised}/${SPELLS.length}` },
            { label: "Mastered", value: String(stats.mastered) },
            { label: "Attempts", value: String(stats.attempts) },
            { label: "Average", value: `${Math.round(stats.average * 100)}%` },
          ].map((s) => (
            <div key={s.label}>
              <dt className="font-display text-[0.68rem] uppercase tracking-[0.22em] text-parchment/60">
                {s.label}
              </dt>
              <dd className="mt-1 font-display text-2xl text-gold-soft">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>

        <ol className={`mt-8 flex flex-col gap-1 ${wiping ? "wiping" : ""}`}>
          {rows.map((row, i) => (
            <li
              key={row.spell.id}
              className="flex items-center gap-4 rounded-lg px-3 py-2.5 transition-colors duration-300 hover:bg-white/[0.03]"
            >
              <span className="w-6 shrink-0 text-right font-display text-sm text-parchment/55">
                {i + 1}
              </span>

              <span
                aria-hidden
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  background: row.spell.color,
                  boxShadow: `0 0 12px ${row.spell.color}`,
                }}
              />

              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base text-parchment/85">
                  {row.spell.incantation}
                </span>
                <span className="block text-[0.85rem] text-parchment/60">
                  {row.grade} · {row.attempts}{" "}
                  {row.attempts === 1 ? "attempt" : "attempts"}
                </span>
              </span>

              {/* A bar of the spell's own colour, filled to the best score. */}
              <span
                aria-hidden
                className="hidden h-1 w-28 shrink-0 overflow-hidden rounded-full bg-white/8 sm:block"
              >
                <span
                  className="block h-full rounded-full transition-[width] duration-700"
                  style={{
                    width: `${Math.round(row.best * 100)}%`,
                    background: row.spell.color,
                  }}
                />
              </span>

              <span className="w-12 shrink-0 text-right font-display text-base text-gold-soft">
                {Math.round(row.best * 100)}%
              </span>
            </li>
          ))}
        </ol>
        </div>
      </section>
    </>
  );
}
