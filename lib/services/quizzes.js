import "server-only";
import mongoose from "mongoose";
import Quiz from "@/models/Quiz";
import Attempt from "@/models/Attempt";
import Membership from "@/models/Membership";
import Group from "@/models/Group";
import "@/models/User";
import { badRequest, forbidden, notFound } from "../errors";
import { atLeast } from "../permissions";

const oid = (id) => new mongoose.Types.ObjectId(String(id));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Works out what the current user may do with a quiz.
 * Org-level checks use the user's membership in the quiz's own org,
 * so access is correct even if they're currently "in" another org.
 */
export async function resolveAccess(quiz, ctx) {
  const userId = ctx?.user?.id;
  const isAuthor = !!userId && String(quiz.createdBy) === userId;
  let membership = null;
  if (userId && quiz.org) {
    membership = await Membership.findOne({ org: quiz.org, user: userId }).lean();
  }
  const isOrgAdmin = !!membership && atLeast(membership.role, "admin");
  const canManage = isAuthor || isOrgAdmin;

  let canSee = false;
  switch (quiz.visibility) {
    case "public":
    case "link":
      canSee = true;
      break;
    case "org":
      canSee = !!membership;
      break;
    case "assigned":
      canSee = !!membership && (await isAssignedTo(quiz, userId));
      break;
    default:
      canSee = false;
  }
  canSee = canSee || canManage;

  const now = new Date();
  let blockedReason = null;
  if (!canSee) blockedReason = "You don't have access to this quiz";
  else if (quiz.status !== "published" && !canManage) blockedReason = "This quiz isn't open yet";
  else if (quiz.status === "archived") blockedReason = "This quiz has been archived";
  else if (quiz.availableFrom && quiz.availableFrom > now && !canManage) blockedReason = "This quiz hasn't opened yet";
  else if (quiz.dueAt && quiz.dueAt < now && !canManage) blockedReason = "This quiz is closed";

  return { canManage, canSee, canTake: !!userId && !blockedReason, blockedReason, membership };
}

async function isAssignedTo(quiz, userId) {
  if (quiz.assignedUsers?.some((u) => String(u) === userId)) return true;
  if (!quiz.assignedGroups?.length) return false;
  return !!(await Group.exists({ _id: { $in: quiz.assignedGroups }, members: oid(userId) }));
}

export async function getQuizOrThrow(id) {
  if (!mongoose.isValidObjectId(id)) throw notFound("Quiz not found");
  const quiz = await Quiz.findById(id).lean();
  if (!quiz) throw notFound("Quiz not found");
  return withLegacyDefaults(quiz);
}

/** Quizzes saved before the v2 migration lack these fields; lean() doesn't apply schema defaults. */
export function withLegacyDefaults(quiz) {
  quiz.visibility ??= quiz.isPublic === false ? "private" : "public";
  quiz.status ??= "published";
  quiz.org ??= null;
  quiz.settings = { timeLimitMinutes: 0, passingScore: 60, maxAttempts: 0, shuffleQuestions: false, shuffleOptions: false, revealAnswers: "immediately", showLeaderboard: true, questionTimeSeconds: 0, tabSwitchPolicy: "off", tabSwitchPenalty: 10, tabSwitchLimit: 3, ...(quiz.settings || {}) };
  return quiz;
}

/** Shape sent to people taking the quiz: no answers or explanations. */
export function publicQuizShape(quiz) {
  return {
    id: String(quiz._id),
    title: quiz.title,
    description: quiz.description || "",
    category: quiz.category || "",
    questionCount: quiz.questions.length,
    totalPoints: quiz.questions.reduce((s, q) => s + (q.points || 1), 0),
    visibility: quiz.visibility,
    status: quiz.status,
    settings: quiz.settings,
    availableFrom: quiz.availableFrom || null,
    dueAt: quiz.dueAt || null,
    createdAt: quiz.createdAt,
  };
}

/** Full shape for the editor. */
export function editorQuizShape(quiz) {
  return {
    ...publicQuizShape(quiz),
    questions: quiz.questions.map((q) => ({
      question: q.question,
      options: q.options,
      answer: q.answer,
      points: q.points ?? 1,
      explanation: q.explanation || "",
    })),
    assignedGroups: (quiz.assignedGroups || []).map(String),
    assignedUsers: (quiz.assignedUsers || []).map(String),
    org: quiz.org ? String(quiz.org) : null,
  };
}

