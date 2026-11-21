import "server-only";
import mongoose from "mongoose";
import Attempt from "@/models/Attempt";
import Quiz from "@/models/Quiz";
import Membership from "@/models/Membership";
import Group from "@/models/Group";
import { distribution, round1, summarize } from "../scoring";
import { atLeast } from "../permissions";
import { loadManageableQuiz } from "./quizzes";

const oid = (id) => new mongoose.Types.ObjectId(String(id));

/** Who is expected to take this quiz (for completion tracking). */
async function audienceFor(quiz) {
  if (!quiz.org) return null;
  if (quiz.visibility === "org") {
    const ms = await Membership.find({ org: quiz.org, role: "member" }).populate("user", "name email").lean();
    return ms.filter((m) => m.user).map((m) => ({ id: String(m.user._id), name: m.user.name, email: m.user.email, externalId: m.externalId || "" }));
  }
  if (quiz.visibility === "assigned") {
    const groups = await Group.find({ _id: { $in: quiz.assignedGroups } }).select("members").lean();
    const ids = new Set([...quiz.assignedUsers.map(String), ...groups.flatMap((g) => g.members.map(String))]);
    const ms = await Membership.find({ org: quiz.org, user: { $in: [...ids].map(oid) } }).populate("user", "name email").lean();
    return ms.filter((m) => m.user).map((m) => ({ id: String(m.user._id), name: m.user.name, email: m.user.email, externalId: m.externalId || "" }));
  }
  return null;
}

export async function getQuizAnalytics(ctx, quizId) {
  const quiz = (await loadManageableQuiz(ctx, quizId)).toObject();
  const attempts = await Attempt.find({ quiz: quiz._id, status: "submitted" })
    .populate("user", "name email")
    .sort({ submittedAt: -1 })
    .lean();
  const valid = attempts.filter((a) => a.user);

  // Best attempt per person drives the headline numbers
  const best = new Map();
  for (const a of valid) {
    const k = String(a.user._id);
    if (!best.has(k) || a.score > best.get(k).score) best.set(k, a);
  }
  const bestScores = [...best.values()].map((a) => a.score);
  const passCount = [...best.values()].filter((a) => a.passed).length;

  // Item analysis: how often each question was answered correctly
  const items = quiz.questions.map((q, i) => {
    let answered = 0;
    let right = 0;
    const picks = Object.fromEntries(q.options.map((o) => [o, 0]));
    for (const a of valid) {
      const r = a.results?.find((x) => x.index === i);
      if (r) {
        answered += 1;
        if (r.isCorrect) right += 1;
      }
      const sel = a.answers?.[String(i)];
      if (sel && sel in picks) picks[sel] += 1;
    }
    return {
      index: i,
      question: q.question,
      answer: q.answer,
      correctRate: answered ? round1((right / answered) * 100) : null,
      picks: q.options.map((o) => ({ option: o, count: picks[o], isAnswer: o === q.answer })),
    };
  });

  const audience = await audienceFor(quiz);
  let completion = null;
  if (audience) {
    const done = audience.filter((p) => best.has(p.id));
    completion = {
      expected: audience.length,
      completed: done.length,
      pending: audience.filter((p) => !best.has(p.id)),
    };
  }

  const durations = valid.map((a) => a.durationSeconds).filter(Number.isFinite);
  const membership = quiz.org
    ? new Map((await Membership.find({ org: quiz.org }).select("user externalId").lean()).map((m) => [String(m.user), m.externalId || ""]))
    : new Map();

  return {
    quiz: { id: String(quiz._id), title: quiz.title, passingScore: quiz.settings?.passingScore ?? 60, questionCount: quiz.questions.length, visibility: quiz.visibility, status: quiz.status, dueAt: quiz.dueAt || null },
    summary: {
      ...summarize(bestScores),
      attempts: valid.length,
      participants: best.size,
      passRate: best.size ? round1((passCount / best.size) * 100) : 0,
      averageDurationSeconds: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
      flaggedAttempts: valid.filter((a) => a.flagged).length,
    },
    tabSwitchPolicy: quiz.settings?.tabSwitchPolicy || "off",
    distribution: distribution(bestScores),
    items,
    completion,
    attempts: valid.map((a) => ({
      id: String(a._id),
      userId: String(a.user._id),
      name: a.user.name,
      email: a.user.email,
      externalId: membership.get(String(a.user._id)) || "",
      attemptNumber: a.attemptNumber,
      score: a.score,
      passed: a.passed,
      correct: a.correct,
      total: a.total,
      durationSeconds: a.durationSeconds,
      submittedAt: a.submittedAt,
      autoSubmitted: !!a.autoSubmitted,
      submitReason: a.submitReason || (a.autoSubmitted ? "time" : "manual"),
      tabSwitches: a.tabSwitches || 0,
      flagged: !!a.flagged,
      penalty: a.penalty || 0,
      rawScore: a.rawScore ?? a.score,
    })),
  };
}

