import { Badge } from "@/components/ui";

/** Short description of who can take a quiz. Server- and client-safe. */
export function audienceLabel(visibility, terms, orgName) {
  switch (visibility) {
    case "public":
      return "Public library";
    case "link":
      return "Anyone with the link";
    case "org":
      return orgName ? `Everyone in ${orgName}` : "Whole organization";
    case "assigned":
      return `Assigned ${terms?.groups?.toLowerCase() || "groups"} or people`;
    case "private":
      return "Only me";
    default:
      return visibility;
  }
}

export function StatusBadge({ status }) {
  if (status === "draft") return <Badge>Draft</Badge>;
  if (status === "archived") return <Badge tone="warn">Archived</Badge>;
  return <Badge tone="pass">Live</Badge>;
}
