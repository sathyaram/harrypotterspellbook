"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { loadRecord, type PracticeRecord } from "@/lib/scores";
import PracticeRecordPanel from "./PracticeRecord";
import Reveal from "./Reveal";
import SpellCard from "./SpellCard";
import {
  SPELLS,
  SPELL_SOURCES,
  SPELL_TYPES,
  sourceOf,
  type Spell,
  type SpellSource,
  type SpellType,
} from "@/lib/spells";

// The 3D scene is heavy and only ever needed after a click — keep it off the
// initial bundle entirely.
const PracticeOverlay = dynamic(() => import("./PracticeOverlay"), {
  ssr: false,
});

export default function SpellGrid() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SpellType | "All">("All");
  const [source, setSource] = useState<SpellSource | "All">("All");
  const [active, setActive] = useState<Spell | null>(null);
  const [record, setRecord] = useState<PracticeRecord>({});

  // localStorage isn't available during the server render, so read it once the
  // component is on the client.
  useEffect(() => setRecord(loadRecord()), []);

  const refreshRecord = useCallback(() => setRecord(loadRecord()), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SPELLS.filter((s) => {
      if (type !== "All" && s.type !== type) return false;
      if (source !== "All" && sourceOf(s) !== source) return false;
      if (!q) return true;
      return (
        s.incantation.toLowerCase().includes(q) ||
        s.effect.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [query, source, type]);

  return (
    <section id="spells" className="relative mx-auto max-w-7xl px-6 pb-32">
      <PracticeRecordPanel record={record} onChange={setRecord} />

      <Reveal className="mb-14 flex flex-col items-center text-center">
        <h2 className="gold-text font-display text-3xl font-bold tracking-tight sm:text-4xl">
          The Spell Index
        </h2>
        <div aria-hidden className="rule-gold mt-6 h-px w-40" />
      </Reveal>

      {/* Search + filters */}
      <div className="mb-12 flex flex-col items-center gap-6">
        <div className="relative w-full max-w-md">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search the index…"
            aria-label="Search spells"
            className="w-full rounded-full border border-gold/20 bg-white/[0.03] px-6 py-3 text-center font-body text-parchment/85 placeholder:text-parchment/30 transition-all duration-500 focus:border-gold/60 focus:bg-white/[0.06] focus:outline-none focus:shadow-[0_0_50px_-14px_rgba(192,152,60,0.7)]"
          />
        </div>

        {/* Where the spell comes from. Plenty of the best-known incantations
            were never in the novels, so they're worth being able to separate. */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {(["All", ...SPELL_SOURCES] as const).map((s) => {
            const on = source === s;
            const count =
              s === "All"
                ? SPELLS.length
                : SPELLS.filter((sp) => sourceOf(sp) === s).length;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSource(s)}
                aria-pressed={on}
                className={`tap rounded-full border px-4 py-1.5 font-display text-[0.72rem] uppercase tracking-[0.2em] ${
                  on
                    ? "border-gold/70 bg-gold/15 text-gold-soft shadow-[0_0_30px_-12px_rgba(192,152,60,0.9)]"
                    : "border-white/10 text-parchment/45 hover:border-gold/30 hover:text-parchment/80"
                }`}
              >
                {s === "All" ? "Every Source" : s}
                <span className="ml-2 text-parchment/30">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {(["All", ...SPELL_TYPES] as const).map((t) => {
            const on = type === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                aria-pressed={on}
                className={`tap rounded-full border px-4 py-1.5 font-display text-[0.72rem] uppercase tracking-[0.2em] ${
                  on
                    ? "border-gold/70 bg-gold/15 text-gold-soft shadow-[0_0_30px_-12px_rgba(192,152,60,0.9)]"
                    : "border-white/10 text-parchment/45 hover:border-gold/30 hover:text-parchment/80"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-24 text-center font-body text-xl italic text-parchment/40">
          No such spell in this edition. Try another name.
        </p>
      ) : (
        // `auto-rows-fr` forces every row to a single shared height, so cards
        // in a row always match no matter how long their descriptions run.
        // One column on phones, two from 640px, three only once there is
        // genuinely room at 1280px.
        <div
          key={`${type}-${source}`}
          className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filtered.map((spell, i) => {
            const columns = 3;
            return (
              // Stagger by column so each row sweeps in left to right.
              <Reveal
                key={spell.id}
                delay={(i % columns) * 90}
                className="h-full"
              >
                <SpellCard
                  spell={spell}
                  onSelect={setActive}
                  best={record[spell.id]?.best}
                />
              </Reveal>
            );
          })}
        </div>
      )}

      {active && (
        <PracticeOverlay
          spell={active}
          onClose={() => setActive(null)}
          onScored={refreshRecord}
        />
      )}
    </section>
  );
}
