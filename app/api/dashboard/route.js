import { handler } from "@/lib/api";
import { ctxCan, requireUser } from "@/lib/context";
import { getLearnerStats, getOrgOverview } from "@/lib/services/analytics";
import { listAssignedQuizzes } from "@/lib/services/quizzes";
import { listMyAttempts } from "@/lib/services/attempts";
import { listMyOrganizations } from "@/lib/services/orgs";

/**
 * Everything the mobile home screen needs in one request: who you are,
 * your organizations, and either staff overview numbers or your own progress.
 */
export const GET = handler(async () => {
  const ctx = await requireUser();
  const staff = !!ctx.org && ctxCan(ctx, "assessment:create");

  const [organizations, recent, learner, assigned, overview] = await Promise.all([
    listMyOrganizations(ctx.user.id),
    listMyAttempts(ctx, { limit: 5 }),
    getLearnerStats(ctx),
    ctx.org && !staff ? listAssignedQuizzes(ctx) : [],
    staff ? getOrgOverview(ctx) : null,
  ]);

  return {
    context: { ...ctx, staff, canManageMembers: ctxCan(ctx, "members:manage") },
    organizations,
    learner,
    assigned,
    recent,
    overview,
  };
});
