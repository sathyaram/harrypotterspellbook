/**
 * What a spell *looks like* when it works.
 *
 * Rather than animating 88 spells individually, spells are grouped by physical
 * behaviour. Incendio, Confringo and Fiendfyre are all fire — they differ in
 * scale and violence, not in kind, so they share one simulation with different
 * parameters. This keeps the number of things to get right small enough to
 * actually get right.
 *
 * Anything unmapped falls back to `swirl`, which is deliberately generic: a
 * plausible bloom of the spell's own colour. It reads as "something happened"
 * without pretending to depict an effect nobody has modelled yet.
 */

export type EffectKind =
  | "fire"
  | "water"
  | "ice"
  | "beam"
  | "light"
  | "shield"
  | "lift"
  | "vanish"
  | "nature"
  | "swirl";

/** Tunables handed straight to the particle shader as uniforms. */
export type EffectPreset = {
  /** Particles emitted. */
  count: number;
  /** Initial outward speed, in world units per second. */
  speed: number;
  /** How wide the emission cone opens. 1 = fully spherical. */
  spread: number;
  /** Downward pull. Negative rises (fire, light). */
  gravity: number;
  /** Amplitude of the curl-ish wander applied over a particle's life. */
  turbulence: number;
  /** Seconds a particle lives. */
  life: number;
  /** Point size in world units before attenuation. */
  size: number;
  /** Blend from the spell's colour toward this as a particle ages. */
  fadeTo: [number, number, number];
  /** Seconds the whole effect runs before it is torn down. */
  duration: number;
};

export const EFFECT_PRESETS: Record<EffectKind, EffectPreset> = {
  // Rises, wanders, cools from the spell colour toward ember red then smoke.
  fire: {
    count: 1400,
    speed: 1.5,
    spread: 0.42,
    gravity: -1.9,
    turbulence: 1.5,
    life: 1.5,
    size: 0.1,
    fadeTo: [0.35, 0.04, 0.0],
    duration: 2.6,
  },
  // Falls, clumps, loses energy fast.
  water: {
    count: 1100,
    speed: 2.6,
    spread: 0.3,
    gravity: 3.4,
    turbulence: 0.35,
    life: 1.5,
    size: 0.07,
    fadeTo: [0.1, 0.4, 0.75],
    duration: 2.4,
  },
  // Crystalline shards: fast out, almost no drift, holds its colour.
  ice: {
    count: 900,
    speed: 2.2,
    spread: 0.75,
    gravity: 0.5,
    turbulence: 0.12,
    life: 1.5,
    size: 0.075,
    fadeTo: [0.75, 0.95, 1.0],
    duration: 2.3,
  },
  // Impact spray for projectile spells — the bolt itself is drawn separately.
  beam: {
    count: 800,
    speed: 4.2,
    spread: 0.85,
    gravity: 1.1,
    turbulence: 0.5,
    life: 1.0,
    size: 0.075,
    fadeTo: [1.0, 1.0, 1.0],
    duration: 2.0,
  },
  // Slow, buoyant, weightless motes.
  light: {
    count: 1000,
    speed: 1.0,
    spread: 1.0,
    gravity: -0.28,
    turbulence: 0.45,
    life: 2.2,
    size: 0.085,
    fadeTo: [1.0, 0.98, 0.85],
    duration: 3.0,
  },
  // Sparse sparks skating over the dome that does the real work.
  shield: {
    count: 500,
    speed: 0.6,
    spread: 1.0,
    gravity: 0,
    turbulence: 0.2,
    life: 1.8,
    size: 0.06,
    fadeTo: [0.8, 0.95, 1.0],
    duration: 2.8,
  },
  // Everything drifts upward, nothing falls.
  lift: {
    count: 700,
    speed: 0.75,
    spread: 0.55,
    gravity: -1.5,
    turbulence: 0.3,
    life: 2.0,
    size: 0.075,
    fadeTo: [1.0, 1.0, 1.0],
    duration: 2.8,
  },
  // Collapses inward instead of blowing outward (handled by negative speed).
  vanish: {
    count: 900,
    speed: -2.4,
    spread: 1.0,
    gravity: 0,
    turbulence: 0.3,
    life: 1.4,
    size: 0.07,
    fadeTo: [0.25, 0.2, 0.35],
    duration: 2.2,
  },
  // Scatters and settles, like seed or wings.
  nature: {
    count: 800,
    speed: 1.9,
    spread: 0.9,
    gravity: 0.7,
    turbulence: 1.1,
    life: 2.0,
    size: 0.085,
    fadeTo: [0.35, 0.7, 0.3],
    duration: 2.8,
  },
  // The honest fallback.
  swirl: {
    count: 900,
    speed: 1.8,
    spread: 1.0,
    gravity: 0.25,
    turbulence: 0.7,
    life: 1.6,
    size: 0.08,
    fadeTo: [1.0, 1.0, 1.0],
    duration: 2.4,
  },
};

/**
 * Spell id → effect. Only spells whose behaviour is genuinely depicted are
 * listed; everything else falls through to `swirl`.
 */
const EFFECT_BY_SPELL: Record<string, EffectKind> = {
  // Fire
  incendio: "fire",
  confringo: "fire",
  fiendfyre: "fire",
  bombarda: "fire",
  "bombarda-maxima": "fire",
  flagrate: "fire",

  // Water and ice
  aguamenti: "water",
  glacius: "ice",
  immobulus: "ice",

  // Projectiles — a travelling bolt, then an impact
  expelliarmus: "beam",
  stupefy: "beam",
  reducto: "beam",
  sectumsempra: "beam",
  "avada-kedavra": "beam",
  "everte-statum": "beam",
  flipendo: "beam",
  depulso: "beam",
  "arania-exumai": "beam",
  oppugno: "beam",
  relashio: "beam",

  // Light
  lumos: "light",
  "lumos-maxima": "light",
  "expecto-patronum": "light",
  verdimillious: "light",
  "homenum-revelio": "light",
  "specialis-revelio": "light",

  // Shields and wards
  protego: "shield",
  "protego-totalum": "shield",
  "protego-maxima": "shield",
  "fianto-duri": "shield",
  "repello-inimicum": "shield",
  "salvio-hexia": "shield",
  "repello-muggletum": "shield",

  // Lifting
  "wingardium-leviosa": "lift",
  levicorpus: "lift",
  mobilicorpus: "lift",
  engorgio: "lift",
  ventus: "lift",

  // Undoing
  evanesco: "vanish",
  obliviate: "vanish",
  nox: "vanish",
  reducio: "vanish",
  "finite-incantatem": "vanish",
  deletrius: "vanish",

  // Living things and growth
  avis: "nature",
  orchideous: "nature",
  serpensortia: "nature",
  herbivicus: "nature",
  incarcerous: "nature",
};

/**
 * Deterministic PRNG (mulberry32). Particle layouts are built inside useMemo,
 * and useMemo is a performance hint rather than a guarantee — React may discard
 * and recompute it. With Math.random that would silently rearrange every
 * particle mid-effect. Seeding from the cast counter keeps each cast pure and
 * reproducible while still looking different from the last one.
 */
export function makeRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function effectFor(spellId: string): EffectKind {
  return EFFECT_BY_SPELL[spellId] ?? "swirl";
}

/** Spells with a purpose-built effect rather than the generic fallback. */
export const DEPICTED_SPELL_COUNT = Object.keys(EFFECT_BY_SPELL).length;
