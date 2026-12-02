import type { NextRequest } from "next/server";
import { checkListing } from "@/core/check.ts";
import { asPayer } from "@/core/sources.ts";
import { OVERALL_COPY } from "@/core/signals.ts";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/listing/[roleId]">) {
  const { roleId } = await ctx.params;
  const r = await checkListing(asPayer(req.nextUrl.searchParams.get("payer")) ?? "cigna", decodeURIComponent(roleId), new Date(), { specialty: req.nextUrl.searchParams.get("sp"), state: req.nextUrl.searchParams.get("st") });
  if (!r) return Response.json({ error: "Listing not found in the live directory or the snapshot." }, { status: 404 });
  return Response.json({ ...r, overallCopy: OVERALL_COPY[r.overall] });
}
