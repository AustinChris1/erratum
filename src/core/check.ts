import { buildPacket, type EvidencePacket } from "./packet.ts";
import { assess, overall } from "./signals.ts";
import { fetchListingLive, lookupNppes, PAYERS, roleUrl, type PayerKey } from "./sources.ts";
import { findInSnapshots, leie, manifest, phoneShareCounter, stateListings } from "./store.ts";
import type { Listing, NppesLookup, Overall, Provenance, Signal } from "./types.ts";

export type CheckResult = {
  payer: string;
  listing: Listing;
  live: boolean;
  liveError: string | null;
  signals: Signal[];
  overall: Overall;
  registry: NppesLookup | null;
  directoryProvenance: Provenance | null;
  state: string | null;
  snapshot: { query: string; finishedAt: string } | null;
  exclusionsChecked: boolean;
};

// Re-fetches the listing live; falls back to the dated snapshot row and says so.
export async function checkListing(payer: PayerKey, roleId: string, now = new Date(), hint?: { specialty?: string | null; state?: string | null }): Promise<CheckResult | null> {
  const live = await fetchListingLive(payer, roleId);
  const liveState = live.listing?.locations.find((l) => l.state)?.state ?? null;
  const snap = findInSnapshots(payer, roleId, { specialty: hint?.specialty, state: hint?.state ?? liveState });
  const listing = live.listing ?? snap?.listing ?? null;
  if (!listing) return null;
  const registry = listing.npi ? await lookupNppes(listing.npi) : null;
  const state = snap?.state ?? listing.locations.find((l) => l.state)?.state ?? null;
  const share = phoneShareCounter(state && snap ? stateListings(payer, snap.specialty, state) : []);
  const ex = leie();
  const signals = assess({
    listing,
    nppes: registry && registry.status !== "error" ? registry : null,
    excluded: ex && listing.npi ? ex.has(listing.npi) : null,
    phoneShareCount: share,
    directoryUrl: roleUrl(payer, roleId),
    now,
  });
  const m = snap ? manifest(payer, snap.specialty) : null;
  return {
    payer: PAYERS[payer].name,
    listing,
    live: Boolean(live.listing),
    liveError: "error" in live ? live.error : live.listing ? null : "Listing no longer returned by the live directory",
    signals,
    overall: overall(signals),
    registry,
    directoryProvenance: "provenance" in live ? live.provenance : null,
    state,
    snapshot: m ? { query: m.query, finishedAt: m.finishedAt } : null,
    exclusionsChecked: Boolean(ex && listing.npi),
  };
}

export function packetFrom(r: CheckResult, now = new Date()): EvidencePacket {
  const ex = leie();
  return buildPacket({
    generatedAt: now.toISOString(),
    payer: r.payer,
    listing: r.listing,
    overall: r.overall,
    signals: r.signals,
    registry: r.registry,
    provenance: {
      directory: r.directoryProvenance,
      registry: r.registry && r.registry.status !== "error" ? r.registry.provenance : null,
      exclusions: ex ? { source: ex.meta.source, url: ex.meta.url, retrievedAt: ex.meta.retrievedAt, sha256: ex.meta.sha256 } : null,
      snapshot: r.snapshot,
    },
  });
}
