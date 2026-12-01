import { manifest } from "@/core/store.ts";
import { leie } from "@/core/store.ts";

export async function GET() {
  const psychiatry = manifest("cigna", "psychiatry");
  const psychology = manifest("cigna", "psychology");
  const strip = (m: typeof psychiatry) => (m ? { query: m.query, startedAt: m.startedAt, finishedAt: m.finishedAt, complete: m.complete, pageCount: m.pageCount, listingCount: m.listingCount, states: m.states } : null);
  return Response.json({ psychiatry: strip(psychiatry), psychology: strip(psychology), exclusions: leie()?.meta ?? null });
}
