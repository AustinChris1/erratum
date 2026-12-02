import type { NextRequest } from "next/server";
import { PAYERS, PAYER_KEYS, asPayer } from "@/core/sources.ts";
import { leie, manifest } from "@/core/store.ts";

export async function GET(req: NextRequest) {
  const payer = asPayer(req.nextUrl.searchParams.get("payer")) ?? "cigna";
  const strip = (m: ReturnType<typeof manifest>) => (m ? { query: m.query, startedAt: m.startedAt, finishedAt: m.finishedAt, complete: m.complete, pageCount: m.pageCount, listingCount: m.listingCount, states: m.states, truncation: m.truncation ?? null } : null);
  const psychiatry = manifest(payer, "psychiatry");
  const psychology = manifest(payer, "psychology");
  return Response.json({ payer, payerName: PAYERS[payer].name, available: PAYER_KEYS.filter((k) => manifest(k, "psychiatry") || manifest(k, "psychology")), psychiatry: strip(psychiatry), psychology: strip(psychology), exclusions: leie()?.meta ?? null });
}
