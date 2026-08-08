/**
 * Wand-movement gestures.
 *
 * Every gesture is a single unbroken stroke stored as points in normalized
 * screen space: x to the right, y up, both roughly within [-1, 1].
 *
 * Scoring uses a trimmed-down $1 Unistroke Recognizer: resample both strokes to
 * the same number of points, centre them, scale them to a common size, then
 * average the distance between corresponding points. Rotation is deliberately
 * NOT normalized away — flicking upward instead of downward should be wrong.
 */

export type Point = { x: number; y: number };

const TAU = Math.PI * 2;

/** Walk a polyline of corner points, emitting `count` evenly spaced samples. */
function fromCorners(corners: Point[], count = 64): Point[] {
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 1; i < corners.length; i++) {
    const d = Math.hypot(
      corners[i].x - corners[i - 1].x,
      corners[i].y - corners[i - 1].y,
    );
    segLengths.push(d);
    total += d;
  }

  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    let target = (i / (count - 1)) * total;
    let seg = 0;
    while (seg < segLengths.length - 1 && target > segLengths[seg]) {
      target -= segLengths[seg];
      seg++;
    }
    const t = segLengths[seg] === 0 ? 0 : target / segLengths[seg];
    out.push({
      x: corners[seg].x + (corners[seg + 1].x - corners[seg].x) * t,
      y: corners[seg].y + (corners[seg + 1].y - corners[seg].y) * t,
    });
  }
  return out;
}

/** Sample a parametric curve over t in [0, 1]. */
function fromCurve(fn: (t: number) => Point, count = 64): Point[] {
  return Array.from({ length: count }, (_, i) => fn(i / (count - 1)));
}

export const GESTURES: Record<string, Point[]> = {
  // A short, sharp diagonal jab — the everyday duelling flick.
  flick: fromCorners([
    { x: -0.75, y: 0.55 },
    { x: 0.75, y: -0.55 },
  ]),

  // Straight thrust away from the caster.
  thrust: fromCorners([
    { x: 0, y: -0.85 },
    { x: 0, y: 0.85 },
  ]),

  // Swish, and flick.
  swishFlick: fromCorners([
    { x: -0.9, y: -0.1 },
    { x: 0.35, y: -0.1 },
    { x: 0.75, y: 0.75 },
  ]),

  zigzag: fromCorners([
    { x: -0.9, y: -0.5 },
    { x: -0.3, y: 0.5 },
    { x: 0.25, y: -0.5 },
    { x: 0.85, y: 0.5 },
  ]),

  bolt: fromCorners([
    { x: -0.35, y: 0.9 },
    { x: 0.15, y: 0.1 },
    { x: -0.2, y: 0.05 },
    { x: 0.35, y: -0.9 },
  ]),

  vee: fromCorners([
    { x: -0.75, y: 0.8 },
    { x: 0, y: -0.8 },
    { x: 0.75, y: 0.8 },
  ]),

  peak: fromCorners([
    { x: -0.75, y: -0.7 },
    { x: 0, y: 0.85 },
    { x: 0.75, y: -0.7 },
  ]),

  triangle: fromCorners([
    { x: 0, y: 0.85 },
    { x: 0.8, y: -0.6 },
    { x: -0.8, y: -0.6 },
    { x: 0, y: 0.85 },
  ]),

  square: fromCorners([
    { x: -0.7, y: 0.7 },
    { x: 0.7, y: 0.7 },
    { x: 0.7, y: -0.7 },
    { x: -0.7, y: -0.7 },
    { x: -0.7, y: 0.7 },
  ]),

  hook: fromCorners([
    { x: 0.1, y: 0.9 },
    { x: 0.1, y: -0.35 },
    { x: -0.15, y: -0.7 },
    { x: -0.6, y: -0.55 },
  ]),

  circle: fromCurve((t) => ({
    x: Math.sin(t * TAU) * 0.75,
    y: Math.cos(t * TAU) * 0.75,
  })),

  spiral: fromCurve((t) => {
    const a = t * TAU * 2.2;
    const r = 0.12 + t * 0.75;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }, 80),

  spiralIn: fromCurve((t) => {
    const a = t * TAU * 2.2;
    const r = 0.88 - t * 0.76;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }, 80),

  figureEight: fromCurve((t) => {
    const a = t * TAU;
    return { x: Math.sin(a) * 0.8, y: (Math.sin(2 * a) * 0.8) / 2 };
  }, 80),

  wave: fromCurve((t) => ({
    x: -0.9 + t * 1.8,
    y: Math.sin(t * TAU * 1.5) * 0.55,
  })),

  arc: fromCurve((t) => ({
    x: -0.85 + t * 1.7,
    y: Math.sin(t * Math.PI) * 0.8 - 0.35,
  })),

  ess: fromCurve((t) => {
    const a = (t - 0.5) * TAU * 0.9;
    return { x: Math.sin(a) * 0.7, y: (t - 0.5) * 1.7 };
  }),

  helix: fromCurve((t) => ({
    x: -0.85 + t * 1.7,
    y: Math.sin(t * TAU * 2.5) * 0.45,
  }), 80),

  pigtail: fromCurve((t) => {
    // Straight run that curls into a tight loop at the end.
    if (t < 0.5) return { x: -0.9 + t * 1.6, y: 0.35 };
    const a = ((t - 0.5) / 0.5) * TAU;
    return { x: -0.1 + Math.sin(a) * 0.45 + 0.45, y: 0.35 - 0.45 + Math.cos(a) * 0.45 };
  }, 80),

  star: fromCurve((t) => {
    // Five-pointed star drawn in one stroke.
    const idx = t * 5;
    const i = Math.min(4, Math.floor(idx));
    const f = idx - i;
    const pt = (n: number) => {
      const a = (-Math.PI / 2) + ((n * 2) % 5) * (TAU / 5);
      return { x: Math.cos(a) * 0.85, y: -Math.sin(a) * 0.85 };
    };
    const a0 = pt(i);
    const a1 = pt(i + 1);
    return { x: a0.x + (a1.x - a0.x) * f, y: a0.y + (a1.y - a0.y) * f };
  }, 80),

  crescent: fromCurve((t) => {
    const a = -Math.PI * 0.7 + t * Math.PI * 1.4;
    return { x: Math.cos(a) * 0.8 - 0.15, y: Math.sin(a) * 0.85 };
  }),

  slashDown: fromCorners([
    { x: -0.7, y: 0.85 },
    { x: 0.7, y: -0.85 },
  ]),

  cutThrough: fromCorners([
    { x: -0.85, y: 0.25 },
    { x: 0.85, y: 0.25 },
    { x: 0.35, y: -0.6 },
  ]),

  tapTap: fromCorners([
    { x: -0.85, y: 0 },
    { x: 0.2, y: 0 },
    { x: 0.2, y: 0.4 },
    { x: 0.2, y: -0.4 },
    { x: 0.85, y: 0 },
  ]),
};

