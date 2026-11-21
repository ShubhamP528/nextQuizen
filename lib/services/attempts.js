import "server-only";
import mongoose from "mongoose";
import Attempt from "@/models/Attempt";
import Quiz from "@/models/Quiz";
import { badRequest, forbidden, notFound } from "../errors";
import { applyTabSwitchRule, gradeAttempt, seededOrder } from "../scoring";
import { getQuizOrThrow, resolveAccess, withLegacyDefaults } from "./quizzes";

// Network latency allowance after the overall deadline before answers are refused
const GRACE_MS = 30_000;
// Latency allowance for each question when the per-question timer is on
const QUESTION_GRACE_MS = 3_000;
// Two "left the test" reports closer together than this count once (blur + hidden fire together)
const LEAVE_DEBOUNCE_MS = 1_500;

function attemptExpired(attempt, now = Date.now()) {
  return attempt.deadline && attempt.deadline.getTime() + GRACE_MS < now;
}

const isSequential = (attempt) => (attempt.rules?.questionTimeSeconds || 0) > 0;

function positionExpired(attempt, now = Date.now()) {
  if (!isSequential(attempt) || !attempt.positionStartedAt) return false;
  return attempt.positionStartedAt.getTime() + attempt.rules.questionTimeSeconds * 1000 + QUESTION_GRACE_MS < now;
}

/** The rules an attempt is held to, copied from the quiz at start time. */
function rulesFrom(settings = {}) {
  return {
    questionTimeSeconds: settings.questionTimeSeconds || 0,
    tabSwitchPolicy: settings.tabSwitchPolicy || "off",
    tabSwitchPenalty: settings.tabSwitchPenalty ?? 10,
    tabSwitchLimit: settings.tabSwitchLimit ?? 3,
  };
}

function playerQuestion(quiz, attempt, qi) {
  const q = quiz.questions[qi];
  const options = quiz.settings?.shuffleOptions
    ? seededOrder(q.options.length, `${attempt._id}:${qi}`).map((oi) => q.options[oi])
    : q.options;
  return { index: qi, question: q.question, options, points: q.points ?? 1 };
}

/**
 * What the player needs. With the per-question timer on, only the current
 * question is sent, so nobody can read ahead.
 */
function playerPayload(quiz, attempt) {
  const rules = attempt.rules || rulesFrom();
  const sequential = isSequential(attempt);
  const order = attempt.questionOrder;
  return {
    attemptId: String(attempt._id),
    attemptNumber: attempt.attemptNumber,
    quiz: {
      id: String(quiz._id),
      title: quiz.title,
      description: quiz.description || "",
      timeLimitMinutes: quiz.settings?.timeLimitMinutes || 0,
      passingScore: quiz.settings?.passingScore ?? 60,
    },
    total: order.length,
    questions: sequential
      ? [playerQuestion(quiz, attempt, order[attempt.currentPosition])]
      : order.map((qi) => playerQuestion(quiz, attempt, qi)),
    sequential,
    position: sequential ? attempt.currentPosition : null,
    positionStartedAt: sequential ? attempt.positionStartedAt : null,
    rules: {
      questionTimeSeconds: rules.questionTimeSeconds,
      tabSwitchPolicy: rules.tabSwitchPolicy,
      tabSwitchPenalty: rules.tabSwitchPenalty,
      tabSwitchLimit: rules.tabSwitchLimit,
    },
    tabSwitches: attempt.tabSwitches || 0,
    answers: Object.fromEntries(attempt.answers || []),
    startedAt: attempt.startedAt,
    deadline: attempt.deadline || null,
    serverNow: new Date(),
  };
}

