import mongoose from "mongoose";

const QuestionSchema = new mongoose.Schema({
  question: { type: String, required: true, maxlength: 2000 },
  options: [{ type: String, required: true, maxlength: 500 }],
  answer: { type: String, required: true },
  points: { type: Number, default: 1, min: 0.5, max: 100 },
  // Shown to the test-taker after submitting (if answers are revealed)
  explanation: { type: String, maxlength: 2000 },
});

/**
 * visibility:
 *   public   – listed in the public library, anyone signed in can take it
 *   link     – anyone with the link, not listed
 *   org      – every member of the organization
 *   assigned – only the assigned groups/people in the organization
 *   private  – only the author (and org admins)
 */
const QuizSchema = new mongoose.Schema(
  {
    org: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000 },
    category: { type: String, trim: true, maxlength: 60 },
    questions: [QuestionSchema],

    status: { type: String, enum: ["draft", "published", "archived"], default: "published" },
    visibility: {
      type: String,
      enum: ["public", "link", "org", "assigned", "private"],
      default: "public",
    },
    assignedGroups: [{ type: mongoose.Schema.Types.ObjectId, ref: "Group" }],
    assignedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    settings: {
      timeLimitMinutes: { type: Number, default: 0, min: 0, max: 600 }, // 0 = untimed
      passingScore: { type: Number, default: 60, min: 0, max: 100 },
      maxAttempts: { type: Number, default: 0, min: 0, max: 100 }, // 0 = unlimited
      shuffleQuestions: { type: Boolean, default: false },
      shuffleOptions: { type: Boolean, default: false },
      // when people can see correct answers after submitting
      revealAnswers: { type: String, enum: ["immediately", "after_due", "never"], default: "immediately" },
      showLeaderboard: { type: Boolean, default: true },
      // Per-question countdown in seconds (0 = off). When on, questions are answered
      // strictly in order and the server rejects answers after each question's time.
      questionTimeSeconds: { type: Number, default: 0, min: 0, max: 600 },
      // What happens when someone leaves the test (switches tab/app/window):
      //   off         – not tracked
      //   flag        – counted and shown as a flag on results and the leaderboard
      //   penalize    – tabSwitchPenalty percentage points deducted per switch (affects rank)
      //   auto_submit – attempt is submitted once tabSwitchLimit switches are reached
      tabSwitchPolicy: { type: String, enum: ["off", "flag", "penalize", "auto_submit"], default: "off" },
      tabSwitchPenalty: { type: Number, default: 10, min: 1, max: 100 },
      tabSwitchLimit: { type: Number, default: 3, min: 1, max: 20 },
    },
    availableFrom: Date,
    dueAt: Date,

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true }
);

QuizSchema.index({ visibility: 1, status: 1, createdAt: -1 });
QuizSchema.index({ title: "text", description: "text", category: "text" });

export default mongoose.models.Quiz || mongoose.model("Quiz", QuizSchema);
