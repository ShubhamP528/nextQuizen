import { Badge, Bubble, Card, letterFor } from "@/components/ui";
import { cn } from "@/lib/format";

/**
 * The marked answer sheet: correct answers filled green, a wrong pick
 * filled in red pen, and a missed correct answer shown dashed.
 */
export default function AnswerReview({ questions, viewer }) {
  const whose = viewer ? `${viewer}'s answer` : "Your answer";

  return (
    <ol className="space-y-4">
      {questions.map((q, n) => {
        const status = !q.selected ? "skipped" : q.isCorrect ? "correct" : "wrong";
        return (
          <li key={q.index}>
            <Card as="article" aria-labelledby={`rq-${q.index}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-2 tabular">Question {n + 1}</p>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] text-muted tabular">
                    {q.isCorrect ? q.points : 0}/{q.points} {q.points === 1 ? "point" : "points"}
                  </span>
                  {status === "correct" && <Badge tone="pass">Correct</Badge>}
                  {status === "wrong" && <Badge tone="fail">Incorrect</Badge>}
                  {status === "skipped" && <Badge>Not answered</Badge>}
                </div>
              </div>

              <p id={`rq-${q.index}`} className="mt-3 whitespace-pre-wrap text-[17px] leading-relaxed text-ink">
                {q.question}
              </p>

              <ul className="mt-4 space-y-2" aria-label="Options">
                {q.options.map((opt, i) => {
                  const isAnswer = opt === q.answer;
                  const isPick = opt === q.selected;
                  const state = isAnswer ? (isPick ? "correct" : "missed") : isPick ? "wrong" : "empty";
                  return (
                    <li
                      key={i}
                      className={cn(
                        "flex items-center gap-3 rounded-[var(--radius-control)] border px-3 py-2.5",
                        state === "correct" && "border-pass/30 bg-pass-soft",
                        state === "missed" && "border-dashed border-pass/50",
                        state === "wrong" && "border-pen/30 bg-pen-soft",
                        state === "empty" && "border-transparent"
                      )}
                    >
                      <Bubble letter={letterFor(i)} state={state} size="sm" />
                      <span className={cn("min-w-0 flex-1 whitespace-pre-wrap text-[15px]", state === "empty" && "text-ink-2")}>{opt}</span>
                      {(isPick || isAnswer) && (
                        <span className={cn("shrink-0 text-[12px] font-semibold", isAnswer ? "text-pass" : "text-pen")}>
                          {isPick && isAnswer ? `${whose}, correct` : isPick ? whose : "Correct answer"}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>

              {q.explanation && (
                <div className="mt-4 border-l-2 border-brand pl-3">
                  <p className="text-[13px] font-semibold text-brand-strong">Why</p>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-2">{q.explanation}</p>
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
