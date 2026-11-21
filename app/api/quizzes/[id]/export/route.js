import { handler } from "@/lib/api";
import { requireUser } from "@/lib/context";
import { exportQuizResultsCsv } from "@/lib/services/analytics";

export const GET = handler(async (req, { id }) => {
  const ctx = await requireUser();
  const { csv, filename } = await exportQuizResultsCsv(ctx, id);
  // BOM so Excel reads UTF-8 names correctly
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
});
