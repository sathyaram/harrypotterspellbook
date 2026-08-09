"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GESTURES, scoreStroke, strokeLength, type Point } from "@/lib/gestures";
import { effectFor } from "@/lib/effects";
import { recordAttempt } from "@/lib/scores";
import { GESTURE_LABELS, type Spell } from "@/lib/spells";
import { gestureToPath } from "./SpellCard";
import WandScene, {
  type CastEffect,
  type PointerState,
} from "./three/WandScene";

/** Minimum arc length (in half-heights) before we treat a stroke as a real attempt. */
const MIN_STROKE = 0.35;
/** Only record a new sample once the wand has travelled this far. */
const SAMPLE_STEP = 0.02;
/** Movement while held that counts as a drag rather than a click-to-begin. */
const DRAG_THRESHOLD = 0.1;
/** Must match the .overlay-out animation duration in globals.css. */
const EXIT_MS = 520;
const PASS_MARK = 0.65;

type Result = { score: number; grade: string; note: string; passed: boolean };

function grade(score: number): Result {
  if (score >= 0.92)
    return {
      score,
      grade: "Outstanding",
      note: "Textbook wandwork. Flitwick would award points.",
      passed: true,
    };
  if (score >= 0.8)
    return {
      score,
      grade: "Exceeds Expectations",
      note: "Clean and confident. The magic took hold at once.",
      passed: true,
    };
  if (score >= PASS_MARK)
    return {
      score,
      grade: "Acceptable",
      note: "It worked — though the movement wandered near the end.",
      passed: true,
    };
  if (score >= 0.45)
    return {
      score,
      grade: "Poor",
      note: "A few sparks, nothing more. Follow the guide more closely.",
      passed: false,
    };
  if (score >= 0.25)
    return {
      score,
      grade: "Dreadful",
      note: "The wand shuddered and gave up. Try the shape again, slowly.",
      passed: false,
    };
  return {
    score,
    grade: "Troll",
    note: "Nothing happened at all. That was not the movement.",
    passed: false,
  };
}