/** Information shown on the "ready to start?" screen. */
export async function getStartInfo(ctx, quizId) {
  const quiz = await getQuizOrThrow(quizId);
  const access = await resolveAccess(quiz, ctx);
  if (!access.canSee) throw forbidden("You don't have access to this quiz");

  let used = 0;
  let inProgress = null;
  let best = null;
  if (ctx) {
    const mine = await Attempt.find({ quiz: quiz._id, user: ctx.user.id }).select("status score deadline").lean();
    used = mine.filter((a) => a.status === "submitted").length;
    inProgress = mine.find((a) => a.status === "in_progress") || null;
    const scores = mine.filter((a) => a.status === "submitted").map((a) => a.score);
    best = scores.length ? Math.max(...scores) : null;
  }
  const max = quiz.settings?.maxAttempts || 0;
  return {
    quiz,
    access,
    attemptsUsed: used,
    attemptsLeft: max ? Math.max(0, max - used) : null,
    hasInProgress: !!inProgress && !attemptExpired(inProgress),
    bestScore: best,
  };
}

/**
 * Starts a new attempt or resumes the open one. If the open one ran out of
 * time while the person was away, it's submitted and they're sent to the result
 * (instead of silently starting, and using up, another attempt).
 */
export async function startAttempt(ctx, quizId) {
  const quiz = await getQuizOrThrow(quizId);
  const access = await resolveAccess(quiz, ctx);
  if (!access.canTake) throw forbidden(access.blockedReason || "You can't take this quiz");
  if (!quiz.questions.length) throw badRequest("This quiz has no questions yet");

  const open = await Attempt.findOne({ quiz: quiz._id, user: ctx.user.id, status: "in_progress" });
  if (open) {
    if (attemptExpired(open)) {
      await finalize(open, quiz, { reason: "time" });
      return { finished: true, attemptId: String(open._id) };
    }
    // The question that was on screen kept its clock running while they were away
    if (positionExpired(open)) {
      const done = await moveToNextQuestion(open, quiz);
      if (done) return { finished: true, attemptId: String(open._id) };
    }
    return playerPayload(quiz, open);
  }

  const used = await Attempt.countDocuments({ quiz: quiz._id, user: ctx.user.id, status: "submitted" });
  const max = quiz.settings?.maxAttempts || 0;
  if (max && used >= max) {
    throw forbidden(`You've used all ${max} attempt${max === 1 ? "" : "s"} for this quiz`);
  }

  const now = new Date();
  const _id = new mongoose.Types.ObjectId();
  const n = quiz.questions.length;
  const rules = rulesFrom(quiz.settings);

  let deadline = null;
  if (quiz.settings?.timeLimitMinutes) {
    deadline = new Date(now.getTime() + quiz.settings.timeLimitMinutes * 60_000);
  }
  if (rules.questionTimeSeconds) {
    // Upper bound for the whole sitting, so abandoned attempts still close
    const perQuestion = new Date(now.getTime() + n * (rules.questionTimeSeconds * 1000 + 5_000));
    if (!deadline || perQuestion < deadline) deadline = perQuestion;
  }
  if (quiz.dueAt && (!deadline || quiz.dueAt < deadline)) deadline = quiz.dueAt;

  const attempt = await Attempt.create({
    _id,
    quiz: quiz._id,
    user: ctx.user.id,
    org: quiz.org || null,
    attemptNumber: used + 1,
    questionOrder: quiz.settings?.shuffleQuestions ? seededOrder(n, _id) : [...Array(n).keys()],
    startedAt: now,
    deadline,
    rules,
    currentPosition: 0,
    positionStartedAt: rules.questionTimeSeconds ? now : undefined,
  });
  return playerPayload(quiz, attempt);
}

async function loadOwnAttempt(ctx, attemptId) {
  if (!mongoose.isValidObjectId(attemptId)) throw notFound("Attempt not found");
  const attempt = await Attempt.findOne({ _id: attemptId, user: ctx.user.id });
  if (!attempt) throw notFound("Attempt not found");
  return attempt;
}

const validAnswer = (quiz, key, value) => {
  const q = quiz.questions[Number(key)];
  return !!q && typeof value === "string" && q.options.includes(value);
};