// ---------- Listing ----------

export async function listPublicQuizzes({ search = "", category = "", page = 1, pageSize = 24 } = {}) {
  const filter = { visibility: "public", status: "published" };
  if (search) {
    const rx = new RegExp(escapeRegex(search.slice(0, 100)), "i");
    filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
  }
  if (category) filter.category = category;

  const [items, total, categories] = await Promise.all([
    Quiz.find(filter)
      .select("title description category questions.points settings createdAt createdBy")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Quiz.countDocuments(filter),
    Quiz.distinct("category", { visibility: "public", status: "published", category: { $nin: [null, ""] } }),
  ]);

  const counts = await attemptCounts(items.map((q) => q._id));
  return {
    items: items.map((q) => ({
      id: String(q._id),
      title: q.title,
      description: q.description || "",
      category: q.category || "",
      questionCount: q.questions.length,
      timeLimitMinutes: q.settings?.timeLimitMinutes || 0,
      author: q.createdBy?.name || "Unknown",
      attempts: counts.get(String(q._id)) || 0,
      createdAt: q.createdAt,
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    categories: categories.sort(),
  };
}

async function attemptCounts(quizIds) {
  if (!quizIds.length) return new Map();
  const rows = await Attempt.aggregate([
    { $match: { quiz: { $in: quizIds }, status: "submitted" } },
    { $group: { _id: "$quiz", n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
}

/** Quizzes the user authored in the current workspace, or every quiz in the org for admins. */
export async function listManagedQuizzes(ctx, { scope = "mine", status } = {}) {
  const filter = { org: ctx.org ? oid(ctx.org.id) : null };
  const isAdmin = ctx.role && atLeast(ctx.role, "admin");
  if (scope === "mine" || !isAdmin) filter.createdBy = oid(ctx.user.id);
  if (status) filter.status = status;
  else filter.status = { $ne: "archived" };

  const quizzes = await Quiz.find(filter)
    .select("title description category status visibility questions.points settings dueAt availableFrom createdAt updatedAt createdBy")
    .populate("createdBy", "name")
    .sort({ updatedAt: -1 })
    .lean();

  const stats = await Attempt.aggregate([
    { $match: { quiz: { $in: quizzes.map((q) => q._id) }, status: "submitted" } },
    { $group: { _id: "$quiz", attempts: { $sum: 1 }, people: { $addToSet: "$user" }, avg: { $avg: "$score" } } },
  ]);
  const byQuiz = new Map(stats.map((s) => [String(s._id), s]));

  return quizzes.map((raw) => {
    const q = withLegacyDefaults(raw);
    const s = byQuiz.get(String(q._id));
    return {
      ...publicQuizShape(q),
      author: q.createdBy?.name || "",
      updatedAt: q.updatedAt || q.createdAt,
      attempts: s?.attempts || 0,
      participants: s?.people.length || 0,
      averageScore: s ? Math.round(s.avg * 10) / 10 : null,
    };
  });
}

/** Published quizzes assigned to (or open to) the current member, with their progress. */
export async function listAssignedQuizzes(ctx) {
  if (!ctx.org) return [];
  const userId = oid(ctx.user.id);
  const myGroups = await Group.find({ org: ctx.org.id, members: userId }).select("_id").lean();

  const quizzes = await Quiz.find({
    org: oid(ctx.org.id),
    status: "published",
    $or: [
      { visibility: "org" },
      { visibility: "assigned", assignedUsers: userId },
      { visibility: "assigned", assignedGroups: { $in: myGroups.map((g) => g._id) } },
    ],
  })
    .select("title description category questions.points settings dueAt availableFrom createdAt visibility status")
    .sort({ dueAt: 1, createdAt: -1 })
    .lean();

  const attempts = await Attempt.aggregate([
    { $match: { quiz: { $in: quizzes.map((q) => q._id) }, user: userId } },
    {
      $group: {
        _id: "$quiz",
        submitted: { $sum: { $cond: [{ $eq: ["$status", "submitted"] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } },
        best: { $max: "$score" },
        passed: { $max: "$passed" },
      },
    },
  ]);
  const byQuiz = new Map(attempts.map((a) => [String(a._id), a]));
  const now = new Date();

  return quizzes.map((q) => {
    const a = byQuiz.get(String(q._id));
    const maxAttempts = q.settings?.maxAttempts || 0;
    let state = "todo";
    if (q.availableFrom && q.availableFrom > now) state = "upcoming";
    else if (a?.inProgress) state = "in_progress";
    else if (a?.submitted) state = "done";
    else if (q.dueAt && q.dueAt < now) state = "missed";
    return {
      ...publicQuizShape(q),
      state,
      attemptsUsed: a?.submitted || 0,
      attemptsLeft: maxAttempts ? Math.max(0, maxAttempts - (a?.submitted || 0)) : null,
      bestScore: a?.best ?? null,
      passed: a?.passed ?? null,
    };
  });
}

// ---------- Mutations ----------

async function validateAssignment(ctx, orgId, data) {
  if (!orgId) {
    // Personal quizzes can't target an org audience
    if (["org", "assigned"].includes(data.visibility)) {
      throw badRequest("Join or create an organization to assign quizzes to people");
    }
    return { assignedGroups: [], assignedUsers: [] };
  }
  const [groups, members] = await Promise.all([
    data.assignedGroups.length
      ? Group.find({ _id: { $in: data.assignedGroups }, org: orgId }).select("_id").lean()
      : [],
    data.assignedUsers.length
      ? Membership.find({ org: orgId, user: { $in: data.assignedUsers } }).select("user").lean()
      : [],
  ]);
  return { assignedGroups: groups.map((g) => g._id), assignedUsers: members.map((m) => m.user) };
}

export async function createQuiz(ctx, data) {
  const orgId = ctx.org?.id || null;
  if (orgId && !atLeast(ctx.role, "instructor")) {
    throw forbidden(`Only ${ctx.terms.instructors.toLowerCase()} and admins can create ${ctx.terms.assessments.toLowerCase()}`);
  }
  const assignment = await validateAssignment(ctx, orgId, data);
  return Quiz.create({ ...data, ...assignment, org: orgId, createdBy: ctx.user.id });
}

export async function loadManageableQuiz(ctx, id) {
  if (!mongoose.isValidObjectId(id)) throw notFound("Quiz not found");
  const quiz = await Quiz.findById(id);
  if (!quiz) throw notFound("Quiz not found");
  const { canManage } = await resolveAccess(quiz, ctx);
  if (!canManage) throw forbidden("You can only change quizzes you manage");
  return quiz;
}

export async function updateQuiz(ctx, id, data) {
  const quiz = await loadManageableQuiz(ctx, id);
  const assignment = await validateAssignment(ctx, quiz.org ? String(quiz.org) : null, data);

  // Changing questions after people have answered would corrupt their results
  const hasAttempts = await Attempt.exists({ quiz: quiz._id, status: "submitted" });
  if (hasAttempts && questionsChanged(quiz.questions, data.questions)) {
    throw badRequest(
      "People have already taken this quiz, so its questions are locked. Duplicate it to make a new version."
    );
  }

  Object.assign(quiz, data, assignment);
  await quiz.save();
  return quiz;
}

function questionsChanged(oldQs, newQs) {
  if (oldQs.length !== newQs.length) return true;
  return oldQs.some((q, i) => {
    const n = newQs[i];
    return q.question !== n.question || q.answer !== n.answer || (q.points ?? 1) !== n.points ||
      q.options.length !== n.options.length || q.options.some((o, j) => o !== n.options[j]);
  });
}

export async function duplicateQuiz(ctx, id) {
  const quiz = await loadManageableQuiz(ctx, id);
  const copy = quiz.toObject();
  delete copy._id;
  delete copy.createdAt;
  delete copy.updatedAt;
  copy.questions = copy.questions.map(({ _id, ...q }) => q);
  return Quiz.create({ ...copy, title: `${quiz.title} (copy)`.slice(0, 150), status: "draft", createdBy: ctx.user.id });
}

export async function deleteQuiz(ctx, id) {
  const quiz = await loadManageableQuiz(ctx, id);
  await Attempt.deleteMany({ quiz: quiz._id });
  await quiz.deleteOne();
}
