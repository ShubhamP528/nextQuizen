"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bubble, Button, Card, Meter, letterFor } from "@/components/ui";
import Modal from "@/components/ui/Modal";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { clock, cn } from "@/lib/format";

const AUTOSAVE_DELAY_MS = 700;
const RETRY_DELAY_MS = 4000;

/**
 * The answer sheet. Shows the start card (children) until the person
 * presses Start/Resume, then runs the attempt: one question at a time,
 * server-owned timer, debounced autosave and a confirm-before-submit step.
 */
export default function Player({ quizId, startLabel, leaderboardHref, children }) {
  const router = useRouter();
  const toast = useToast();

  const [phase, setPhase] = useState("intro"); // intro | loading | playing | submitting | done
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [flags, setFlags] = useState(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | retrying | stopped
  const [now, setNow] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const offsetRef = useRef(0); // server clock minus browser clock
  const dirtyRef = useRef({});
  const saveTimerRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const warnedRef = useRef({ five: false, one: false });
  const headingRef = useRef(null);

  const [tabSwitches, setTabSwitches] = useState(0);
  const [leftWarning, setLeftWarning] = useState(null); // shown when they come back after leaving
  const advancingRef = useRef(false);

  const attemptId = data?.attemptId;
  const questions = useMemo(() => data?.questions ?? [], [data]);
  // Per-question timer mode: the server sends one question at a time
  const sequential = !!data?.sequential;
  const total = sequential ? data.total : questions.length;
  const answeredCount = sequential
    ? Object.keys(answers).length
    : questions.filter((q) => answers[String(q.index)]).length;
  const policy = data?.rules?.tabSwitchPolicy || "off";

  const goToResult = useCallback(
    (id, message) => {
      setPhase("done");
      if (message) toast.info(message);
      router.push(`/results/${id}`);
    },
    [router, toast]
  );

  const load = useCallback((d) => {
    offsetRef.current = new Date(d.serverNow).getTime() - Date.now();
    setData(d);
    setAnswers(d.answers || {});
    setTabSwitches(d.tabSwitches || 0);
    if (d.sequential) {
      setCurrent(0);
    } else {
      // Resume at the first unanswered question
      const firstOpen = d.questions.findIndex((q) => !(d.answers || {})[String(q.index)]);
      setCurrent(firstOpen === -1 ? 0 : firstOpen);
    }
    setNow(Date.now());
  }, []);

  // ---------- Start / resume ----------

  const start = async () => {
    setPhase("loading");
    try {
      const d = await api(`/api/quizzes/${quizId}/attempts`, { method: "POST" });
      // Time ran out while they were away: the attempt was submitted for them
      if (d.finished) return goToResult(d.attemptId, "Time ran out while you were away, so your answers were submitted.");
      load(d);
      setPhase("playing");
    } catch (e) {
      toast.error(e.message);
      setPhase("intro");
    }
  };

  // ---------- Autosave ----------

  const flush = useCallback(async () => {
    if (!attemptId) return;
    const batch = dirtyRef.current;
    if (!Object.keys(batch).length) return;
    dirtyRef.current = {};
    setSaveState("saving");
    try {
      await api(`/api/attempts/${attemptId}`, { method: "PATCH", body: { answers: batch } });
      setSaveState(Object.keys(dirtyRef.current).length ? "saving" : "saved");
    } catch (e) {
      // Put the batch back underneath anything newer
      dirtyRef.current = { ...batch, ...dirtyRef.current };
      const retryable = e.status === 0 || e.status === 429 || e.status >= 500;
      if (retryable) {
        setSaveState("retrying");
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(flush, RETRY_DELAY_MS);
      } else {
        // e.g. time is up — the final submit will carry the answers
        setSaveState("stopped");
      }
    }
  }, [attemptId]);

  const choose = useCallback(
    (questionIndex, option) => {
      const key = String(questionIndex);
      setAnswers((a) => ({ ...a, [key]: option }));
      dirtyRef.current[key] = option;
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(flush, AUTOSAVE_DELAY_MS);
    },
    [flush]
  );

  useEffect(() => () => clearTimeout(saveTimerRef.current), []);

  // ---------- Submit ----------

  const submit = useCallback(
    async ({ auto = false } = {}) => {
      if (!attemptId) return;
      clearTimeout(saveTimerRef.current);
      setConfirmOpen(false);
      setPhase("submitting");
      try {
        await api(`/api/attempts/${attemptId}/submit`, { method: "POST", body: { answers } });
        goToResult(attemptId, auto ? "Time's up. Your answers were submitted." : null);
      } catch (e) {
        toast.error(e.message);
        setPhase("playing");
        // Let a later tick try again if the clock already ran out
        if (auto) autoSubmittedRef.current = false;
      }
    },
    [attemptId, answers, goToResult, toast]
  );

  // ---------- Per-question mode: lock in and move on ----------

  const advance = useCallback(
    async ({ auto = false } = {}) => {
      if (!attemptId || advancingRef.current) return;
      advancingRef.current = true;
      clearTimeout(saveTimerRef.current);
      dirtyRef.current = {};
      const q = data.questions[0];
      try {
        const d = await api(`/api/attempts/${attemptId}/advance`, {
          method: "POST",
          body: { position: data.position, answer: answers[String(q.index)] ?? null },
        });
        if (d.finished) return goToResult(d.attemptId);
        if (auto) toast.warning("Time's up for that question. Moving on.");
        load(d);
      } catch (e) {
        // Auto-advance retries on the next tick; only say something for a click
        if (!auto) toast.error(e.message);
      } finally {
        advancingRef.current = false;
      }
    },
    [attemptId, data, answers, goToResult, load, toast]
  );

  // ---------- Timers ----------

  const deadlineMs = data?.deadline ? new Date(data.deadline).getTime() : null;
  const serverNowMs = now + offsetRef.current;
  const remaining = deadlineMs !== null && phase !== "intro" ? Math.max(0, (deadlineMs - serverNowMs) / 1000) : null;
  const questionSeconds = data?.rules?.questionTimeSeconds || 0;
  // With only a per-question timer, the overall deadline is an internal safety net, not something to show
  const showOverall = !sequential || (data?.quiz?.timeLimitMinutes || 0) > 0;
  const questionRemaining =
    sequential && data?.positionStartedAt
      ? Math.max(0, questionSeconds - (serverNowMs - new Date(data.positionStartedAt).getTime()) / 1000)
      : null;

  useEffect(() => {
    if (phase !== "playing" || (deadlineMs === null && !sequential)) return;
    const t = setInterval(() => setNow(Date.now()), sequential ? 250 : 1000);
    return () => clearInterval(t);
  }, [phase, deadlineMs, sequential]);

  // The question's own clock ran out: move on with whatever was picked
  useEffect(() => {
    if (phase === "playing" && questionRemaining !== null && questionRemaining <= 0) advance({ auto: true });
  }, [questionRemaining, phase, advance]);

  // ---------- Leaving the test (tab, app or window switches) ----------

  useEffect(() => {
    if (phase !== "playing" || policy === "off" || !attemptId) return;
    let away = false;
    let blurTimer = null;

    const report = async () => {
      if (away) return;
      away = true;
      try {
        // keepalive lets the report finish even if the tab is being closed
        const res = await fetch(`/api/attempts/${attemptId}/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "leave" }),
          keepalive: true,
        });
        const r = await res.json();
        if (!res.ok) return;
        setTabSwitches(r.tabSwitches);
        if (r.submitted) {
          goToResult(r.attemptId, "You left the test too many times, so it was submitted.");
          return;
        }
        setLeftWarning(r);
      } catch {
        // offline: nothing to show; the server count is what matters
      }
    };
    const back = () => {
      clearTimeout(blurTimer);
      away = false;
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? report() : back());
    // A short blur (e.g. clicking the browser's own UI) doesn't count; a real switch lasts longer
    const onBlur = () => {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(() => !document.hasFocus() && report(), 1000);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", back);
    return () => {
      clearTimeout(blurTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", back);
    };
  }, [phase, policy, attemptId, goToResult]);

  useEffect(() => {
    if (phase !== "playing" || remaining === null) return;
    // In per-question mode without an overall limit the deadline is only a safety net: no warnings
    if (!showOverall) {
      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        submit({ auto: true });
      }
      return;
    }
    if (remaining <= 300 && remaining > 60 && !warnedRef.current.five) {
      warnedRef.current.five = true;
      setAnnouncement("5 minutes left.");
    }
    if (remaining <= 60 && remaining > 0 && !warnedRef.current.one) {
      warnedRef.current.one = true;
      setAnnouncement("1 minute left. Your answers will be submitted automatically when time runs out.");
      toast.warning("1 minute left.");
    }
    if (remaining <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      submit({ auto: true });
    }
  }, [remaining, phase, submit, toast, showOverall]);

  // ---------- Leaving the page ----------

  useEffect(() => {
    if (phase !== "playing" && phase !== "submitting") return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase]);

  // ---------- Navigation & keyboard ----------

  // Clamp to the questions actually loaded (just one in per-question mode)
  const go = useCallback((i) => setCurrent((c) => Math.max(0, Math.min(questions.length - 1, typeof i === "function" ? i(c) : i))), [questions.length]);

  useEffect(() => {
    if (phase !== "playing") return;
    // Move focus to the new question so screen readers announce it
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [current, phase]);

  useEffect(() => {
    if (phase !== "playing" || confirmOpen) return;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const q = questions[current];
      if (!q) return;
      // Per-question mode has no free navigation
      if (sequential && (e.key === "ArrowRight" || e.key === "ArrowLeft")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go((c) => c + 1);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go((c) => c - 1);
        return;
      }
      let i = -1;
      if (/^[1-8]$/.test(e.key)) i = Number(e.key) - 1;
      else if (/^[a-h]$/i.test(e.key)) i = e.key.toLowerCase().charCodeAt(0) - 97;
      if (i >= 0 && i < q.options.length) {
        e.preventDefault();
        choose(q.index, q.options[i]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, confirmOpen, questions, current, go, choose, sequential]);

  const toggleFlag = (qi) =>
    setFlags((f) => {
      const next = new Set(f);
      next.has(qi) ? next.delete(qi) : next.add(qi);
      return next;
    });

  // ---------- Intro ----------

  if (phase === "intro" || phase === "loading") {
    return (
      <Card className="mx-auto max-w-2xl sm:p-8">
        {children}
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
          <Button size="lg" onClick={start} loading={phase === "loading"}>
            {startLabel}
          </Button>
          {leaderboardHref && (
            <Link href={leaderboardHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
              <Icon name="trophy" className="size-4" />
              Leaderboard
            </Link>
          )}
        </div>
      </Card>
    );
  }

  // ---------- Answer sheet ----------

  const q = questions[current];
  const selected = answers[String(q.index)];
  const isLast = sequential ? data.position === total - 1 : current === total - 1;
  const displayNumber = sequential ? data.position + 1 : current + 1;
  const lowTime = remaining !== null && remaining <= 60;
  const unanswered = questions.map((x, i) => (!answers[String(x.index)] ? i : null)).filter((i) => i !== null);
  const flagged = questions.map((x, i) => (flags.has(x.index) ? i : null)).filter((i) => i !== null);
  const busy = phase === "submitting" || phase === "done";

  const timer = (
    <TimerReadout remaining={showOverall ? remaining : null} lowTime={showOverall && lowTime} perQuestion={!showOverall} />
  );

  return (
    <div>
      <p className="sr-only" aria-live="assertive">
        {announcement}
      </p>

      {/* Mobile: timer and progress stay in view */}
      <div className="sticky top-14 z-20 -mx-4 mb-4 flex items-center gap-4 border-b border-line bg-paper/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-ink-2 tabular">
            {answeredCount} of {total} answered
          </p>
          <Meter value={(answeredCount / total) * 100} className="mt-1" label="Questions answered" />
        </div>
        {timer}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_288px]">
        {/* Question */}
        <div className="min-w-0">
          <p className="mb-3 truncate text-sm font-semibold text-muted">{data.quiz.title}</p>

          <Card className="sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <h2 ref={headingRef} tabIndex={-1} className="text-sm font-semibold text-ink-2 outline-none tabular">
                Question {displayNumber} of {total}
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-[13px] text-muted tabular">
                  {q.points} {q.points === 1 ? "point" : "points"}
                </span>
                {!sequential && <button
                  type="button"
                  onClick={() => toggleFlag(q.index)}
                  aria-pressed={flags.has(q.index)}
                  className={cn(
                    "rounded-[var(--radius-control)] border px-2.5 py-1 text-[13px] font-semibold transition-colors",
                    flags.has(q.index) ? "border-warn/40 bg-warn-soft text-warn" : "border-line text-ink-2 hover:border-line-strong"
                  )}
                >
                  {flags.has(q.index) ? "Flagged for review" : "Flag for review"}
                </button>}
              </div>
            </div>

            {questionRemaining !== null && <QuestionClock remaining={questionRemaining} total={questionSeconds} />}

            <p id={`q-${q.index}`} className="mt-4 whitespace-pre-wrap text-lg leading-relaxed text-ink sm:text-xl">
              {q.question}
            </p>

            <OptionGroup
              labelledBy={`q-${q.index}`}
              options={q.options}
              selected={selected}
              disabled={busy}
              onChoose={(opt) => choose(q.index, opt)}
            />

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
              {sequential ? (
                <>
                  <p className="text-[13px] text-muted">You can&apos;t come back to this question.</p>
                  <Button onClick={() => advance()} disabled={busy}>
                    {isLast ? "Submit answers" : "Next question"}
                  </Button>
                </>
              ) : (
              <>
              <Button variant="secondary" onClick={() => go(current - 1)} disabled={current === 0 || busy}>
                <Icon name="arrowLeft" className="size-4" />
                Previous
              </Button>
              {isLast ? (
                <Button onClick={() => setConfirmOpen(true)} disabled={busy}>
                  Review and submit
                </Button>
              ) : (
                <Button onClick={() => go(current + 1)} disabled={busy}>
                  Next question
                </Button>
              )}
              </>
              )}
            </div>
          </Card>
        </div>

        {/* Side panel */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="hidden lg:block">
            <p className="text-sm text-muted">{showOverall && remaining !== null ? "Time left" : "Time"}</p>
            <div className="mt-1">{timer}</div>
            <div className="mt-4">
              <p className="text-[13px] font-semibold text-ink-2 tabular">
                {answeredCount} of {total} answered
              </p>
              <Meter value={(answeredCount / total) * 100} className="mt-1.5" label="Questions answered" />
            </div>
          </Card>

          {policy !== "off" && (
            <div role="note" className="rounded-[var(--radius-panel)] border border-warn/30 bg-warn-soft px-4 py-3 text-[13px] text-ink">
              <p className="font-semibold">Stay on this page</p>
              <p className="mt-0.5 text-ink-2">{leaveRuleText(data.rules)}</p>
              {tabSwitches > 0 && (
                <p className="mt-1.5 font-semibold text-pen tabular">
                  Left {tabSwitches} {tabSwitches === 1 ? "time" : "times"} so far
                </p>
              )}
            </div>
          )}

          <Card>
            <h2 className="text-sm font-semibold">Questions</h2>
            {sequential ? (
              <SequentialProgress position={data.position} total={total} />
            ) : (
            <>
            <ol className="mt-3 grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-6" aria-label="Jump to question">
              {questions.map((x, i) => {
                const answered = !!answers[String(x.index)];
                const isFlagged = flags.has(x.index);
                return (
                  <li key={x.index}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={i === current ? "step" : undefined}
                      aria-label={`Question ${i + 1}${answered ? ", answered" : ", not answered"}${isFlagged ? ", flagged" : ""}`}
                      className={cn(
                        "relative flex aspect-square w-full items-center justify-center rounded-full border-[1.5px] text-[12px] font-semibold tabular transition-colors",
                        answered ? "border-ink bg-ink text-white" : "border-ink-2/40 bg-card text-ink-2 hover:border-ink-2",
                        i === current && "ring-2 ring-brand ring-offset-2 ring-offset-card"
                      )}
                    >
                      {i + 1}
                      {isFlagged && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card bg-warn" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-ink" aria-hidden /> Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border border-ink-2/50" aria-hidden /> Not answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-warn" aria-hidden /> Flagged
              </span>
            </div>
            </>
            )}

            <Button
              className="mt-5 w-full"
              variant={sequential ? "secondary" : "primary"}
              onClick={() => setConfirmOpen(true)}
              disabled={busy}
              loading={busy}
            >
              {busy ? "Submitting" : sequential ? "Finish now" : "Submit answers"}
            </Button>
            <SaveStatus state={saveState} />
          </Card>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit your answers?"
        description="You can't change them after you submit."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Keep working
            </Button>
            <Button onClick={() => submit()} loading={busy}>
              Submit answers
            </Button>
          </>
        }
      >
        <p className="text-ink">
          You&apos;ve answered <strong className="tabular">{answeredCount}</strong> of <strong className="tabular">{total}</strong> questions.
        </p>
        {sequential && total - (data.position + 1) > 0 && (
          <p className="mt-3 text-sm font-semibold text-pen">
            The {total - (data.position + 1)} questions you haven&apos;t seen yet will score zero.
          </p>
        )}
        {!sequential && unanswered.length > 0 && (
          <JumpList
            label={`${unanswered.length} not answered. Unanswered questions score zero.`}
            tone="pen"
            indexes={unanswered}
            onJump={(i) => {
              setConfirmOpen(false);
              go(i);
            }}
          />
        )}
        {flagged.length > 0 && (
          <JumpList
            label={`${flagged.length} flagged for review`}
            tone="warn"
            indexes={flagged}
            onJump={(i) => {
              setConfirmOpen(false);
              go(i);
            }}
          />
        )}
        {remaining !== null && (
          <p className="mt-4 text-sm text-muted tabular">Time left: {clock(remaining)}</p>
        )}
      </Modal>

      <Modal
        open={!!leftWarning}
        onClose={() => setLeftWarning(null)}
        title="You left the test"
        footer={<Button onClick={() => setLeftWarning(null)}>Back to the test</Button>}
      >
        {leftWarning && <p className="text-ink">{leftWarningText(leftWarning)}</p>}
      </Modal>
    </div>
  );
}

function leaveRuleText(rules) {
  switch (rules?.tabSwitchPolicy) {
    case "penalize":
      return `Switching to another tab or app takes ${rules.tabSwitchPenalty}% off your score each time.`;
    case "auto_submit":
      return `Switching to another tab or app ${rules.tabSwitchLimit} ${rules.tabSwitchLimit === 1 ? "time submits" : "times submits"} your test automatically.`;
    default:
      return "Switching to another tab or app is recorded and shown with your result.";
  }
}

function leftWarningText(r) {
  const times = `${r.tabSwitches} ${r.tabSwitches === 1 ? "time" : "times"}`;
  if (r.policy === "penalize") return `That's ${times} so far. ${r.penalty}% is taken off your score for each one.`;
  if (r.policy === "auto_submit") {
    const left = r.limit - r.tabSwitches;
    return `That's ${times} so far. ${left === 1 ? "One more and" : `${left} more and`} your test is submitted automatically.`;
  }
  return `That's ${times} so far. It's recorded and shown with your result.`;
}

/** Countdown for the current question in per-question mode. */
function QuestionClock({ remaining, total }) {
  const low = remaining <= 5;
  const secs = Math.ceil(remaining);
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-semibold text-ink-2">Time for this question</span>
        <span
          role="timer"
          aria-label={`${secs} seconds left for this question`}
          className={cn("font-display text-lg font-semibold tabular", low ? "text-pen" : "text-ink")}
        >
          {clock(remaining)}
        </span>
      </div>
      <Meter value={(remaining / total) * 100} tone={low ? "fail" : "ink"} className="mt-1.5 h-2" label="Time left for this question" />
    </div>
  );
}

/** Progress strip for per-question mode: done, current and upcoming, not clickable. */
function SequentialProgress({ position, total }) {
  return (
    <>
      <ol className="mt-3 grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-6" aria-label={`Question ${position + 1} of ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <li
            key={i}
            aria-hidden
            className={cn(
              "flex aspect-square w-full items-center justify-center rounded-full border-[1.5px] text-[12px] font-semibold tabular",
              i < position ? "border-ink bg-ink text-white" : i === position ? "border-brand text-brand ring-2 ring-brand ring-offset-2 ring-offset-card" : "border-ink-2/30 text-ink-2/60"
            )}
          >
            {i + 1}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[12px] text-muted">Questions come one at a time with their own timer. You can&apos;t go back.</p>
    </>
  );
}

/** Options as a radio group: arrow up/down moves and selects, like native radios. */
function OptionGroup({ labelledBy, options, selected, disabled, onChoose }) {
  const refs = useRef([]);
  const selectedIndex = options.indexOf(selected);

  const onKeyDown = (e, i) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    e.stopPropagation();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
    refs.current[next]?.focus();
    onChoose(options[next]);
  };

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="mt-6 space-y-2.5">
      {options.map((opt, i) => {
        const checked = opt === selected;
        const focusable = checked || (selectedIndex === -1 && i === 0);
        return (
          <button
            key={i}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={focusable ? 0 : -1}
            disabled={disabled}
            onClick={() => onChoose(opt)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex w-full items-center gap-4 rounded-[var(--radius-panel)] border px-4 py-3.5 text-left transition-colors sm:px-5",
              checked ? "border-ink bg-brand-soft/60" : "border-line bg-card hover:border-line-strong hover:bg-paper"
            )}
          >
            <Bubble letter={letterFor(i)} state={checked ? "filled" : "empty"} />
            <span className="min-w-0 flex-1 whitespace-pre-wrap text-[15px] leading-snug sm:text-base">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

function TimerReadout({ remaining, lowTime, perQuestion = false }) {
  if (remaining === null) {
    return <p className="font-display text-lg font-semibold text-ink-2">{perQuestion ? "Timed per question" : "No time limit"}</p>;
  }
  return (
    <p
      className={cn("inline-flex items-center gap-2 font-display text-2xl font-semibold tabular lg:text-[32px]", lowTime ? "text-pen" : "text-ink")}
      role="timer"
      aria-label={`${Math.ceil(remaining / 60)} minutes left`}
    >
      <Icon name="clock" className={cn("size-5 lg:size-6", lowTime ? "text-pen" : "text-muted")} />
      {clock(remaining)}
    </p>
  );
}

function SaveStatus({ state }) {
  const text = {
    idle: "Answers save automatically",
    saving: "Saving",
    saved: "All answers saved",
    retrying: "Can't reach the server. Retrying, keep going.",
    stopped: "Autosave paused. Submit to record your answers.",
  }[state];
  return (
    <p aria-live="polite" className={cn("mt-2.5 text-center text-[12px]", state === "retrying" || state === "stopped" ? "text-warn" : "text-muted")}>
      {text}
    </p>
  );
}

function JumpList({ label, tone, indexes, onJump }) {
  return (
    <div className="mt-4">
      <p className={cn("text-sm font-semibold", tone === "pen" ? "text-pen" : "text-warn")}>{label}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {indexes.map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => onJump(i)}
            className="h-8 min-w-8 rounded-full border border-line-strong px-2 text-[13px] font-semibold tabular hover:border-ink"
            aria-label={`Go to question ${i + 1}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
