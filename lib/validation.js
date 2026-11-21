import { z } from "zod";

// Friendly message for missing fields (Zod 4 otherwise says "expected string, received undefined")
z.config({
  customError: (issue) => (issue.code === "invalid_type" && issue.input === undefined ? "This field is required" : undefined),
});

const trimmed = (max) => z.string().trim().max(max);

export const emailSchema = z
  .string({ error: "Enter your email address" })
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

export const passwordSchema = z
  .string({ error: "Enter a password" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be 128 characters or fewer");

export const registerSchema = z.object({
  name: trimmed(80).min(1, "Enter your name"),
  email: emailSchema,
  password: passwordSchema,
  inviteToken: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  joinCode: z.string().trim().toUpperCase().optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(128),
});

export const profileSchema = z.object({ name: trimmed(80).min(1, "Enter your name") });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: passwordSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "This reset link is invalid. Request a new one."),
  password: passwordSchema,
});

export const orgCreateSchema = z.object({
  name: trimmed(120).min(2, "Enter your organization's name"),
  type: z.enum(["school", "college", "company", "other"]),
});

export const orgUpdateSchema = z.object({
  name: trimmed(120).min(2).optional(),
  type: z.enum(["school", "college", "company", "other"]).optional(),
  joinEnabled: z.boolean().optional(),
  allowedDomains: z
    .array(z.string().trim().toLowerCase().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "Enter domains like example.edu"))
    .max(20)
    .optional(),
});

export const joinSchema = z.object({
  code: z.string().trim().toUpperCase().min(4, "Enter the join code").max(16),
});

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");

export const inviteSchema = z.object({
  emails: z
    .array(emailSchema)
    .min(1, "Add at least one email")
    .max(200, "Invite up to 200 people at a time"),
  role: z.enum(["admin", "instructor", "member"]).default("member"),
  groups: z.array(objectId).max(50).default([]),
});

export const memberUpdateSchema = z.object({
  role: z.enum(["admin", "instructor", "member"]).optional(),
  externalId: trimmed(60).optional(),
});

export const groupSchema = z.object({
  name: trimmed(80).min(1, "Enter a name"),
  description: trimmed(300).optional().default(""),
  members: z.array(objectId).max(5000).optional(),
});

// Updates have no defaults: Zod 4 applies defaults to omitted fields, which would wipe them
export const groupUpdateSchema = z.object({
  name: trimmed(80).min(1, "Enter a name").optional(),
  description: trimmed(300).optional(),
  members: z.array(objectId).max(5000).optional(),
});

export const questionSchema = z
  .object({
    question: trimmed(2000).min(1, "Every question needs text"),
    options: z.array(trimmed(500).min(1, "Options can't be empty")).min(2, "Each question needs at least 2 options").max(8),
    answer: trimmed(500).min(1, "Pick the correct answer"),
    points: z.coerce.number().min(0.5).max(100).default(1),
    explanation: trimmed(2000).optional().default(""),
  })
  .refine((q) => q.options.includes(q.answer), {
    message: "The correct answer must be one of the options",
    path: ["answer"],
  })
  .refine((q) => new Set(q.options).size === q.options.length, {
    message: "Options must be different from each other",
    path: ["options"],
  });

const optionalDate = z
  .union([z.string().datetime({ offset: true }), z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? new Date(v) : null));

export const quizSchema = z
  .object({
    title: trimmed(150).min(1, "Give your quiz a title"),
    description: trimmed(1000).optional().default(""),
    category: trimmed(60).optional().default(""),
    questions: z.array(questionSchema).min(1, "Add at least one question").max(200),
    status: z.enum(["draft", "published", "archived"]).default("published"),
    visibility: z.enum(["public", "link", "org", "assigned", "private"]).default("public"),
    assignedGroups: z.array(objectId).max(200).default([]),
    assignedUsers: z.array(objectId).max(5000).default([]),
    settings: z
      .object({
        timeLimitMinutes: z.coerce.number().int().min(0).max(600).default(0),
        passingScore: z.coerce.number().min(0).max(100).default(60),
        maxAttempts: z.coerce.number().int().min(0).max(100).default(0),
        shuffleQuestions: z.boolean().default(false),
        shuffleOptions: z.boolean().default(false),
        revealAnswers: z.enum(["immediately", "after_due", "never"]).default("immediately"),
        showLeaderboard: z.boolean().default(true),
        questionTimeSeconds: z.coerce
          .number()
          .int()
          .refine((n) => n === 0 || (n >= 5 && n <= 600), "Use 0 (off) or 5 to 600 seconds")
          .default(0),
        tabSwitchPolicy: z.enum(["off", "flag", "penalize", "auto_submit"]).default("off"),
        tabSwitchPenalty: z.coerce.number().min(1, "Deduct at least 1%").max(100).default(10),
        tabSwitchLimit: z.coerce.number().int().min(1, "Allow at least 1 switch").max(20).default(3),
      })
      // prefault (not default) so the nested defaults above are filled in (Zod 4)
      .prefault({}),
    availableFrom: optionalDate,
    dueAt: optionalDate,
  })
  .refine((q) => !(q.availableFrom && q.dueAt) || q.dueAt > q.availableFrom, {
    message: "The due date must be after the start date",
    path: ["dueAt"],
  })
  .refine((q) => q.visibility !== "assigned" || q.assignedGroups.length + q.assignedUsers.length > 0, {
    message: "Choose at least one group or person to assign this to",
    path: ["assignedGroups"],
  });

export const generateSchema = z.object({
  topic: trimmed(200).min(1, "Enter a topic"),
  numQuestions: z.coerce.number().int().min(1).max(30).default(5),
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).default("medium"),
  audience: trimmed(120).optional().default(""),
});

export const advanceSchema = z.object({
  position: z.number().int().min(0),
  answer: z.string().max(500).nullable().optional(),
});

export const saveAnswersSchema = z.object({
  answers: z.record(z.string().regex(/^\d+$/), z.string().max(500)),
});
