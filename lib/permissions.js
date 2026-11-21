/**
 * Role-based access control. Roles are ordered: a higher rank inherits
 * every permission of the ranks below it.
 */
export const ROLES = ["member", "instructor", "admin", "owner"];

const RANK = Object.fromEntries(ROLES.map((r, i) => [r, i]));

export const atLeast = (role, minimum) => (RANK[role] ?? -1) >= RANK[minimum];

const PERMISSIONS = {
  "assessment:take": "member",
  "assessment:create": "instructor",
  "assessment:manage-any": "admin",
  "results:view-own-assessments": "instructor",
  "results:view-all": "admin",
  "members:view": "instructor",
  "members:manage": "admin",
  "groups:manage": "admin",
  "org:settings": "admin",
  "org:delete": "owner",
  "roles:assign-admin": "owner",
};

export function can(role, permission) {
  const minimum = PERMISSIONS[permission];
  if (!minimum) throw new Error(`Unknown permission: ${permission}`);
  return atLeast(role, minimum);
}

/** Roles a user with `actorRole` may grant to someone else. */
export function assignableRoles(actorRole) {
  if (actorRole === "owner") return ["member", "instructor", "admin"];
  if (actorRole === "admin") return ["member", "instructor"];
  return [];
}