export default function PracticeOverlay({
  spell,
  onClose,
}: {
  spell: Spell;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const pointer = useRef<PointerState>({ x: 0, y: 0, down: false });
  const casting = useRef(false);
  const raw = useRef<Point[]>([]);
  /** Where the current press began, used to tell a drag from a click. */
  const pressOrigin = useRef<Point | null>(null);

  const [stroke, setStroke] = useState<Point[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [effect, setEffect] = useState<CastEffect | null>(null);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [closing, setClosing] = useState(false);
  /**
   * True while the pointer is over one of the panel's controls. The buttons sit
   * outside the drawing surface, so they swallow pointermove — without this the
   * wand freezes at its last position, sitting on top of the very button you
   * were reaching for.
   */
  const [overControl, setOverControl] = useState(false);

  const controlHover = {
    onPointerEnter: () => setOverControl(true),
    onPointerLeave: () => setOverControl(false),
  };

  const exitTimer = useRef<number | null>(null);

  /**
   * Play the dissolve, then actually unmount. Held in a ref as well as a
   * callback so the Escape handler below can reach it without re-binding the
   * listener every render.
   */
  const requestClose = useCallback(() => {
    if (exitTimer.current !== null) return; // already on the way out

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    setClosing(true);
    casting.current = false;
    exitTimer.current = window.setTimeout(onClose, EXIT_MS);
  }, [onClose]);

  // Assigned in an effect, not during render: mutating a ref while rendering
  // is a React rule violation and can tear under concurrent rendering.
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  }, [requestClose]);

  useEffect(() => {
    return () => {
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
    };
  }, []);

  // Lock the page behind the overlay, trap the focus inside it, and hand focus
  // back to whatever opened it on the way out — otherwise a keyboard user tabs
  // straight into the index sitting behind the dialog.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Let the background canvas stand down — it's fully covered while we're up.
    const announce = (open: boolean) =>
      window.dispatchEvent(
        new CustomEvent("grimoire:overlay", { detail: { open } }),
      );
    announce(true);

    const focusable = () =>
      Array.from(
        dialog.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => !el.hasAttribute("disabled"));

    closeButton.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        requestCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      announce(false);
      opener?.focus?.();
    };
  }, [onClose]);

  /** Client coords → space normalized by half-height, so shapes keep their aspect. */
  const toLocal = useCallback((clientX: number, clientY: number): Point => {
    const rect = surface.current!.getBoundingClientRect();
    const half = rect.height / 2;
    return {
      x: (clientX - rect.left - rect.width / 2) / half,
      y: -(clientY - rect.top - rect.height / 2) / half,
    };
  }, []);

  /** Score whatever has been drawn and end the stroke. */
  const finish = useCallback(() => {
    casting.current = false;
    pointer.current.down = false;

    const pts = raw.current;
    if (pts.length < 6 || strokeLength(pts) < MIN_STROKE) {
      setResult({
        score: 0,
        grade: "Troll",
        note: "The wand barely moved. Draw the whole movement in one stroke.",
        passed: false,
      });
      return;
    }

    const score = scoreStroke(pts, GESTURES[spell.gesture]);
    const outcome = grade(score);
    setResult(outcome);
    recordAttempt(spell.id, score, outcome.grade);

    if (outcome.passed) {
      // Fire the effect from where the stroke finished, thrown along the
      // final segment — so the spell goes where you flicked it.
      const last = pts[pts.length - 1];
      const prev = pts[Math.max(0, pts.length - 4)];
      setEffect((e) => ({
        kind: effectFor(spell.id),
        origin: [last.x, last.y],
        direction: [last.x - prev.x, last.y - prev.y],
        trigger: (e?.trigger ?? 0) + 1,
      }));
      // Let the effect take over from the drawn line.
      window.setTimeout(() => setStroke([]), 260);
    }
  }, [spell.gesture, spell.id]);

  // Two ways in, because holding a trackpad button down while tracing a shape
  // is genuinely awkward: press-and-drag like a mouse, OR click once to begin,
  // move freely with nothing held, and click again to finish.
  const handleDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const p = toLocal(e.clientX, e.clientY);
      pointer.current = { ...p, down: true };

      if (casting.current) {
        finish();
        return;
      }

      try {
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      } catch {
        /* synthetic or already-released pointer — capture is only an optimisation */
      }
      casting.current = true;
      pressOrigin.current = p;
      raw.current = [p];
      setStroke([p]);
      setResult(null);
      setHasDrawn(true);
    },
    [finish, toLocal],
  );

  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const p = toLocal(e.clientX, e.clientY);
      pointer.current.x = p.x;
      pointer.current.y = p.y;
      if (!casting.current) return;

      const last = raw.current[raw.current.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= SAMPLE_STEP) {
        raw.current.push(p);
        setStroke([...raw.current]);
      }
    },
    [toLocal],
  );

  const handleUp = useCallback(() => {
    if (!casting.current) return;
    pointer.current.down = false;

    // Travelled a real distance with the button held → that was a drag, so the
    // stroke is done. Barely moved → treat it as "click to begin" and keep
    // recording until the next click.
    const origin = pressOrigin.current;
    const last = raw.current[raw.current.length - 1];
    const travelled =
      origin && last ? Math.hypot(last.x - origin.x, last.y - origin.y) : 0;

    if (travelled > DRAG_THRESHOLD) finish();
  }, [finish]);

  const reset = useCallback(() => {
    raw.current = [];
    setStroke([]);
    setResult(null);
  }, []);

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`Practise ${spell.incantation}`}
      className={`fixed inset-0 z-50 ${closing ? "overlay-out" : "animate-rise"}`}
    >
      {/* Backdrop: an opaque base so the index behind is fully hidden, then a
          wash of the spell's own colour over the top. */}
      <div className="absolute inset-0 bg-[#03040a]" />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 65% at 50% 50%, color-mix(in srgb, ${spell.color} 16%, transparent), transparent 72%)`,
        }}
      />

      {/* The 3D scene */}
      <div className="pointer-events-none absolute inset-0">
        <WandScene
          color={spell.color}
          gesture={spell.gesture}
          pointer={pointer}
          casting={casting}
          stroke={stroke}
          effect={effect}
          closing={closing}
          sheathed={overControl}
        />
      </div>

      {/* Drawing surface — sits above the canvas and captures the wand. Goes
          inert once we're dissolving, so a stray click can't start a stroke
          the user will never get to finish. */}
      <div
        ref={surface}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        className={`absolute inset-0 cursor-none touch-none ${closing ? "pointer-events-none" : ""}`}
      />

      {/* Panel — transparent to the pointer except for its controls. */}
      <div
        className={`pointer-events-none absolute inset-0 flex flex-col justify-between p-6 sm:p-10 ${closing ? "panel-out" : ""}`}
      >
        <div className="flex items-start justify-between gap-6">
          <div className="max-w-sm">
            <span
              className="inline-block rounded-full border px-2.5 py-1 font-display text-[0.68rem] uppercase tracking-[0.2em]"
              style={{
                color: spell.color,
                borderColor: `color-mix(in srgb, ${spell.color} 40%, transparent)`,
              }}
            >
              {spell.type}
            </span>
            <h2
              className="mt-4 font-display text-3xl font-bold leading-tight sm:text-5xl"
              style={{ color: spell.color, textShadow: `0 0 60px ${spell.color}55` }}
            >
              {spell.incantation}
            </h2>
            <p className="mt-2 font-display text-[0.75rem] uppercase tracking-[0.24em] text-parchment/45">
              {spell.effect}
            </p>
            <p className="mt-4 hidden max-w-xs text-base leading-relaxed text-parchment/60 sm:block">
              {spell.description}
            </p>
          </div>

          <button
            ref={closeButton}
            type="button"
            onClick={requestClose}
            {...controlHover}
            className="tap pointer-events-auto cursor-pointer rounded-full border border-white/15 px-5 py-2 font-display text-[0.72rem] uppercase tracking-[0.24em] text-parchment/60 hover:border-gold/60 hover:text-gold-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
          >
            Close · Esc
          </button>
        </div>

        {/* Result, centred */}
        {result && (
          <div className="pointer-events-none flex flex-1 items-center justify-center">
            <div key={result.grade + result.score} className="animate-rise text-center">
              <p
                className="font-display text-4xl font-black tracking-tight sm:text-6xl"
                style={{
                  color: result.passed ? spell.color : "#8a8298",
                  textShadow: result.passed ? `0 0 70px ${spell.color}` : "none",
                }}
              >
                {result.grade}
              </p>
              <p className="mt-3 font-display text-sm uppercase tracking-[0.35em] text-parchment/45">
                {Math.round(result.score * 100)}% accuracy
              </p>
              <p className="mt-4 max-w-sm text-base italic text-parchment/60">
                {result.note}
              </p>
              <button
                type="button"
                onClick={reset}
                {...controlHover}
                className="tap pointer-events-auto mt-7 cursor-pointer rounded-full border border-gold/35 bg-gold/5 px-6 py-2.5 font-display text-[0.72rem] uppercase tracking-[0.28em] text-gold-soft hover:border-gold/80 hover:bg-gold/10"
              >
                Cast again
              </button>
            </div>
          </div>
        )}

        {/* Footer: the movement to trace */}
        <div className="flex items-end justify-between gap-6">
          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 100 100"
              aria-hidden
              className="h-16 w-16 shrink-0 rounded-lg border border-white/10 bg-white/[0.03]"
            >
              <path
                d={gestureToPath(spell.gesture)}
                fill="none"
                stroke={spell.color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.85}
              />
            </svg>
            <div>
              <p className="font-display text-[0.7rem] uppercase tracking-[0.24em] text-parchment/40">
                Wand movement
              </p>
              <p className="mt-1 font-display text-base text-parchment/85">
                {GESTURE_LABELS[spell.gesture] ?? spell.gesture}
              </p>
            </div>
          </div>

          {!hasDrawn && (
            <p className="animate-flicker max-w-[17rem] text-right text-base italic leading-relaxed text-parchment/50">
              Trace the glowing path in one unbroken movement — either press and
              drag, or click once to begin and click again to finish.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
