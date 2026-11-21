"use client";

import { useState } from "react";
import { Bubble, letterFor } from "@/components/ui";
import { cn } from "@/lib/format";

const QUESTIONS = [
  {
    prompt: "A train travels 180 km in 2 hours 30 minutes. What is its average speed?",
    options: ["60 km/h", "72 km/h", "75 km/h", "90 km/h"],
    answer: 1,
    explanation: "2 hours 30 minutes is 2.5 hours, and 180 ÷ 2.5 = 72.",
  },
  {
    prompt: "A customer asks for a refund outside the policy window. What should you do first?",
    options: [
      "Refuse, the policy is clear",
      "Refund immediately to keep them happy",
      "Check the order history and escalate if there's a valid reason",
      "Ask them to email support instead",
    ],
    answer: 2,
    explanation: "Policy matters, but context decides. Look at the facts, then follow the escalation path.",
  },
];

/**
 * A live answer-sheet question for the landing page hero.
 * Picking a bubble fills it in, then marks the sheet like a grader would.
 */
export default function SampleQuestion() {
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState(null);
  const q = QUESTIONS[qi];
  const answered = picked !== null;
  const right = picked === q.answer;

  const stateFor = (i) => {
    if (!answered) return "empty";
    if (i === q.answer) return i === picked ? "correct" : "missed";
    if (i === picked) return "wrong";
    return "empty";
  };

  return (
    <div className="ruled relative rounded-[var(--radius-panel)] border border-line-strong bg-card p-5 shadow-[var(--shadow-lift)] sm:p-7">
      {/* The red margin line of exam paper */}
      <span aria-hidden className="absolute inset-y-0 left-10 w-px bg-pen/35 sm:left-12" />

      <div className="relative pl-8 sm:pl-10">
        <div className="flex items-baseline justify-between gap-3 text-sm text-muted">
          <span>Question {qi + 1} of {QUESTIONS.length}</span>
          <span className="tabular">1 mark</span>
        </div>

        <p className="mt-3 font-display text-lg font-semibold leading-snug sm:text-xl">{q.prompt}</p>

        <fieldset className="mt-5">
          <legend className="sr-only">Choose an answer</legend>
          <ul className="space-y-2">
            {q.options.map((opt, i) => (
              <li key={opt}>
                <button
                  type="button"
                  disabled={answered}
                  onClick={() => setPicked(i)}
                  aria-pressed={picked === i}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[var(--radius-control)] border px-3 py-2.5 text-left text-[15px] transition-colors",
                    answered
                      ? i === q.answer
                        ? "border-pass/40 bg-pass-soft"
                        : i === picked
                          ? "border-pen/40 bg-pen-soft"
                          : "border-transparent"
                      : "border-transparent hover:border-line-strong hover:bg-paper"
                  )}
                >
                  <Bubble letter={letterFor(i)} state={stateFor(i)} />
                  <span>{opt}</span>
                </button>
              </li>
            ))}
          </ul>
        </fieldset>

        <div aria-live="polite" className="mt-5 min-h-[4.5rem]">
          {answered ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className={cn("font-display text-lg font-semibold", right ? "text-pass" : "text-pen")}>
                  {right ? "Correct, 1 of 1 marks" : "Not quite, 0 of 1 marks"}
                </p>
                <p className="mt-0.5 text-sm text-ink-2">{q.explanation}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPicked(null);
                  setQi((qi + 1) % QUESTIONS.length);
                }}
                className="shrink-0 rounded-[var(--radius-control)] border border-line-strong bg-card px-3 py-1.5 text-sm font-semibold hover:border-ink-2"
              >
                Next question
              </button>
            </div>
          ) : (
            <p className="text-sm text-muted">Pick an answer. This is exactly what your students or team will see.</p>
          )}
        </div>
      </div>
    </div>
  );
}
