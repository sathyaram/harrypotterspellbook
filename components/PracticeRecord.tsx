"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { clearRecord, summarise, type PracticeRecord } from "@/lib/scores";
import { SPELLS } from "@/lib/spells";

/**
 * The visitor's own standing: every spell they've attempted, ranked by best
 * accuracy. Lives in localStorage, so it's per-browser and needs no account.
 */
/** Must match the .wiping animation duration in globals.css. */
const WIPE_MS = 460;

export default function PracticeRecordPanel({
  record,
  onChange,
}: {
  record: PracticeRecord;
  onChange: (next: PracticeRecord) => void;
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

  // Obliviate plays the wipe first, then actually clears — the record blurring
  // away is the whole point of the spell's name.
  const [wiping, setWiping] = useState(false);
  const wipeTimer = useRef<number | null>(null);

  const obliviate = useCallback(() => {
    if (wipeTimer.current !== null) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onChange(clearRecord());
      return;
    }
    setWiping(true);
    wipeTimer.current = window.setTimeout(() => {
      onChange(clearRecord());
      wipeTimer.current = null;
      setWiping(false);
    }, WIPE_MS);
  }, [onChange]);

  if (rows.length === 0) return null;

  return (
    <section className="mx-auto mb-20 max-w-3xl">
      <div className="rounded-2xl border border-gold/15 bg-white/[0.02] p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="gold-text font-display text-2xl">Your Practice Record</h3>
            <p className="mt-1 font-script text-2xl text-parchment/50">
              kept in this browser alone
            </p>
          </div>

          <button
            type="button"
            onClick={obliviate}
            disabled={wiping}
            className="tap rounded-full border border-white/10 px-4 py-1.5 font-display text-[0.7rem] uppercase tracking-[0.2em] text-parchment/40 hover:border-gold/40 hover:text-parchment/80"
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
              <dt className="font-display text-[0.68rem] uppercase tracking-[0.22em] text-parchment/35">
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
              <span className="w-6 shrink-0 text-right font-display text-sm text-parchment/25">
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
                <span className="block text-[0.85rem] text-parchment/35">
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
  );
}
