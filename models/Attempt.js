import mongoose from "mongoose";

/**
 * One sitting of a quiz. Created when the person presses "Start" so the
 * server — not the browser — owns the clock.
 */
const AttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    org: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    attemptNumber: { type: Number, default: 1 },
    status: { type: String, enum: ["in_progress", "submitted"], default: "in_progress" },

    // Order the questions were shown in (indexes into quiz.questions)
    questionOrder: [Number],
    // Saved answers, keyed by original question index
    answers: { type: Map, of: String, default: {} },

    startedAt: { type: Date, default: Date.now },
    deadline: Date, // null when untimed
    submittedAt: Date,
    durationSeconds: Number,
    autoSubmitted: { type: Boolean, default: false },

    // Rules copied from the quiz when the attempt starts, so editing the quiz
    // later can't change the conditions of an attempt already under way
    rules: {
      questionTimeSeconds: { type: Number, default: 0 },
      tabSwitchPolicy: { type: String, default: "off" },
      tabSwitchPenalty: { type: Number, default: 0 },
      tabSwitchLimit: { type: Number, default: 0 },
    },

    // Per-question timer: position in questionOrder and when that question was shown
    currentPosition: { type: Number, default: 0 },
    positionStartedAt: Date,

    // Leaving the test (tab/app/window switches), counted by the server
    tabSwitches: { type: Number, default: 0 },
    lastLeaveAt: Date,
    flagged: { type: Boolean, default: false },
    submitReason: { type: String, enum: ["manual", "time", "tab_switch"], default: "manual" },

    rawScore: Number, // before any tab-switch deduction
    penalty: { type: Number, default: 0 }, // percentage points deducted
    score: Number, // final percentage 0–100 (used for pass/fail and ranking)
    pointsEarned: Number,
    pointsTotal: Number,
    correct: Number,
    total: Number,
    passed: Boolean,
    // Per-question correctness, used for item analysis
    results: [{ _id: false, index: Number, isCorrect: Boolean }],
  },
  { timestamps: true }
);

AttemptSchema.index({ quiz: 1, user: 1, status: 1 });
AttemptSchema.index({ quiz: 1, status: 1, score: -1 });
AttemptSchema.index({ user: 1, submittedAt: -1 });
AttemptSchema.index({ org: 1, submittedAt: -1 });

export default mongoose.models.Attempt || mongoose.model("Attempt", AttemptSchema);
