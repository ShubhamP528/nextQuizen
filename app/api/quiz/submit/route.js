import connectDB from "@/lib/db";
import Result from "@/models/Result";
import { NextResponse } from "next/server";

export async function POST(req) {
  await connectDB();

  const { quiz, user, score } = await req.json();

  if (!quiz || !user || score === undefined) {
    return NextResponse.json(
      { error: "Please provide all fields" },
      { status: 400 }
    );
  }

  const existingResult = await Result.findOne({ quiz, user });

  if (existingResult) {
    existingResult.score = score;
    await existingResult.save();
    return NextResponse.json({ result: existingResult }, { status: 200 });
  } else {
    const newResult = await Result.create({
      quiz,
      user,
      score,
    });

    if (newResult) {
      return NextResponse.json({ result: newResult }, { status: 201 });
    } else {
      return NextResponse.json(
        { error: "Invalid result data" },
        { status: 400 }
      );
    }
  }
}
