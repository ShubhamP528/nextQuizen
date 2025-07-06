import connectDB from "@/lib/db";
import Result from "@/models/Result";
import User from "@/models/User";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  await connectDB();

  const { id } = await context.params;

  const results = await Result.find({ quiz: id })
    .populate("user", "name")
    .sort({ score: -1 })
    .limit(10);

  if (results) {
    return NextResponse.json({ results }, { status: 200 });
  } else {
    return NextResponse.json({ error: "Results not found" }, { status: 404 });
  }
}
