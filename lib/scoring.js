/**
 * Pure grading logic, kept free of framework/database code so it can be unit tested.
 *
 * @param {Array<{answer: string, points?: number}>} questions
 * @param {Record<string|number, string>} answers  question index -> selected option text
 * @param {number} passingScore percentage needed to pass (0–100)
 */
export function gradeAttempt(questions, answers = {}, passingScore = 0) {
  let pointsEarned = 0;
  let pointsTotal = 0;
  let correct = 0;

  const breakdown = questions.map((q, i) => {
    const points = Number.isFinite(q.points) && q.points > 0 ? q.points : 1;
    const selected = answers[i] ?? answers[String(i)] ?? null;
    const isCorrect = selected !== null && selected === q.answer;
    pointsTotal += points;
    if (isCorrect) {
      pointsEarned += points;
      correct += 1;
    }
    return { index: i, selected, isCorrect, points };
  });

  const score = pointsTotal > 0 ? round1((pointsEarned / pointsTotal) * 100) : 0;

  return {
    score,
    pointsEarned,
    pointsTotal,
    correct,
    total: questions.length,
    passed: score >= passingScore,
    breakdown,
  };
}

export const round1 = (n) => Math.round(n * 10) / 10;

/**
 * Applies the quiz's tab-switch rule to a raw score.
 * Only the "penalize" policy changes the score; "flag" and "auto_submit" just flag.
 */
export function applyTabSwitchRule(rawScore, tabSwitches, rules = {}) {
  const policy = rules.tabSwitchPolicy || "off";
  const switches = Math.max(0, tabSwitches || 0);
  const flagged = policy !== "off" && switches > 0;
  let penalty = 0;
  if (policy === "penalize" && switches > 0) {
    penalty = Math.min(rawScore, round1(switches * (rules.tabSwitchPenalty || 0)));
  }
  return { score: round1(Math.max(0, rawScore - penalty)), penalty, flagged };
}

/** Deterministic Fisher–Yates shuffle of [0..n-1] (seeded so a resumed attempt keeps its order). */
export function seededOrder(n, seed) {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = hashSeed(String(seed));
  for (let i = n - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Summary statistics for a set of scores (0–100).
 */
export function summarize(scores) {
  if (!scores.length) return { count: 0, average: 0, median: 0, highest: 0, lowest: 0 };
  const sorted = [...scores].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    count: scores.length,
    average: round1(scores.reduce((a, b) => a + b, 0) / scores.length),
    median: round1(median),
    highest: sorted[sorted.length - 1],
    lowest: sorted[0],
  };
}

/** Buckets scores into 10 bands: 0–9, 10–19, … 90–100. */
export function distribution(scores) {
  const bands = Array.from({ length: 10 }, (_, i) => ({ from: i * 10, to: i === 9 ? 100 : i * 10 + 9, count: 0 }));
  for (const s of scores) bands[Math.min(9, Math.floor(s / 10))].count += 1;
  return bands;
}
