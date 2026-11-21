import { PageSkeleton } from "@/components/ui/Skeleton";

/**
 * Shown instantly when moving between signed-in pages: the sidebar stays put
 * and this placeholder fills the content area while the server renders the page.
 * It also lets Next.js prefetch these routes, so navigation starts before the click.
 */
export default function Loading() {
  return <PageSkeleton />;
}
