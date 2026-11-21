import connectDB from "@/lib/db";
import Quiz from "@/models/Quiz";
import { AUDIENCES } from "@/lib/audiences";
import { absoluteUrl } from "@/lib/seo";

// Rebuilt at most hourly so newly published public quizzes get discovered
export const revalidate = 3600;

/** Served at /sitemap.xml. Only indexable, public URLs belong here. */
export default async function sitemap() {
  const now = new Date();
  const staticPages = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...AUDIENCES.map((a) => ({ url: absoluteUrl(`/for/${a.slug}`), lastModified: now, changeFrequency: "monthly", priority: 0.9 })),
    { url: absoluteUrl("/explore"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/register"), lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  let quizPages = [];
  let categoryPages = [];
  try {
    await connectDB();
    const filter = { visibility: "public", status: "published" };
    const [quizzes, categories] = await Promise.all([
      Quiz.find(filter).select("_id updatedAt createdAt").sort({ updatedAt: -1 }).limit(45_000).lean(),
      Quiz.distinct("category", { ...filter, category: { $nin: [null, ""] } }),
    ]);
    quizPages = quizzes.map((q) => ({
      url: absoluteUrl(`/take/${q._id}`),
      lastModified: q.updatedAt || q.createdAt || now,
      changeFrequency: "monthly",
      priority: 0.6,
    }));
    categoryPages = categories.map((c) => ({
      url: absoluteUrl(`/explore?category=${encodeURIComponent(c)}`),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.5,
    }));
  } catch (e) {
    // Still serve the static pages if the database is unreachable (e.g. during CI builds)
    console.error("[sitemap] could not load quizzes:", e.message);
  }

  return [...staticPages, ...categoryPages, ...quizPages];
}
