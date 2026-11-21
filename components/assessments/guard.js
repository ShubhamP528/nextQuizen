import "server-only";
import { notFound, redirect } from "next/navigation";
import { ApiError } from "@/lib/errors";

/**
 * Runs a service call from a Server Component and turns access errors into
 * navigation: 404 -> not-found page, 401/403 -> `forbiddenTo`.
 */
export async function guard(fn, forbiddenTo = "/assessments") {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 404) notFound();
      if (e.status === 401 || e.status === 403) redirect(forbiddenTo);
    }
    throw e;
  }
}
