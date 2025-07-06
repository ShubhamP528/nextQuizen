import connectDB from "@/lib/db";
import Result from "@/models/Result";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  await connectDB();

  const { id } = await context.params;

  const results = await Result.find({ user: id }).populate("quiz");

  if (results) {
    return NextResponse.json({ results }, { status: 200 });
  } else {
    return NextResponse.json({ error: "Results not found" }, { status: 404 });
  }
}
