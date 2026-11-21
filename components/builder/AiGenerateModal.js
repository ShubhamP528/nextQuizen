"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { Button, Field, Input, Select } from "@/components/ui";
import { api } from "@/lib/client";

/**
 * Drafts questions with the AI endpoint. The author reviews everything in
 * the builder before saving; nothing is published automatically.
 */
export default function AiGenerateModal({ open, onClose, onGenerated, hasQuestions, terms }) {
  const [form, setForm] = useState({ topic: "", numQuestions: 10, difficulty: "medium", audience: "" });
  const [mode, setMode] = useState("append");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const generate = async (e) => {
    e.preventDefault();
    if (!form.topic.trim()) {
      setFields({ topic: "Enter a topic" });
      return;
    }
    setBusy(true);
    setError("");
    setFields({});
    try {
      const { quiz } = await api("/api/ai/generate", { method: "POST", body: { ...form, numQuestions: Number(form.numQuestions) } });
      onGenerated(quiz, hasQuestions ? mode : "replace");
      onClose();
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title="Generate questions with AI"
      description="You'll get a draft to check and edit. Always review the answers before publishing."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="ai-generate-form" loading={busy}>
            {busy ? "Writing questions" : "Generate"}
          </Button>
        </>
      }
    >
      <form id="ai-generate-form" onSubmit={generate} className="space-y-4">
        <Field label="Topic" error={fields.topic} hint="Be specific, for example 'Photosynthesis for class 7' or 'GST basics for new accountants'.">
          {(p) => <Input {...p} value={form.topic} onChange={set("topic")} maxLength={200} autoFocus />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Number of questions" error={fields.numQuestions}>
            {(p) => (
              <Select {...p} value={form.numQuestions} onChange={set("numQuestions")}>
                {[5, 10, 15, 20, 25, 30].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Difficulty" error={fields.difficulty}>
            {(p) => (
              <Select {...p} value={form.difficulty} onChange={set("difficulty")}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
                <option value="expert">Expert</option>
              </Select>
            )}
          </Field>
        </div>
        <Field label="Who it's for" optional error={fields.audience} hint={`For example 'second-year ${terms.members.toLowerCase()}' or 'support team, 6 months in'.`}>
          {(p) => <Input {...p} value={form.audience} onChange={set("audience")} maxLength={120} />}
        </Field>

        {hasQuestions && (
          <fieldset className="space-y-1.5">
            <legend className="mb-1 text-sm font-semibold">Your existing questions</legend>
            {[
              ["append", "Add the new questions after them"],
              ["replace", "Replace them"],
            ].map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="ai-mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="size-4 accent-[var(--color-ink)]"
                />
                {label}
              </label>
            ))}
          </fieldset>
        )}

        {busy && <p className="text-sm text-muted">This usually takes 10 to 30 seconds.</p>}
        {error && (
          <p className="rounded-md bg-pen-soft px-3 py-2 text-sm font-medium text-pen" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
