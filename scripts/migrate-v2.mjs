/**
 * One-off, idempotent migration from the v1 data model to v2.
 *
 *   npm run migrate              # apply
 *   npm run migrate -- --dry-run # report only
 *
 * - users:    lowercase emails, add sessionVersion/activeOrg
 * - quizzes:  isPublic -> visibility, add status/settings/org
 * - results:  copied into attempts (one submitted attempt per old result)
 *
 * Back up the database before running it in production.
 */
import mongoose from "mongoose";

const DRY = process.argv.includes("--dry-run");
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set");
  process.exit(1);
}

await mongoose.connect(uri);
const db = mongoose.connection.db;
const log = (...a) => console.log(DRY ? "[dry-run]" : "", ...a);

// ---- users ----
const users = db.collection("users");
let userFixes = 0;
const seen = new Map();
for await (const u of users.find({}, { projection: { email: 1 } })) {
  const lower = u.email.trim().toLowerCase();
  if (seen.has(lower)) {
    console.warn(`! Duplicate email after lowercasing: ${lower} (${seen.get(lower)} and ${u._id}). Resolve by hand.`);
    continue;
  }
  seen.set(lower, u._id);
  if (lower !== u.email) {
    userFixes++;
    if (!DRY) await users.updateOne({ _id: u._id }, { $set: { email: lower } });
  }
}
const userDefaults = DRY
  ? { modifiedCount: await users.countDocuments({ sessionVersion: { $exists: false } }) }
  : await users.updateMany({ sessionVersion: { $exists: false } }, { $set: { sessionVersion: 0, activeOrg: null } });
log(`users: ${userFixes} emails lowercased, ${userDefaults.modifiedCount} given session defaults`);

// ---- quizzes ----
const quizzes = db.collection("quizzes");
const legacyQuizFilter = { visibility: { $exists: false } };
const legacyCount = await quizzes.countDocuments(legacyQuizFilter);
if (!DRY && legacyCount) {
  await quizzes.updateMany(legacyQuizFilter, [
    {
      $set: {
        visibility: { $cond: [{ $eq: ["$isPublic", false] }, "private", "public"] },
        status: "published",
        org: null,
        assignedGroups: [],
        assignedUsers: [],
        settings: {
          timeLimitMinutes: 0,
          passingScore: 60,
          maxAttempts: 0,
          shuffleQuestions: false,
          shuffleOptions: false,
          revealAnswers: "immediately",
          showLeaderboard: true,
        },
        updatedAt: { $ifNull: ["$updatedAt", "$createdAt"] },
      },
    },
    { $unset: "isPublic" },
  ]);
}
log(`quizzes: ${legacyCount} converted`);

// ---- results -> attempts ----
const results = db.collection("results");
const attempts = db.collection("attempts");
let copied = 0;
let skipped = 0;
const quizCache = new Map();

for await (const r of results.find({})) {
  if (await attempts.findOne({ legacyResultId: r._id }, { projection: { _id: 1 } })) {
    skipped++;
    continue;
  }
  let quiz = quizCache.get(String(r.quiz));
  if (quiz === undefined) {
    quiz = await quizzes.findOne({ _id: r.quiz }, { projection: { questions: 1, org: 1, "settings.passingScore": 1 } });
    quizCache.set(String(r.quiz), quiz);
  }
  if (!quiz || !r.user) {
    skipped++;
    continue;
  }
  const total = quiz.questions?.length || 0;
  const score = Math.round((r.score || 0) * 10) / 10;
  const when = r.createdAt || new Date();
  copied++;
  if (!DRY) {
    await attempts.insertOne({
      quiz: r.quiz,
      user: r.user,
      org: quiz.org || null,
      attemptNumber: 1,
      status: "submitted",
      questionOrder: [...Array(total).keys()],
      answers: {},
      startedAt: when,
      submittedAt: when,
      durationSeconds: null,
      autoSubmitted: false,
      score,
      pointsEarned: Math.round((score / 100) * total),
      pointsTotal: total,
      correct: Math.round((score / 100) * total),
      total,
      passed: score >= (quiz.settings?.passingScore ?? 60),
      results: [],
      legacyResultId: r._id,
      createdAt: when,
      updatedAt: when,
    });
  }
}
log(`results: ${copied} copied to attempts, ${skipped} skipped (already migrated or orphaned)`);
log("Old 'results' collection left untouched. Drop it once you've checked the data.");

await mongoose.disconnect();