/** Prevents spreadsheet formula injection when people open the CSV in Excel. */
function csvCell(value) {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function exportQuizResultsCsv(ctx, quizId) {
  const data = await getQuizAnalytics(ctx, quizId);
  const REASON = { manual: "Submitted", time: "Time ran out", tab_switch: "Too many tab switches" };
  const header = [
    "Name", "Email", "ID", "Attempt", "Score (%)", "Score before deduction (%)", "Deducted (%)", "Result",
    "Correct", "Questions", "Time (s)", "Tab switches", "Flagged", "How it ended", "Submitted at",
  ];
  const rows = data.attempts.map((a) => [
    a.name, a.email, a.externalId, a.attemptNumber, a.score, a.rawScore, a.penalty, a.passed ? "Pass" : "Fail",
    a.correct, a.total, a.durationSeconds, a.tabSwitches, a.flagged ? "Yes" : "No", REASON[a.submitReason] || "Submitted",
    new Date(a.submittedAt).toISOString(),
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
  return { csv, filename: `${data.quiz.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-results.csv` };
}

/** Headline numbers for the admin/instructor dashboard. */
export async function getOrgOverview(ctx) {
  const orgId = oid(ctx.org.id);
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const isAdmin = atLeast(ctx.role, "admin");
  const quizFilter = { org: orgId, status: { $ne: "archived" }, ...(isAdmin ? {} : { createdBy: oid(ctx.user.id) }) };

  const quizIds = (await Quiz.find(quizFilter).select("_id").lean()).map((q) => q._id);

  const [memberCounts, groupCount, published, drafts, recentStats, recent, upcoming, daily] = await Promise.all([
    Membership.aggregate([{ $match: { org: orgId } }, { $group: { _id: "$role", n: { $sum: 1 } } }]),
    Group.countDocuments({ org: orgId }),
    Quiz.countDocuments({ ...quizFilter, status: "published" }),
    Quiz.countDocuments({ ...quizFilter, status: "draft" }),
    Attempt.aggregate([
      { $match: { quiz: { $in: quizIds }, status: "submitted", submittedAt: { $gte: since } } },
      { $group: { _id: null, n: { $sum: 1 }, avg: { $avg: "$score" }, passed: { $sum: { $cond: ["$passed", 1, 0] } } } },
    ]),
    Attempt.find({ quiz: { $in: quizIds }, status: "submitted" })
      .sort({ submittedAt: -1 })
      .limit(8)
      .populate("user", "name")
      .populate("quiz", "title")
      .lean(),
    Quiz.find({ ...quizFilter, status: "published", dueAt: { $gte: new Date() } }).sort({ dueAt: 1 }).limit(5).select("title dueAt").lean(),
    Attempt.aggregate([
      { $match: { quiz: { $in: quizIds }, status: "submitted", submittedAt: { $gte: new Date(Date.now() - 14 * 864e5) } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$submittedAt" } }, n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const roles = Object.fromEntries(memberCounts.map((r) => [r._id, r.n]));
  const s = recentStats[0];

  // Fill the last 14 days so the chart has no gaps
  const byDay = new Map(daily.map((d) => [d._id, d.n]));
  const activity = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10);
    return { date: d, attempts: byDay.get(d) || 0 };
  });

  return {
    members: Object.values(roles).reduce((a, b) => a + b, 0),
    learners: roles.member || 0,
    staff: (roles.instructor || 0) + (roles.admin || 0) + (roles.owner || 0),
    groups: groupCount,
    published,
    drafts,
    attempts30d: s?.n || 0,
    averageScore30d: s ? round1(s.avg) : null,
    passRate30d: s?.n ? round1((s.passed / s.n) * 100) : null,
    activity,
    recent: recent
      .filter((a) => a.user && a.quiz)
      .map((a) => ({ id: String(a._id), name: a.user.name, quizTitle: a.quiz.title, quizId: String(a.quiz._id), score: a.score, passed: a.passed, submittedAt: a.submittedAt })),
    upcoming: upcoming.map((q) => ({ id: String(q._id), title: q.title, dueAt: q.dueAt })),
  };
}

/** Personal progress numbers for the learner dashboard. */
export async function getLearnerStats(ctx) {
  const [row] = await Attempt.aggregate([
    { $match: { user: oid(ctx.user.id), status: "submitted" } },
    { $group: { _id: null, n: { $sum: 1 }, quizzes: { $addToSet: "$quiz" }, avg: { $avg: "$score" }, passed: { $sum: { $cond: ["$passed", 1, 0] } } } },
  ]);
  return {
    attempts: row?.n || 0,
    quizzes: row?.quizzes.length || 0,
    averageScore: row ? round1(row.avg) : null,
    passRate: row?.n ? round1((row.passed / row.n) * 100) : null,
  };
}
