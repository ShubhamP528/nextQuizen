import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import connectDB from "./db";
import { ApiError, badRequest } from "./errors";

/**
 * Wraps a route handler with consistent error handling:
 *  - ApiError  -> its status and message
 *  - ZodError  -> 400 with the first message + per-field errors
 *  - anything else -> logged, generic 500 (no internals leaked)
 */
export function handler(fn) {
  return async (req, context) => {
    try {
      await connectDB();
      const params = context?.params ? await context.params : {};
      const result = await fn(req, params);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json(
          { error: error.message, ...(error.details ? { fields: error.details } : {}) },
          { status: error.status }
        );
      }
      if (error instanceof ZodError) {
        const fields = {};
        for (const issue of error.issues) {
          const key = issue.path.join(".");
          if (!fields[key]) fields[key] = issue.message;
        }
        return NextResponse.json(
          { error: error.issues[0]?.message || "Invalid request", fields },
          { status: 400 }
        );
      }
      console.error(`[api] ${req.method} ${req.nextUrl?.pathname}`, error);
      return NextResponse.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
}

export async function body(req, schema) {
  let json;
  try {
    json = await req.json();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
  return schema.parse(json);
}

export const created = (data) => NextResponse.json(data, { status: 201 });
