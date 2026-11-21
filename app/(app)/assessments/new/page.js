import { redirect } from "next/navigation";
import { ctxCan, pageUser } from "@/lib/context";
import QuizBuilder from "@/components/builder/QuizBuilder";

export const metadata = { title: "New quiz" };

export default async function NewAssessmentPage() {
  const ctx = await pageUser();
  // Inside an organization only staff can author; learners use their personal space
  if (ctx.org && !ctxCan(ctx, "assessment:create")) redirect("/assessments");

  return (
    <QuizBuilder
      org={ctx.org ? { id: ctx.org.id, name: ctx.org.name } : null}
      terms={ctx.terms}
      canAssign={!!ctx.org}
    />
  );
}
