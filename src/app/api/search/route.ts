import type { NextRequest } from "next/server";
import { checkUsPhone, listingPhones } from "@/core/phone.ts";
import { asPayer } from "@/core/sources.ts";
import { manifest, searchListings } from "@/core/store.ts";
import { SPECIALTIES, type SpecialtyKey } from "@/core/taxonomy.ts";

const DAY = 86_400_000;

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const payer = asPayer(p.get("payer")) ?? "cigna";
  const specialty = (p.get("specialty") ?? "psychiatry") as SpecialtyKey;
  if (!(specialty in SPECIALTIES)) return Response.json({ error: "unknown specialty" }, { status: 400 });
  const state = (p.get("state") ?? "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(state)) return Response.json({ error: "state must be a two-letter code" }, { status: 400 });
  const offset = Math.max(0, Number(p.get("offset") ?? 0) || 0);
  const all = searchListings(payer, specialty, { state, zip: p.get("zip") ?? "", city: p.get("city") ?? "", name: p.get("name") ?? "" });
  const m = manifest(payer, specialty);
  const now = Date.now();
  const rows = all.slice(offset, offset + 40).map((l) => {
    const loc = l.locations.find((x) => x.state === state) ?? l.locations[0];
    const all = listingPhones(l);
    const phones = all.map(checkUsPhone);
    return {
      roleId: l.roleId,
      name: l.practitionerName?.text ?? [...(l.practitionerName?.given ?? []), l.practitionerName?.family].filter(Boolean).join(" "),
      npi: l.npi,
      address: loc ? `${loc.line.join(" ")}, ${loc.city ?? ""}, ${loc.state ?? ""} ${(loc.postalCode ?? "").slice(0, 5)}` : null,
      phone: phones.find((x) => x.dialable)?.display ?? all[0] ?? null,
      undialable: phones.length === 0 || phones.every((x) => !x.dialable),
      recordAgeDays: l.lastUpdated ? Math.floor((now - new Date(l.lastUpdated).getTime()) / DAY) : null,
      acceptingPatients: l.acceptingPatients,
    };
  });
  return Response.json({ total: all.length, offset, rows, snapshot: m ? { query: m.query, finishedAt: m.finishedAt, complete: m.complete, listingCount: m.listingCount, truncation: m.truncation ?? null } : null });
}