function sanitizeAnswers(quiz, answers) {
  const clean = {};
  for (const [key, value] of Object.entries(answers || {})) {
    if (validAnswer(quiz, key, value)) clean[key] = value;
  }
  return clean;
}

/** In per-question mode only the question on screen can be answered, and only in its time. */
function writableAnswers(attempt, quiz, answers) {
  const clean = sanitizeAnswers(quiz, answers);
  if (!isSequential(attempt)) return clean;
  if (positionExpired(attempt)) return {};
  const currentKey = String(attempt.questionOrder[attempt.currentPosition]);
  return currentKey in clean ? { [currentKey]: clean[currentKey] } : {};
}

/** Autosave — keeps progress safe if the browser closes or the connection drops. */
export async function saveAnswers(ctx, attemptId, answers) {
  const attempt = await loadOwnAttempt(ctx, attemptId);
  if (attempt.status !== "in_progress") throw badRequest("This attempt has already been submitted");
  if (attemptExpired(attempt)) throw badRequest("Time is up for this attempt");
  const quiz = await Quiz.findById(attempt.quiz).select("questions").lean();
  if (isSequential(attempt) && positionExpired(attempt)) throw badRequest("Time is up for this question");
  for (const [k, v] of Object.entries(writableAnswers(attempt, quiz, answers))) attempt.answers.set(k, v);
  await attempt.save();
  return { saved: attempt.answers.size };
}

/** Moves a per-question attempt to the next question; finalizes after the last. Returns true when finished. */
async function moveToNextQuestion(attempt, quiz) {
  attempt.currentPosition += 1;
  if (attempt.currentPosition >= attempt.questionOrder.length) {
    attempt.currentPosition = attempt.questionOrder.length - 1;
    await finalize(attempt, quiz, { reason: "manual" });
    return true;
  }
  attempt.positionStartedAt = new Date();
  await attempt.save();
  return false;
}

/**
 * Per-question mode: records the answer for the current question (if still in
 * time) and moves on. `position` makes retries idempotent: a repeated request
 * for a question already passed just returns the current state.
 */
export async function advanceAttempt(ctx, attemptId, { position, answer }) {
  const attempt = await loadOwnAttempt(ctx, attemptId);
  const quiz = withLegacyDefaults(await Quiz.findById(attempt.quiz).lean());
  if (attempt.status === "submitted") return { finished: true, attemptId: String(attempt._id) };
  if (!isSequential(attempt)) throw badRequest("This quiz doesn't use a per-question timer");

  if (position === attempt.currentPosition) {
    const key = String(attempt.questionOrder[position]);
    if (answer && !positionExpired(attempt) && !attemptExpired(attempt) && validAnswer(quiz, key, answer)) {
      attempt.answers.set(key, answer);
    }
    if (attemptExpired(attempt)) {
      await finalize(attempt, quiz, { reason: "time" });
      return { finished: true, attemptId: String(attempt._id) };
    }
    const done = await moveToNextQuestion(attempt, quiz);
    if (done) return { finished: true, attemptId: String(attempt._id) };
  }
  return playerPayload(quiz, attempt);
}

export async function submitAttempt(ctx, attemptId, answers) {
  const attempt = await loadOwnAttempt(ctx, attemptId);
  if (attempt.status === "submitted") return { attemptId: String(attempt._id), alreadySubmitted: true };
  const quiz = withLegacyDefaults(await Quiz.findById(attempt.quiz).lean());
  if (!quiz) throw notFound("Quiz not found");

  // Late answers are ignored; whatever was autosaved before the deadline counts
  const late = attemptExpired(attempt);
  if (!late) {
    for (const [k, v] of Object.entries(writableAnswers(attempt, quiz, answers))) attempt.answers.set(k, v);
  }
  await finalize(attempt, quiz, { reason: late ? "time" : "manual" });
  return { attemptId: String(attempt._id), score: attempt.score, passed: attempt.passed, late };
}

