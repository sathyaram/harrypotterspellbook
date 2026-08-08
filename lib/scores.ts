/**
 * Practice record, kept in localStorage.
 *
 * No accounts, no server — a visitor's results live in their own browser and
 * nowhere else. Bumping STORAGE_KEY's version suffix retires old data cleanly.
 */

const STORAGE_KEY = "grimoire.practice.v1";

export type SpellRecord = {
  /** Best accuracy achieved, 0–1. */
  best: number;
  /** Grade earned at that best attempt. */
  grade: string;
  attempts: number;
  /** Epoch ms of the most recent attempt. */
  last: number;
};

export type PracticeRecord = Record<string, SpellRecord>;

export function loadRecord(): PracticeRecord {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as PracticeRecord;
  } catch {
    // Corrupt or unavailable storage (private mode, quota) — start fresh
    // rather than taking the page down over it.
    return {};
  }
}

/**
 * Fold one attempt into the record and return the updated copy.
 * Only the best score is kept, but every attempt is counted.
 */
export function recordAttempt(
  spellId: string,
  score: number,
  grade: string,
): PracticeRecord {
  const record = loadRecord();
  const previous = record[spellId];

  const next: SpellRecord = {
    best: Math.max(previous?.best ?? 0, score),
    // Keep the grade that goes with the best score, not the latest one.
    grade: !previous || score > previous.best ? grade : previous.grade,
    attempts: (previous?.attempts ?? 0) + 1,
    last: Date.now(),
  };

  const updated = { ...record, [spellId]: next };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    /* storage full or blocked — the in-memory copy is still correct */
  }
  return updated;
}

export function clearRecord(): PracticeRecord {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to do */
  }
  return {};
}

/** Overall standing across everything attempted so far. */
export function summarise(record: PracticeRecord) {
  const entries = Object.entries(record);
  const mastered = entries.filter(([, r]) => r.best >= 0.8).length;
  const attempts = entries.reduce((sum, [, r]) => sum + r.attempts, 0);
  const average =
    entries.length === 0
      ? 0
      : entries.reduce((sum, [, r]) => sum + r.best, 0) / entries.length;

  return { practised: entries.length, mastered, attempts, average };
}
