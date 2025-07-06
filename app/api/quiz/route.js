import connectDB from "@/lib/db";
import Quiz from "@/models/Quiz";
import { NextResponse } from "next/server";

export async function GET() {
  await connectDB();

  const quizzes = await Quiz.find({});

  return NextResponse.json({ quizzes }, { status: 200 });
}

export async function POST(req) {
  await connectDB();

  const { title, description, questions, createdBy } = await req.json();

  if (!title || !questions || !createdBy) {
    return NextResponse.json(
      { error: "Please fill all fields" },
      { status: 400 }
    );
  }

  const quiz = await Quiz.create({
    title,
    description,
    questions,
    createdBy,
  });

  if (quiz) {
    return NextResponse.json({ quiz }, { status: 201 });
  } else {
    return NextResponse.json({ error: "Invalid quiz data" }, { status: 400 });
  }
}
