"use client";

import { Bubble, Button, Field, Input, Textarea, letterFor } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { cn } from "@/lib/format";
import { MAX_OPTIONS, MIN_OPTIONS } from "./model";

function IconButton({ label, icon, onClick, disabled, className, tone }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md transition-colors disabled:opacity-30 disabled:pointer-events-none",
        tone === "danger" ? "text-muted hover:bg-pen-soft hover:text-pen" : "text-muted hover:bg-paper hover:text-ink",
        className
      )}
    >
      {icon}
    </button>
  );
}

/**
 * One question on the answer sheet. The correct answer is marked by
 * filling its bubble, the same gesture the test-taker will use.
 */
export default function QuestionEditor({ index, total, q, errors = {}, locked, onChange, onMove, onDuplicate, onRemove }) {
  const setOption = (j, text) => {
    const options = [...q.options];
    options[j] = text;
    onChange({ options });
  };

  const addOption = () => onChange({ options: [...q.options, ""] });

  const removeOption = (j) => {
    const options = q.options.filter((_, k) => k !== j);
    let answerIndex = q.answerIndex;
    if (answerIndex === j) answerIndex = -1;
    else if (answerIndex > j) answerIndex -= 1;
    onChange({ options, answerIndex });
  };

  const hasError = Object.keys(errors).length > 0;

  return (
    <article
      id={`question-${index}`}
      className={cn(
        "scroll-mt-24 rounded-[var(--radius-panel)] border bg-card",
        hasError ? "border-pen/60" : "border-line"
      )}
      aria-label={`Question ${index + 1}`}
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 sm:px-5">
        <h3 className="mr-auto font-display text-base font-semibold">
          Question <span className="tabular">{index + 1}</span>
        </h3>
        <label className="flex items-center gap-2 text-sm text-muted">
          Points
          <Input
            type="number"
            min={0.5}
            max={100}
            step={0.5}
            value={q.points}
            disabled={locked}
            onChange={(e) => onChange({ points: e.target.value })}
            className="h-8 w-[72px] px-2 text-sm tabular"
            aria-label={`Points for question ${index + 1}`}
          />
        </label>
        <div className="flex items-center">
          <IconButton
            label="Move up"
            disabled={locked || index === 0}
            onClick={() => onMove(-1)}
            icon={<Icon name="chevron" className="size-4 rotate-180" />}
          />
          <IconButton
            label="Move down"
            disabled={locked || index === total - 1}
            onClick={() => onMove(1)}
            icon={<Icon name="chevron" className="size-4" />}
          />
          <IconButton label="Duplicate question" disabled={locked} onClick={onDuplicate} icon={<Icon name="copy" className="size-4" />} />
          <IconButton
            label="Delete question"
            tone="danger"
            disabled={locked || total === 1}
            onClick={onRemove}
            icon={<Icon name="trash" className="size-4" />}
          />
        </div>
      </header>

      <div className="space-y-4 px-4 py-4 sm:px-5">
        <Field label="Question" error={errors.question}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              value={q.question}
              disabled={locked}
              placeholder="What do you want to ask?"
              onChange={(e) => onChange({ question: e.target.value })}
            />
          )}
        </Field>

        <fieldset>
          <legend className="text-sm font-semibold text-ink">Options</legend>
          <p className="mb-2 text-[13px] text-muted">Fill the bubble next to the correct answer.</p>
          <ol className="space-y-2">
            {q.options.map((opt, j) => {
              const isAnswer = q.answerIndex === j;
              return (
                <li key={j} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ answerIndex: j })}
                    disabled={locked}
                    aria-pressed={isAnswer}
                    aria-label={`Mark option ${letterFor(j)} as the correct answer`}
                    className="rounded-full disabled:cursor-not-allowed"
                  >
                    <Bubble letter={letterFor(j)} state={isAnswer ? "filled" : "empty"} />
                  </button>
                  <Input
                    value={opt}
                    disabled={locked}
                    placeholder={`Option ${letterFor(j)}`}
                    aria-label={`Option ${letterFor(j)}`}
                    onChange={(e) => setOption(j, e.target.value)}
                    className={cn(isAnswer && "border-ink/70 bg-paper font-medium")}
                  />
                  <IconButton
                    label={`Remove option ${letterFor(j)}`}
                    tone="danger"
                    disabled={locked || q.options.length <= MIN_OPTIONS}
                    onClick={() => removeOption(j)}
                    icon={<Icon name="close" className="size-4" />}
                  />
                </li>
              );
            })}
          </ol>
          {(errors.options || errors.answer) && (
            <p className="mt-2 text-[13px] font-medium text-pen" role="alert">
              {errors.options || errors.answer}
            </p>
          )}
          {!locked && q.options.length < MAX_OPTIONS && (
            <Button variant="ghost" size="sm" className="mt-2 text-brand" onClick={addOption}>
              <Icon name="plus" className="size-4" /> Add option
            </Button>
          )}
        </fieldset>

        {q.showExplanation ? (
          <Field label="Explanation" optional hint="Shown after submitting, when answers are revealed." error={errors.explanation}>
            {(p) => (
              <Textarea
                {...p}
                rows={2}
                value={q.explanation}
                placeholder="Why is this the right answer?"
                onChange={(e) => onChange({ explanation: e.target.value })}
              />
            )}
          </Field>
        ) : (
          <Button variant="ghost" size="sm" className="-ml-2 text-ink-2" onClick={() => onChange({ showExplanation: true })}>
            <Icon name="plus" className="size-4" /> Add an explanation
          </Button>
        )}
      </div>
    </article>
  );
}
