import { body, handler } from "@/lib/api";
import { getContext, requireUser } from "@/lib/context";
import { quizSchema } from "@/lib/validation";
import { forbidden } from "@/lib/errors";
import {
  deleteQuiz,
  editorQuizShape,
  getQuizOrThrow,
  publicQuizShape,
  resolveAccess,
  updateQuiz,
} from "@/lib/services/quizzes";

export const GET = handler(async (req, { id }) => {
  const ctx = await getContext();
  const quiz = await getQuizOrThrow(id);
  const access = await resolveAccess(quiz, ctx);
  if (!access.canSee) throw forbidden("You don't have access to this quiz");
  // Answers are only ever sent to people who can manage the quiz
  return {
    quiz: access.canManage ? editorQuizShape(quiz) : publicQuizShape(quiz),
    canManage: access.canManage,
  };
});

export const PUT = handler(async (req, { id }) => {
  const ctx = await requireUser();
  await updateQuiz(ctx, id, await body(req, quizSchema));
  return { ok: true };
});

export const DELETE = handler(async (req, { id }) => {
  const ctx = await requireUser();
  await deleteQuiz(ctx, id);
  return { ok: true };
});
