import { pageUser } from "@/lib/context";
import { editorQuizShape, loadManageableQuiz, withLegacyDefaults } from "@/lib/services/quizzes";
import { getOrganization } from "@/lib/services/orgs";
import { termsFor } from "@/lib/terminology";
import Attempt from "@/models/Attempt";
import QuizBuilder from "@/components/builder/QuizBuilder";
import { guard } from "@/components/assessments/guard";

export const metadata = { title: "Edit quiz" };

export default async function EditAssessmentPage({ params }) {
  const { id } = await params;
  const ctx = await pageUser();
  const doc = await guard(() => loadManageableQuiz(ctx, id), `/take/${id}`);
  const quiz = editorQuizShape(withLegacyDefaults(doc.toObject()));

  // Wording and assignment lists follow the quiz's own organization
  let org = null;
  let terms = ctx.terms;
  if (quiz.org) {
    const o = ctx.org?.id === quiz.org ? ctx.org : await getOrganization(quiz.org);
    if (o) {
      org = { id: quiz.org, name: o.name };
      terms = termsFor(o.type);
    }
  }

  const locked = !!(await Attempt.exists({ quiz: doc._id, status: "submitted" }));

  return (
    <QuizBuilder
      key={quiz.id}
      quiz={quiz}
      org={org}
      terms={terms}
      // Group/member pickers read the active organization
      canAssign={!!org && ctx.org?.id === quiz.org}
      locked={locked}
    />
  );
}
