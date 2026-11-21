import { describe, expect, it } from "vitest";
import { applyTabSwitchRule, distribution, gradeAttempt, seededOrder, summarize } from "@/lib/scoring";

describe("applyTabSwitchRule", () => {
  it("leaves the score alone when tracking is off", () => {
    expect(applyTabSwitchRule(80, 5, { tabSwitchPolicy: "off" })).toEqual({ score: 80, penalty: 0, flagged: false });
  });

  it("flags without changing the score", () => {
    expect(applyTabSwitchRule(80, 2, { tabSwitchPolicy: "flag" })).toEqual({ score: 80, penalty: 0, flagged: true });
  });

  it("deducts per switch when penalizing", () => {
    expect(applyTabSwitchRule(80, 3, { tabSwitchPolicy: "penalize", tabSwitchPenalty: 10 })).toEqual({ score: 50, penalty: 30, flagged: true });
  });

  it("never goes below zero", () => {
    const r = applyTabSwitchRule(20, 5, { tabSwitchPolicy: "penalize", tabSwitchPenalty: 10 });
    expect(r.score).toBe(0);
    expect(r.penalty).toBe(20);
  });

  it("doesn't flag a clean attempt", () => {
    expect(applyTabSwitchRule(90, 0, { tabSwitchPolicy: "penalize", tabSwitchPenalty: 10 }).flagged).toBe(false);
  });
});

const questions = [
  { answer: "A", points: 1 },
  { answer: "B", points: 2 },
  { answer: "C", points: 1 },
];

describe("gradeAttempt", () => {
  it("scores by points, not question count", () => {
    const r = gradeAttempt(questions, { 0: "A", 1: "B", 2: "X" }, 60);
    expect(r.pointsEarned).toBe(3);
    expect(r.pointsTotal).toBe(4);
    expect(r.score).toBe(75);
    expect(r.correct).toBe(2);
    expect(r.passed).toBe(true);
  });

  it("treats unanswered questions as wrong", () => {
    const r = gradeAttempt(questions, {}, 50);
    expect(r.score).toBe(0);
    expect(r.passed).toBe(false);
    expect(r.breakdown.every((b) => b.selected === null && !b.isCorrect)).toBe(true);
  });

  it("accepts string keys for answers", () => {
    expect(gradeAttempt(questions, { "1": "B" }).pointsEarned).toBe(2);
  });

  it("passes exactly at the pass mark", () => {
    const r = gradeAttempt([{ answer: "A" }, { answer: "B" }], { 0: "A" }, 50);
    expect(r.score).toBe(50);
    expect(r.passed).toBe(true);
  });

  it("defaults missing or invalid points to 1", () => {
    const r = gradeAttempt([{ answer: "A" }, { answer: "B", points: -3 }], { 0: "A", 1: "B" });
    expect(r.pointsTotal).toBe(2);
  });

  it("handles an empty quiz", () => {
    expect(gradeAttempt([], {}).score).toBe(0);
  });
});

describe("seededOrder", () => {
  it("is a permutation", () => {
    const order = seededOrder(20, "abc");
    expect([...order].sort((a, b) => a - b)).toEqual([...Array(20).keys()]);
  });

  it("is deterministic for the same seed so resumed attempts keep their order", () => {
    expect(seededOrder(10, "attempt-1")).toEqual(seededOrder(10, "attempt-1"));
  });

  it("differs between seeds", () => {
    expect(seededOrder(10, "a")).not.toEqual(seededOrder(10, "b"));
  });
});

describe("summarize / distribution", () => {
  it("computes average, median and range", () => {
    expect(summarize([40, 60, 80, 100])).toEqual({ count: 4, average: 70, median: 70, highest: 100, lowest: 40 });
  });

  it("returns zeros for no scores", () => {
    expect(summarize([]).count).toBe(0);
  });

  it("puts 100 in the top band", () => {
    const bands = distribution([0, 9.9, 10, 95, 100]);
    expect(bands[0].count).toBe(2);
    expect(bands[1].count).toBe(1);
    expect(bands[9].count).toBe(2);
  });
});