/**
 * The person left the test page (switched tab, app or window). The server
 * keeps the count and applies the quiz's rule.
 */
export async function recordLeave(ctx, attemptId) {
  const attempt = await loadOwnAttempt(ctx, attemptId);
  const policy = attempt.rules?.tabSwitchPolicy || "off";
  const result = () => ({
    tabSwitches: attempt.tabSwitches,
    policy,
    limit: attempt.rules?.tabSwitchLimit || 0,
    penalty: attempt.rules?.tabSwitchPenalty || 0,
    submitted: attempt.status === "submitted",
    attemptId: String(attempt._id),
  });
  if (attempt.status !== "in_progress" || policy === "off") return result();

  const now = Date.now();
  if (attempt.lastLeaveAt && now - attempt.lastLeaveAt.getTime() < LEAVE_DEBOUNCE_MS) return result();

  attempt.tabSwitches += 1;
  attempt.lastLeaveAt = new Date(now);
  attempt.flagged = true;

  if (policy === "auto_submit" && attempt.tabSwitches >= (attempt.rules.tabSwitchLimit || 1)) {
    const quiz = withLegacyDefaults(await Quiz.findById(attempt.quiz).lean());
    await finalize(attempt, quiz, { reason: "tab_switch" });
  } else {
    await attempt.save();
  }
  return result();
}

async function finalize(attempt, quiz, { reason = "manual" } = {}) {
  const graded = gradeAttempt(quiz.questions, Object.fromEntries(attempt.answers), quiz.settings?.passingScore ?? 60);
  const rules = attempt.rules?.tabSwitchPolicy ? attempt.rules : rulesFrom(quiz.settings);
  const { score, penalty, flagged } = applyTabSwitchRule(graded.score, attempt.tabSwitches, rules);
  const end = reason === "time" && attempt.deadline && attempt.deadline < new Date() ? attempt.deadline : new Date();
  Object.assign(attempt, {
    status: "submitted",
    submittedAt: end,
    durationSeconds: Math.max(0, Math.round((end - attempt.startedAt) / 1000)),
    autoSubmitted: reason !== "manual",
    submitReason: reason,
    rawScore: graded.score,
    penalty,
    flagged,
    score,
    pointsEarned: graded.pointsEarned,
    pointsTotal: graded.pointsTotal,
    correct: graded.correct,
    total: graded.total,
    passed: score >= (quiz.settings?.passingScore ?? 60),
    results: graded.breakdown.map((b) => ({ index: b.index, isCorrect: b.isCorrect })),
  });
  await attempt.save();
}

