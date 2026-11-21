import { ImageResponse } from "next/og";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Quiz from "@/models/Quiz";
import ShareCard, { OG_SIZE } from "@/components/seo/ShareCard";

export const alt = "Quiz on Quizen";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Per-quiz share card, so a shared quiz link previews with its own title. */
export default async function Image({ params }) {
  const { id } = await params;
  let title = "Take this quiz on Quizen";
  let footer = "Free to take, instant score";

  if (mongoose.isValidObjectId(id)) {
    try {
      await connectDB();
      const quiz = await Quiz.findById(id).select("title questions.points settings.timeLimitMinutes visibility status").lean();
      // Never leak titles of private quizzes into a public image
      if (quiz && (quiz.visibility ?? "public") === "public" && (quiz.status ?? "published") === "published") {
        title = quiz.title;
        const n = quiz.questions?.length || 0;
        const mins = quiz.settings?.timeLimitMinutes;
        footer = `${n} question${n === 1 ? "" : "s"}${mins ? `, ${mins} minutes` : ""}, instant score`;
      }
    } catch {
      // fall back to the generic card
    }
  }

  return new ImageResponse(<ShareCard eyebrow="Quiz" title={title} footer={footer} />, size);
}
