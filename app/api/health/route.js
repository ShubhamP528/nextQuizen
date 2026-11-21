import mongoose from "mongoose";
import connectDB from "@/lib/db";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for load balancers and uptime monitors. */
export async function GET() {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    return Response.json({ status: "ok", db: "up", time: new Date().toISOString() });
  } catch {
    return Response.json({ status: "degraded", db: "down" }, { status: 503 });
  }
}
