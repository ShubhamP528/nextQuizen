"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, Switch, Textarea } from "@/components/ui";
import Icon from "@/components/shell/icons";
import { api } from "@/lib/client";
import { useToast } from "@/context/ToastContext";
import { cn, plural } from "@/lib/format";
import QuestionEditor from "./QuestionEditor";
import AudiencePicker from "./AudiencePicker";
import AiGenerateModal from "./AiGenerateModal";
import {
  anchorFor,
  buildPayload,
  fromApiQuestion,
  fromLocalInput,
  initialState,
  newQuestion,
  questionErrors,
  toLocalInput,
  uid,
  validatePayload,
} from "./model";

const QUESTION_TIMES = [
  [0, "Off"],
  [10, "10 seconds"],
  [15, "15 seconds"],
  [20, "20 seconds"],
  [30, "30 seconds"],
  [45, "45 seconds"],
  [60, "1 minute"],
  [90, "1.5 minutes"],
  [120, "2 minutes"],
  [180, "3 minutes"],
  [300, "5 minutes"],
];

const TAB_POLICIES = [
  { value: "off", label: "Don't track it", hint: "Switching tabs or apps isn't recorded." },
  { value: "flag", label: "Flag it on results and the leaderboard", hint: "The score stands, but the result shows how many times they left." },
  { value: "penalize", label: "Deduct marks for each switch", hint: "Each switch lowers the final score, which also lowers their rank." },
  { value: "auto_submit", label: "Submit the test automatically", hint: "After the set number of switches, the test is submitted with the answers so far." },
];

/**
 * Create / edit form for a quiz.
 *
 * Props:
 *  - quiz: editor shape from the server (null when creating)
 *  - org: { id, name } when the quiz belongs to an organization
 *  - terms: wording for the organization type
 *  - canAssign: whether groups/people of `org` can be listed (it is the active org)
 *  - locked: questions can't change because people already submitted answers
 */