/** Result page: the taker sees their own; quiz managers see anyone's. */
export async function getAttemptReview(ctx, attemptId) {
  if (!mongoose.isValidObjectId(attemptId)) throw notFound("Result not found");
  const attempt = await Attempt.findById(attemptId).populate("user", "name email").lean();
  if (!attempt || !attempt.user) throw notFound("Result not found");
  const quiz = await Quiz.findById(attempt.quiz).lean();
  if (!quiz) throw notFound("This quiz has been deleted");

  const isOwner = String(attempt.user._id) === ctx.user.id;
  const { canManage } = await resolveAccess(quiz, ctx);
  if (!isOwner && !canManage) throw forbidden("You can't view this result");
  if (attempt.status !== "submitted") throw badRequest("This attempt hasn't been submitted yet");

  const reveal = quiz.settings?.revealAnswers || "immediately";
  const revealed =
    canManage ||
    reveal === "immediately" ||
    (reveal === "after_due" && quiz.dueAt && quiz.dueAt < new Date());

  const answers = attempt.answers || {};
  const correctness = new Map((attempt.results || []).map((r) => [r.index, r.isCorrect]));
  const order = attempt.questionOrder?.length ? attempt.questionOrder : quiz.questions.map((_, i) => i);

  return {
    id: String(attempt._id),
    quiz: {
      id: String(quiz._id),
      title: quiz.title,
      passingScore: quiz.settings?.passingScore ?? 60,
      showLeaderboard: quiz.settings?.showLeaderboard ?? true,
      revealAnswers: reveal,
      dueAt: quiz.dueAt || null,
    },
    taker: { name: attempt.user.name, email: attempt.user.email, isMe: isOwner },
    canManage,
    revealed: !!revealed,
    attemptNumber: attempt.attemptNumber,
    score: attempt.score,
    passed: attempt.passed,
    correct: attempt.correct,
    total: attempt.total,
    pointsEarned: attempt.pointsEarned,
    pointsTotal: attempt.pointsTotal,
    durationSeconds: attempt.durationSeconds,
    submittedAt: attempt.submittedAt,
    autoSubmitted: attempt.autoSubmitted,
    submitReason: attempt.submitReason || (attempt.autoSubmitted ? "time" : "manual"),
    integrity: {
      policy: attempt.rules?.tabSwitchPolicy || "off",
      tabSwitches: attempt.tabSwitches || 0,
      flagged: !!attempt.flagged,
      penalty: attempt.penalty || 0,
      rawScore: attempt.rawScore ?? attempt.score,
      questionTimeSeconds: attempt.rules?.questionTimeSeconds || 0,
    },
    questions: revealed
      ? order.map((qi) => {
          const q = quiz.questions[qi];
          return {
            index: qi,
            question: q.question,
            options: q.options,
            answer: q.answer,
            selected: answers[String(qi)] ?? null,
            isCorrect: !!correctness.get(qi),
            points: q.points ?? 1,
            explanation: q.explanation || "",
          };
        })
      : [],
  };
}

export async function listMyAttempts(ctx, { limit = 50 } = {}) {
  const attempts = await Attempt.find({ user: ctx.user.id, status: "submitted" })
    .populate("quiz", "title settings.passingScore")
    .sort({ submittedAt: -1 })
    .limit(limit)
    .lean();
  return attempts
    .filter((a) => a.quiz)
    .map((a) => ({
      id: String(a._id),
      quizId: String(a.quiz._id),
      quizTitle: a.quiz.title,
      score: a.score,
      passed: a.passed,
      correct: a.correct,
      total: a.total,
      attemptNumber: a.attemptNumber,
      durationSeconds: a.durationSeconds,
      submittedAt: a.submittedAt,
      flagged: !!a.flagged,
      tabSwitches: a.tabSwitches || 0,
    }));
}

/**
 * Best submitted attempt per person, ranked by score (after any tab-switch
 * deduction), then speed. Flagged attempts carry their switch count.
 */
export async function getLeaderboard(quizId, limit = 25) {
  const rows = await Attempt.aggregate([
    { $match: { quiz: new mongoose.Types.ObjectId(String(quizId)), status: "submitted" } },
    { $sort: { score: -1, durationSeconds: 1, submittedAt: 1 } },
    {
      $group: {
        _id: "$user",
        score: { $first: "$score" },
        durationSeconds: { $first: "$durationSeconds" },
        submittedAt: { $first: "$submittedAt" },
        flagged: { $first: "$flagged" },
        tabSwitches: { $first: "$tabSwitches" },
        penalty: { $first: "$penalty" },
      },
    },
    { $sort: { score: -1, durationSeconds: 1, submittedAt: 1 } },
    { $limit: limit },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
    { $project: { userId: "$_id", name: "$user.name", score: 1, durationSeconds: 1, submittedAt: 1, flagged: 1, tabSwitches: 1, penalty: 1 } },
  ]);
  return rows.map((r, i) => ({
    rank: i + 1,
    userId: String(r.userId),
    name: r.name,
    score: r.score,
    durationSeconds: r.durationSeconds,
    submittedAt: r.submittedAt,
    flagged: !!r.flagged,
    tabSwitches: r.tabSwitches || 0,
    penalty: r.penalty || 0,
  }));
}
