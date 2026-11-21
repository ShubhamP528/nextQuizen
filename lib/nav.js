import { can } from "./permissions";

/** Sidebar items for the current user's role, worded for their kind of organization. */
export function buildNav(ctx) {
  const t = ctx.terms;
  const items = [{ href: "/dashboard", label: "Dashboard", icon: "dashboard" }];

  if (!ctx.org) {
    items.push(
      { href: "/assessments", label: "My quizzes", icon: "tests" },
      { href: "/results", label: "My results", icon: "results" },
      { href: "/explore", label: "Explore", icon: "explore" }
    );
  } else {
    const staff = can(ctx.role, "assessment:create");
    items.push(
      { href: "/assessments", label: staff ? t.assessments : `My ${t.assessments.toLowerCase()}`, icon: "tests" },
      { href: "/results", label: "My results", icon: "results" }
    );
    if (can(ctx.role, "members:view")) {
      items.push(
        { section: "Organization" },
        { href: "/people", label: t.members === "Members" ? "People" : `${t.members} & staff`, icon: "people" },
        { href: "/groups", label: t.groups, icon: "groups" }
      );
    }
    if (can(ctx.role, "org:settings")) items.push({ href: "/settings", label: "Settings", icon: "settings" });
    items.push({ section: "Library" }, { href: "/explore", label: "Explore public quizzes", icon: "explore" });
  }
  return items;
}
