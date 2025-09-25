import connectDB from "@/lib/db";
import Quiz from "@/models/Quiz";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  await connectDB();

  const { id } = await context.params;

  const quiz = await Quiz.findById(id);

  if (quiz) {
    return NextResponse.json({ quiz }, { status: 200 });
  } else {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }
}

export async function PUT(req, { params }) {
  await connectDB();

  const { id } = params;
  const { title, description, questions, isPublic } = await req.json();

  const updateData = { title, description, questions };
  if (isPublic !== undefined) {
    updateData.isPublic = isPublic;
  }

  const quiz = await Quiz.findByIdAndUpdate(id, updateData, { new: true });

  if (quiz) {
    return NextResponse.json({ quiz }, { status: 200 });
  } else {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }
}

export async function DELETE(req, { params }) {
  await connectDB();

  const { id } = params;

  const quiz = await Quiz.findByIdAndDelete(id);

  if (quiz) {
    return NextResponse.json({ message: "Quiz deleted" }, { status: 200 });
  } else {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }
}
