import { describe, expect, it } from "vitest";
import { groupUpdateSchema, inviteSchema, loginSchema, quizSchema, registerSchema } from "@/lib/validation";

const q = (over = {}) => ({ question: "2 + 2?", options: ["3", "4"], answer: "4", ...over });

describe("quizSchema", () => {
  it("accepts a minimal quiz and fills defaults", () => {
    const r = quizSchema.parse({ title: "Maths", questions: [q()] });
    expect(r.settings.passingScore).toBe(60);
    expect(r.visibility).toBe("public");
    expect(r.questions[0].points).toBe(1);
  });

  it("rejects an answer that isn't one of the options", () => {
    const r = quizSchema.safeParse({ title: "Maths", questions: [q({ answer: "5" })] });
    expect(r.success).toBe(false);
    expect(r.error.issues[0].path).toEqual(["questions", 0, "answer"]);
  });

  it("rejects duplicate options", () => {
    expect(quizSchema.safeParse({ title: "x", questions: [q({ options: ["4", "4"] })] }).success).toBe(false);
  });

  it("requires an audience for assigned quizzes", () => {
    const r = quizSchema.safeParse({ title: "x", questions: [q()], visibility: "assigned" });
    expect(r.success).toBe(false);
  });

  it("requires the due date to be after the opening date", () => {
    const r = quizSchema.safeParse({
      title: "x",
      questions: [q()],
      availableFrom: "2026-05-02T10:00:00.000Z",
      dueAt: "2026-05-01T10:00:00.000Z",
    });
    expect(r.success).toBe(false);
  });

  it("converts empty dates to null", () => {
    expect(quizSchema.parse({ title: "x", questions: [q()], dueAt: "" }).dueAt).toBeNull();
  });
});

describe("registerSchema", () => {
  it("normalises email case", () => {
    expect(registerSchema.parse({ name: "A", email: " Ana@School.EDU ", password: "longenough" }).email).toBe("ana@school.edu");
  });

  it("enforces an 8 character password", () => {
    expect(registerSchema.safeParse({ name: "A", email: "a@b.co", password: "short" }).success).toBe(false);
  });
});

describe("inviteSchema", () => {
  it("rejects invalid emails", () => {
    expect(inviteSchema.safeParse({ emails: ["not-an-email"] }).success).toBe(false);
  });
});

describe("Zod 4 behaviours this app relies on", () => {
  it("fills nested settings defaults", () => {
    const parsed = quizSchema.parse({ title: "t", questions: [q()] });
    expect(parsed.settings).toMatchObject({ timeLimitMinutes: 0, passingScore: 60, tabSwitchPolicy: "off", showLeaderboard: true });
  });

  it("doesn't invent fields on partial group updates", () => {
    expect(groupUpdateSchema.parse({ name: "x" })).toEqual({ name: "x" });
  });

  it("gives friendly messages for missing fields", () => {
    const r = loginSchema.safeParse({});
    expect(r.error.issues.map((i) => i.message)).toEqual(["Enter your email address", "This field is required"]);
  });
});