export type GestureKey = keyof typeof GESTURES;

/* ------------------------------------------------------------------ */
/* Recognition                                                         */
/* ------------------------------------------------------------------ */

const SAMPLES = 64;

/** Re-space an arbitrary stroke into `n` points at equal arc-length intervals. */
export function resample(points: Point[], n = SAMPLES): Point[] {
  if (points.length < 2) return [];

  let pathLength = 0;
  for (let i = 1; i < points.length; i++) {
    pathLength += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    );
  }
  if (pathLength === 0) return [];

  const interval = pathLength / (n - 1);
  const out: Point[] = [points[0]];
  let accumulated = 0;
  const work = [...points];

  for (let i = 1; i < work.length; i++) {
    const d = Math.hypot(work[i].x - work[i - 1].x, work[i].y - work[i - 1].y);
    if (accumulated + d >= interval) {
      const t = (interval - accumulated) / d;
      const next = {
        x: work[i - 1].x + t * (work[i].x - work[i - 1].x),
        y: work[i - 1].y + t * (work[i].y - work[i - 1].y),
      };
      out.push(next);
      work.splice(i, 0, next);
      accumulated = 0;
    } else {
      accumulated += d;
    }
  }
  while (out.length < n) out.push(work[work.length - 1]);
  return out.slice(0, n);
}

/** Centre on the centroid and scale so the longest side of the box is 1. */
function normalize(points: Point[]): Point[] {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const centred = points.map((p) => ({ x: p.x - cx, y: p.y - cy }));

  const xs = centred.map((p) => p.x);
  const ys = centred.map((p) => p.y);
  const span = Math.max(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  );
  if (span < 1e-6) return centred;
  return centred.map((p) => ({ x: p.x / span, y: p.y / span }));
}

/** Angle from the centroid to the first point — the stroke's "indicative angle". */
function indicativeAngle(points: Point[]): number {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  return Math.atan2(points[0].y - cy, points[0].x - cx);
}

function rotateBy(points: Point[], radians: number): Point[] {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return points.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    return { x: dx * cos - dy * sin + cx, y: dx * sin + dy * cos + cy };
  });
}

/** How far the trace may be rotated off true before it stops being forgiven. */
const MAX_TILT = (32 * Math.PI) / 180;

/**
 * Compare a drawn stroke against a gesture template.
 * Returns 0–1, where 1 is a perfect trace.
 *
 * A small rotation is forgiven — drawing the same shape at a slight tilt is a
 * steady hand's problem, not a wrong movement, and it is very easy to do on a
 * trackpad. The correction is clamped to ±32° so an upside-down or sideways
 * version of the movement still fails, which is the whole point of the guide.
 */
export function scoreStroke(drawn: Point[], template: Point[]): number {
  const a = resample(drawn);
  if (a.length < SAMPLES) return 0;
  const b = resample(template);

  let na = normalize(a);
  const nb = normalize(b);

  // Nudge the drawn stroke toward the template's orientation, but only a little.
  let delta = indicativeAngle(nb) - indicativeAngle(na);
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  const correction = Math.max(-MAX_TILT, Math.min(MAX_TILT, delta));
  if (Math.abs(correction) > 1e-4) na = normalize(rotateBy(na, correction));

  let sum = 0;
  for (let i = 0; i < SAMPLES; i++) {
    sum += Math.hypot(na[i].x - nb[i].x, na[i].y - nb[i].y);
  }
  const meanDistance = sum / SAMPLES;

  // A mean point error of ~0.55 in unit-box space is essentially a miss. This
  // is deliberately generous: the guide path is a hint, not a tracing stencil.
  return Math.max(0, Math.min(1, 1 - meanDistance / 0.55));
}

/** Total on-screen length of a stroke, used to reject stray taps. */
export function strokeLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}
