import dbConnect from "@/lib/db";
import Quiz from "@/models/Quiz";

const URL = "https://your-domain.com"; // Replace with your actual domain

export async function GET() {
  await dbConnect();
  const quizzes = await Quiz.find({ isPublic: true }).select("_id updatedAt");

  const pages = [
    "",
    "/login",
    "/register",
    "/quizzes",
    "/profile",
    "/quiz/create",
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${pages
    .map(
      (page) => `
    <url>
      <loc>${URL}${page}</loc>
      <lastmod>${new Date().toISOString()}</lastmod>
    </url>
  `
    )
    .join("")}
  ${quizzes
    .map(
      (quiz) => `
    <url>
      <loc>${URL}/quiz/${quiz._id}</loc>
      <lastmod>${(quiz.updatedAt || new Date()).toISOString()}</lastmod>
    </url>
  `
    )
    .join("")}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      "Content-Type": "application/xml",
    },
  });
}