export default function QuizBuilder({ quiz = null, org = null, terms, canAssign = false, locked = false }) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = !!quiz;
  const noun = terms.assessment.toLowerCase();

  const [state, setState] = useState(() => initialState(quiz, { hasOrg: !!org }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null); // "draft" | "published" | null
  const [aiOpen, setAiOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const savedRef = useRef(false);

  useEffect(() => setMounted(true), []);

  // Dirty tracking: compare what would be sent now with what was loaded
  const baseline = useMemo(() => JSON.stringify(buildPayload(initialState(quiz, { hasOrg: !!org }), "x")), [quiz, org]);
  const dirty = JSON.stringify(buildPayload(state, "x")) !== baseline;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      if (savedRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch) => setState((s) => ({ ...s, ...patch }));
  const setSetting = (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const clearError = (...keys) =>
    setErrors((e) => {
      if (!keys.some((k) => e[k])) return e;
      const next = { ...e };
      keys.forEach((k) => delete next[k]);
      return next;
    });

  // ----- question operations -----
  const updateQuestion = (i, patch) => {
    setState((s) => ({ ...s, questions: s.questions.map((q, k) => (k === i ? { ...q, ...patch } : q)) }));
    setErrors((e) => {
      const prefix = `questions.${i}.`;
      if (!Object.keys(e).some((k) => k.startsWith(prefix))) return e;
      return Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith(prefix)));
    });
  };
  const moveQuestion = (i, dir) =>
    setState((s) => {
      const qs = [...s.questions];
      const j = i + dir;
      if (j < 0 || j >= qs.length) return s;
      [qs[i], qs[j]] = [qs[j], qs[i]];
      return { ...s, questions: qs };
    });
  const duplicateQuestion = (i) =>
    setState((s) => {
      const qs = [...s.questions];
      qs.splice(i + 1, 0, { ...qs[i], key: uid(), options: [...qs[i].options] });
      return { ...s, questions: qs };
    });
  const removeQuestion = (i) => {
    const q = state.questions[i];
    if (q.question.trim() && !window.confirm(`Delete question ${i + 1}?`)) return;
    setState((s) => ({ ...s, questions: s.questions.filter((_, k) => k !== i) }));
    setErrors({});
  };
  const addQuestion = () => {
    setState((s) => ({ ...s, questions: [...s.questions, newQuestion()] }));
    clearError("questions");
    // Focus the new question's text once it renders
    setTimeout(() => {
      const el = document.querySelector(`#question-${state.questions.length} textarea`);
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const onGenerated = (ai, mode) => {
    const generated = ai.questions.map(fromApiQuestion);
    setState((s) => {
      // Drop the untouched blank starter question when appending
      const existing = s.questions.filter((q) => q.question.trim() || q.options.some((o) => o.trim()));
      return {
        ...s,
        title: s.title.trim() ? s.title : ai.title,
        description: s.description.trim() ? s.description : ai.description || "",
        questions: mode === "replace" ? generated : [...existing, ...generated],
      };
    });
    setErrors({});
    toast.success(`Added ${plural(generated.length, "question")}. Check every answer before publishing.`);
  };

  const scrollToFirstError = (fields) => {
    const keys = Object.keys(fields || {});
    if (!keys.length) return;
    // Questions are numbered, so sort them so we land on the earliest one
    const order = ["sec-details", "sec-questions"];
    const anchors = keys.map(anchorFor).sort((a, b) => {
      const qa = a.match(/^question-(\d+)/);
      const qb = b.match(/^question-(\d+)/);
      if (qa && qb) return Number(qa[1]) - Number(qb[1]);
      const ra = qa ? 1.5 : order.indexOf(a) === -1 ? 3 : order.indexOf(a);
      const rb = qb ? 1.5 : order.indexOf(b) === -1 ? 3 : order.indexOf(b);
      return ra - rb;
    });
    document.getElementById(anchors[0])?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const save = async (status) => {
    const payload = buildPayload(state, status);
    const clientErrors = validatePayload(payload);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      scrollToFirstError(clientErrors);
      toast.error(Object.values(clientErrors)[0]);
      return;
    }
    setSaving(status);
    try {
      let id = quiz?.id;
      if (isEdit) {
        await api(`/api/quizzes/${quiz.id}`, { method: "PUT", body: payload });
      } else {
        const res = await api("/api/quizzes", { method: "POST", body: payload });
        id = res.quiz.id;
      }
      savedRef.current = true;
      toast.success(status === "draft" ? "Draft saved" : isEdit && quiz.status === "published" ? "Changes saved" : "Published");
      router.push(`/assessments/${id}`);
      router.refresh();
    } catch (e) {
      setErrors(e.fields || {});
      scrollToFirstError(e.fields);
      toast.error(e.message);
      setSaving(null);
    }
  };

  const cancel = () => {
    if (dirty && !window.confirm("Leave without saving? Your changes will be lost.")) return;
    savedRef.current = true;
    router.push(isEdit ? `/assessments/${quiz.id}` : "/assessments");
  };

  const totalPoints = state.questions.reduce((s, q) => s + (Number(q.points) || 0), 0);
  const primaryLabel = isEdit && quiz.status === "published" ? "Save changes" : "Publish";

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate>
      <PageHeader
        back={
          <Link
            href={isEdit ? `/assessments/${quiz.id}` : "/assessments"}
            className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink"
          >
            <Icon name="arrowLeft" className="size-4" />
            {isEdit ? "Back to overview" : terms.assessments}
          </Link>
        }
        title={isEdit ? `Edit ${noun}` : `New ${noun}`}
        description={
          org
            ? `This ${noun} belongs to ${org.name}.`
            : "This quiz lives in your personal space."
        }
        actions={
          <Button variant="secondary" onClick={() => setAiOpen(true)} disabled={locked}>
            <Icon name="sparkle" className="size-4" /> Generate with AI
          </Button>
        }
      />

      {locked && (
        <div className="mb-6 rounded-[var(--radius-panel)] border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-ink" role="status">
          <strong className="font-semibold">Questions are locked.</strong> People have already submitted answers, so changing
          questions would make their scores wrong. You can still edit the details, explanations, settings and audience. To change
          questions, duplicate this {noun} from its overview page.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <Card id="sec-details" className="scroll-mt-24">
            <CardHeader title="Details" />
            <div className="space-y-4">
              <Field label="Title" error={errors.title}>
                {(p) => (
                  <Input
                    {...p}
                    value={state.title}
                    maxLength={150}
                    placeholder={`e.g. ${terms.assessment === "Assessment" ? "Q3 product knowledge check" : "Chapter 4: Fractions"}`}
                    onChange={(e) => {
                      set({ title: e.target.value });
                      clearError("title");
                    }}
                  />
                )}
              </Field>
              <Field label="Instructions" optional error={errors.description} hint="Shown on the start screen before anyone begins.">
                {(p) => (
                  <Textarea
                    {...p}
                    rows={3}
                    value={state.description}
                    maxLength={1000}
                    onChange={(e) => set({ description: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Subject or category" optional error={errors.category}>
                {(p) => (
                  <Input
                    {...p}
                    value={state.category}
                    maxLength={60}
                    placeholder="e.g. Mathematics, Compliance, Onboarding"
                    onChange={(e) => set({ category: e.target.value })}
                  />
                )}
              </Field>
            </div>
          </Card>

          <section id="sec-questions" className="scroll-mt-24" aria-labelledby="questions-heading">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="questions-heading" className="text-xl font-semibold">
                Questions
              </h2>
              <p className="text-sm text-muted tabular">
                {plural(state.questions.length, "question")}, {plural(totalPoints, "point")}
              </p>
            </div>
            {errors.questions && (
              <p className="mb-3 text-[13px] font-medium text-pen" role="alert">
                {errors.questions}
              </p>
            )}
            <div className="space-y-4">
              {state.questions.map((q, i) => (
                <QuestionEditor
                  key={q.key}
                  index={i}
                  total={state.questions.length}
                  q={q}
                  locked={locked}
                  errors={questionErrors(errors, i)}
                  onChange={(patch) => updateQuestion(i, patch)}
                  onMove={(dir) => moveQuestion(i, dir)}
                  onDuplicate={() => duplicateQuestion(i)}
                  onRemove={() => removeQuestion(i)}
                />
              ))}
            </div>
            {!locked && (
              <button
                type="button"
                onClick={addQuestion}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-[var(--radius-panel)] border border-dashed border-line-strong bg-card py-4 text-sm font-semibold text-ink-2 transition-colors hover:border-brand hover:text-brand"
              >
                <Icon name="plus" className="size-4" /> Add question
              </button>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Card id="sec-settings" className="scroll-mt-24">
            <CardHeader title="Rules" />
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Time limit" hint="Minutes. 0 means no limit." error={errors["settings.timeLimitMinutes"]}>
                  {(p) => (
                    <Input
                      {...p}
                      type="number"
                      min={0}
                      max={600}
                      inputMode="numeric"
                      className="tabular"
                      value={state.settings.timeLimitMinutes}
                      onChange={(e) => setSetting({ timeLimitMinutes: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="Pass mark" hint="Percent needed to pass." error={errors["settings.passingScore"]}>
                  {(p) => (
                    <Input
                      {...p}
                      type="number"
                      min={0}
                      max={100}
                      inputMode="numeric"
                      className="tabular"
                      value={state.settings.passingScore}
                      onChange={(e) => setSetting({ passingScore: e.target.value })}
                    />
                  )}
                </Field>
              </div>
              <Field
                label="Time per question"
                hint={
                  Number(state.settings.questionTimeSeconds) > 0
                    ? "Questions come one at a time with their own countdown. No going back, and a late answer doesn't count."
                    : "Off: people can move freely between questions."
                }
                error={errors["settings.questionTimeSeconds"]}
              >
                {(p) => (
                  <Select {...p} value={String(state.settings.questionTimeSeconds)} onChange={(e) => setSetting({ questionTimeSeconds: Number(e.target.value) })}>
                    {QUESTION_TIMES.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                    {!QUESTION_TIMES.some(([v]) => v === Number(state.settings.questionTimeSeconds)) && (
                      <option value={state.settings.questionTimeSeconds}>{state.settings.questionTimeSeconds} seconds</option>
                    )}
                  </Select>
                )}
              </Field>
              <Field label="Attempts allowed" hint="0 means unlimited. Each attempt is scored separately." error={errors["settings.maxAttempts"]}>
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    max={100}
                    inputMode="numeric"
                    className="tabular"
                    value={state.settings.maxAttempts}
                    onChange={(e) => setSetting({ maxAttempts: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Show correct answers" error={errors["settings.revealAnswers"]}>
                {(p) => (
                  <Select {...p} value={state.settings.revealAnswers} onChange={(e) => setSetting({ revealAnswers: e.target.value })}>
                    <option value="immediately">Right after submitting</option>
                    <option value="after_due">After the due date</option>
                    <option value="never">Never, only show the score</option>
                  </Select>
                )}
              </Field>
              <div className="space-y-2 border-t border-line pt-3">
                <Switch
                  label="Shuffle questions"
                  description="Each person gets a different order."
                  checked={state.settings.shuffleQuestions}
                  onChange={(v) => setSetting({ shuffleQuestions: v })}
                />
                <Switch
                  label="Shuffle options"
                  description="Mix up A, B, C, D for each person."
                  checked={state.settings.shuffleOptions}
                  onChange={(v) => setSetting({ shuffleOptions: v })}
                />
                <Switch
                  label="Show leaderboard"
                  description="Let people see how they rank."
                  checked={state.settings.showLeaderboard}
                  onChange={(v) => setSetting({ showLeaderboard: v })}
                />
              </div>

              <div className="space-y-3 border-t border-line pt-4">
                <Field
                  label="If someone leaves the test"
                  hint={TAB_POLICIES.find((t) => t.value === state.settings.tabSwitchPolicy)?.hint}
                  error={errors["settings.tabSwitchPolicy"]}
                >
                  {(p) => (
                    <Select {...p} value={state.settings.tabSwitchPolicy} onChange={(e) => setSetting({ tabSwitchPolicy: e.target.value })}>
                      {TAB_POLICIES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </Select>
                  )}
                </Field>
                {state.settings.tabSwitchPolicy === "penalize" && (
                  <Field label="Deduct per switch" hint="Percentage points taken off the final score each time." error={errors["settings.tabSwitchPenalty"]}>
                    {(p) => (
                      <div className="flex items-center gap-2">
                        <Input
                          {...p}
                          type="number"
                          min={1}
                          max={100}
                          inputMode="numeric"
                          className="tabular"
                          value={state.settings.tabSwitchPenalty}
                          onChange={(e) => setSetting({ tabSwitchPenalty: e.target.value })}
                        />
                        <span className="text-sm text-muted">%</span>
                      </div>
                    )}
                  </Field>
                )}
                {state.settings.tabSwitchPolicy === "auto_submit" && (
                  <Field label="Submit after" hint="Number of times someone can leave before the test is submitted for them." error={errors["settings.tabSwitchLimit"]}>
                    {(p) => (
                      <div className="flex items-center gap-2">
                        <Input
                          {...p}
                          type="number"
                          min={1}
                          max={20}
                          inputMode="numeric"
                          className="tabular"
                          value={state.settings.tabSwitchLimit}
                          onChange={(e) => setSetting({ tabSwitchLimit: e.target.value })}
                        />
                        <span className="whitespace-nowrap text-sm text-muted">switches</span>
                      </div>
                    )}
                  </Field>
                )}
              </div>
            </div>
          </Card>

          <Card id="sec-audience" className="scroll-mt-24">
            <CardHeader title="Who can take it" />
            <AudiencePicker
              org={org}
              terms={terms}
              canAssign={canAssign}
              visibility={state.visibility}
              onVisibility={(v) => {
                set({ visibility: v });
                clearError("assignedGroups", "visibility");
              }}
              assignedGroups={state.assignedGroups}
              assignedUsers={state.assignedUsers}
              onGroups={(g) => {
                set({ assignedGroups: g });
                clearError("assignedGroups");
              }}
              onUsers={(u) => {
                set({ assignedUsers: u });
                clearError("assignedGroups");
              }}
              error={errors.assignedGroups || errors.assignedUsers || errors.visibility}
            />

            <div className="mt-5 space-y-4 border-t border-line pt-4">
              <Field label="Opens" optional hint="Leave empty to open as soon as it's published." error={errors.availableFrom}>
                {(p) => (
                  <Input
                    {...p}
                    type="datetime-local"
                    value={mounted ? toLocalInput(state.availableFrom) : ""}
                    onChange={(e) => {
                      set({ availableFrom: fromLocalInput(e.target.value) });
                      clearError("availableFrom", "dueAt");
                    }}
                  />
                )}
              </Field>
              <Field label="Due" optional hint="Unfinished attempts are submitted automatically at this time." error={errors.dueAt}>
                {(p) => (
                  <Input
                    {...p}
                    type="datetime-local"
                    value={mounted ? toLocalInput(state.dueAt) : ""}
                    onChange={(e) => {
                      set({ dueAt: fromLocalInput(e.target.value) });
                      clearError("dueAt");
                    }}
                  />
                )}
              </Field>
            </div>
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-line bg-card/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={cn("text-sm", dirty ? "font-medium text-ink" : "text-muted")} aria-live="polite">
            {dirty ? "Unsaved changes" : isEdit ? "No changes yet" : `${plural(state.questions.length, "question")} so far`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={cancel} disabled={!!saving}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={() => save("draft")} loading={saving === "draft"} disabled={!!saving}>
              Save draft
            </Button>
            <Button onClick={() => save("published")} loading={saving === "published"} disabled={!!saving}>
              {primaryLabel}
            </Button>
          </div>
        </div>
      </div>

      <AiGenerateModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onGenerated={onGenerated}
        hasQuestions={state.questions.some((q) => q.question.trim())}
        terms={terms}
      />
    </form>
  );
}
