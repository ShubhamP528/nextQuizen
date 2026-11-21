/**
 * Builder state helpers. Internally each question stores the index of its
 * correct option (so editing the option text never "loses" the answer);
 * it's converted to the API's `answer: "<option text>"` shape on save.
 */

let seq = 0;
export const uid = () => `q${Date.now().toString(36)}${(seq++).toString(36)}`;

export const MAX_OPTIONS = 8;
export const MIN_OPTIONS = 2;

export const DEFAULT_SETTINGS = {
  timeLimitMinutes: 0,
  passingScore: 60,
  maxAttempts: 0,
  shuffleQuestions: false,
  shuffleOptions: false,
  revealAnswers: "immediately",
  showLeaderboard: true,
  questionTimeSeconds: 0,
  tabSwitchPolicy: "off",
  tabSwitchPenalty: 10,
  tabSwitchLimit: 3,
};

export function newQuestion(partial = {}) {
  return {
    key: uid(),
    question: "",
    options: ["", "", "", ""],
    answerIndex: -1,
    points: 1,
    explanation: "",
    showExplanation: false,
    ...partial,
  };
}

/** Converts an API question ({question, options, answer, ...}) into builder state. */
export function fromApiQuestion(q) {
  return newQuestion({
    question: q.question || "",
    options: [...(q.options || [])],
    answerIndex: (q.options || []).indexOf(q.answer),
    points: q.points ?? 1,
    explanation: q.explanation || "",
    showExplanation: !!q.explanation,
  });
}

export function initialState(quiz, { hasOrg }) {
  if (!quiz) {
    return {
      title: "",
      description: "",
      category: "",
      questions: [newQuestion()],
      settings: { ...DEFAULT_SETTINGS },
      visibility: hasOrg ? "org" : "public",
      assignedGroups: [],
      assignedUsers: [],
      // ISO strings (timezone-neutral); converted to local time only in the browser
      availableFrom: null,
      dueAt: null,
    };
  }
  return {
    title: quiz.title || "",
    description: quiz.description || "",
    category: quiz.category || "",
    questions: quiz.questions.map(fromApiQuestion),
    settings: { ...DEFAULT_SETTINGS, ...(quiz.settings || {}) },
    visibility: quiz.visibility,
    assignedGroups: quiz.assignedGroups || [],
    assignedUsers: quiz.assignedUsers || [],
    availableFrom: quiz.availableFrom ? new Date(quiz.availableFrom).toISOString() : null,
    dueAt: quiz.dueAt ? new Date(quiz.dueAt).toISOString() : null,
  };
}

/** ISO -> value for <input type="datetime-local"> in the viewer's timezone. */
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (local time) -> ISO string with timezone. */
export function fromLocalInput(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function buildPayload(state, status) {
  const assigned = state.visibility === "assigned";
  return {
    title: state.title.trim(),
    description: state.description.trim(),
    category: state.category.trim(),
    questions: state.questions.map((q) => ({
      question: q.question.trim(),
      // Blank option boxes are left over from the 4-option template: drop them instead of
      // blocking the save. The answer is read by original index first, so it stays correct.
      options: q.options.map((o) => o.trim()).filter(Boolean),
      answer: q.answerIndex >= 0 ? (q.options[q.answerIndex] || "").trim() : "",
      points: num(q.points, 1),
      explanation: q.explanation.trim(),
    })),
    status,
    visibility: state.visibility,
    assignedGroups: assigned ? state.assignedGroups : [],
    assignedUsers: assigned ? state.assignedUsers : [],
    settings: {
      timeLimitMinutes: Math.round(num(state.settings.timeLimitMinutes, 0)),
      passingScore: num(state.settings.passingScore, 60),
      maxAttempts: Math.round(num(state.settings.maxAttempts, 0)),
      shuffleQuestions: !!state.settings.shuffleQuestions,
      shuffleOptions: !!state.settings.shuffleOptions,
      revealAnswers: state.settings.revealAnswers,
      showLeaderboard: !!state.settings.showLeaderboard,
      questionTimeSeconds: Math.round(num(state.settings.questionTimeSeconds, 0)),
      tabSwitchPolicy: state.settings.tabSwitchPolicy || "off",
      tabSwitchPenalty: num(state.settings.tabSwitchPenalty, 10),
      tabSwitchLimit: Math.round(num(state.settings.tabSwitchLimit, 3)),
    },
    availableFrom: state.availableFrom || null,
    dueAt: state.dueAt || null,
  };
}

/** Quick client-side checks so common mistakes are flagged without a round trip. */
export function validatePayload(p) {
  const errors = {};
  if (!p.title) errors.title = "Give it a title";
  if (!p.questions.length) errors.questions = "Add at least one question";
  p.questions.forEach((q, i) => {
    if (!q.question) errors[`questions.${i}.question`] = "Write the question";
    if (q.options.length < MIN_OPTIONS) errors[`questions.${i}.options`] = "Fill in at least 2 options";
    else if (new Set(q.options).size !== q.options.length) errors[`questions.${i}.options`] = "Two options are the same";
    if (!q.answer) errors[`questions.${i}.answer`] = "Fill the bubble next to the correct answer";
  });
  const s = p.settings;
  if (s.passingScore < 0 || s.passingScore > 100) errors["settings.passingScore"] = "Use a number from 0 to 100";
  if (s.timeLimitMinutes < 0 || s.timeLimitMinutes > 600) errors["settings.timeLimitMinutes"] = "Use 0 to 600 minutes";
  if (s.maxAttempts < 0 || s.maxAttempts > 100) errors["settings.maxAttempts"] = "Use 0 to 100 attempts";
  if (s.tabSwitchPolicy === "penalize" && (s.tabSwitchPenalty < 1 || s.tabSwitchPenalty > 100)) {
    errors["settings.tabSwitchPenalty"] = "Use 1 to 100 percent";
  }
  if (s.tabSwitchPolicy === "auto_submit" && (s.tabSwitchLimit < 1 || s.tabSwitchLimit > 20)) {
    errors["settings.tabSwitchLimit"] = "Use 1 to 20 switches";
  }
  if (p.visibility === "assigned" && p.assignedGroups.length + p.assignedUsers.length === 0) {
    errors.assignedGroups = "Choose at least one group or person";
  }
  if (p.availableFrom && p.dueAt && new Date(p.dueAt) <= new Date(p.availableFrom)) {
    errors.dueAt = "The due date must be after the opening date";
  }
  return errors;
}

/** Which on-page element an error key belongs to, for scrolling. */
export function anchorFor(key) {
  const m = key.match(/^questions\.(\d+)/);
  if (m) return `question-${m[1]}`;
  if (key === "questions") return "sec-questions";
  if (/^(title|description|category)/.test(key)) return "sec-details";
  if (key.startsWith("settings")) return "sec-settings";
  return "sec-audience";
}

/** Errors for question i, keyed by the rest of the path ("answer", "options", "options.1", ...). */
export function questionErrors(errors, i) {
  const prefix = `questions.${i}.`;
  const out = {};
  for (const [k, v] of Object.entries(errors)) {
    if (k.startsWith(prefix)) {
      const rest = k.slice(prefix.length);
      const field = rest.startsWith("options") ? "options" : rest;
      if (!out[field]) out[field] = v;
    }
  }
  return out;
}
