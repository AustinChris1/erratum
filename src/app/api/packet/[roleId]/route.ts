import type { NextRequest } from "next/server";
import { checkListing, packetFrom } from "@/core/check.ts";
import { asPayer, sha256 } from "@/core/sources.ts";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/packet/[roleId]">) {
  const { roleId } = await ctx.params;
  const r = await checkListing(asPayer(req.nextUrl.searchParams.get("payer")) ?? "cigna", decodeURIComponent(roleId), new Date(), { specialty: req.nextUrl.searchParams.get("sp"), state: req.nextUrl.searchParams.get("st") });
  if (!r) return Response.json({ error: "Listing not found." }, { status: 404 });
  const packet = packetFrom(r);
  const body = JSON.stringify(packet, null, 2);
  const headers: Record<string, string> = { "Content-Type": "application/json", "X-Packet-SHA256": sha256(body) };
  if (req.nextUrl.searchParams.get("download")) headers["Content-Disposition"] = `attachment; filename="evidence-packet-${roleId}.json"`;
  return new Response(body, { headers });
}
