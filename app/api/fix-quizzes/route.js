import connectDB from "@/lib/db";
import Quiz from "@/models/Quiz";
import { NextResponse } from "next/server";

export async function POST() {
  await connectDB();

  try {
    // Update all quizzes where isPublic is undefined or null to true (default)
    const result = await Quiz.updateMany(
      {
        $or: [
          { isPublic: { $exists: false } },
          { isPublic: null },
          { isPublic: undefined },
        ],
      },
      {
        $set: { isPublic: true },
      }
    );

    console.log("Fixed quizzes:", result);

    return NextResponse.json(
      {
        message: "Successfully updated quizzes",
        modifiedCount: result.modifiedCount,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fixing quizzes:", error);
    return NextResponse.json(
      {
        error: "Failed to update quizzes",
      },
      { status: 500 }
    );
  }
}
