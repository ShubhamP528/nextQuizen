import { body, created, handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { quizSchema } from "@/lib/validation";
import {
  createQuiz,
  listAssignedQuizzes,
  listManagedQuizzes,
  listPublicQuizzes,
} from "@/lib/services/quizzes";

export const GET = handler(async (req) => {
  const sp = req.nextUrl.searchParams;
  const scope = sp.get("scope") || "public";
  if (scope === "public") {
    return listPublicQuizzes({
      search: sp.get("q") || "",
      category: sp.get("category") || "",
      page: Math.max(1, Number.parseInt(sp.get("page") || "1", 10) || 1),
    });
  }
  const ctx = await requireUser();
  if (scope === "assigned") return { items: await listAssignedQuizzes(ctx) };
  return { items: await listManagedQuizzes(ctx, { scope: scope === "org" ? "org" : "mine" }) };
});

export const POST = handler(async (req) => {
  const ctx = await requireUser();
  const quiz = await createQuiz(ctx, await body(req, quizSchema));
  return created({ quiz: { id: String(quiz._id) } });
});
