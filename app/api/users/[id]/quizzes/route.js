import connectDB from "@/lib/db";
import Quiz from "@/models/Quiz";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  await connectDB();

  const { id } = await context.params;

  const quizzes = await Quiz.find({ createdBy: id });

  if (quizzes) {
    return NextResponse.json({ quizzes }, { status: 200 });
  } else {
    return NextResponse.json({ error: "Quizzes not found" }, { status: 404 });
  }
}
