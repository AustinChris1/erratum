import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { checkUsPhone, listingPhones } from "./phone.ts";
import { SPECIALTIES, type SpecialtyKey } from "./taxonomy.ts";
import type { PayerKey } from "./sources.ts";
import type { Listing } from "./types.ts";

const DATA = join(process.cwd(), "data");

export type SnapshotPage = { page: number; url: string; status: number; retrievedAt: string; sha256: string; entries: number };
export type SnapshotTruncation = { status: number; offset: number; reason: string; note: string };

export type SnapshotManifest = { payer: string; base: string; taxonomy: string; query: string; startedAt: string; finishedAt: string; complete: boolean; pageCount: number; listingCount: number; states: Record<string, number>; truncation?: SnapshotTruncation | null; pages?: SnapshotPage[] };

function latestDir(payer: PayerKey, specialty: SpecialtyKey): string | null {
  const root = join(DATA, "snapshots", payer, SPECIALTIES[specialty].code);
  if (!existsSync(root)) return null;
  const days = readdirSync(root).filter((d) => existsSync(join(root, d, "manifest.json"))).sort();
  return days.length ? join(root, days[days.length - 1]) : null;
}

const cache = new Map<string, unknown>();
function readJson<T>(path: string): T {
  if (!cache.has(path)) cache.set(path, JSON.parse(readFileSync(path, "utf8")));
  return cache.get(path) as T;
}

export function manifest(payer: PayerKey, specialty: SpecialtyKey): SnapshotManifest | null {
  const dir = latestDir(payer, specialty);
  return dir ? readJson<SnapshotManifest>(join(dir, "manifest.json")) : null;
}

export function stateListings(payer: PayerKey, specialty: SpecialtyKey, state: string): Listing[] {
  const dir = latestDir(payer, specialty);
  if (!dir || !/^[A-Z]{2}$/.test(state)) return [];
  const gz = join(dir, `${state}.json.gz`);
  if (existsSync(gz)) {
    if (!cache.has(gz)) cache.set(gz, JSON.parse(gunzipSync(readFileSync(gz)).toString("utf8")));
    return cache.get(gz) as Listing[];
  }
  const f = join(dir, `${state}.json`);
  return existsSync(f) ? readJson<Listing[]>(f) : [];
}

export function phoneShareCounter(listings: Listing[]): (digits: string) => number {
  const byPhone = new Map<string, Set<string>>();
  for (const l of listings) {
    for (const p of listingPhones(l)) {
      const c = checkUsPhone(p);
      if (!c.dialable) continue;
      if (!byPhone.has(c.digits)) byPhone.set(c.digits, new Set());
      byPhone.get(c.digits)!.add(l.npi ?? l.roleId);
    }
  }
  return (d) => byPhone.get(d)?.size ?? 0;
}

export type SearchQuery = { state: string; zip?: string; city?: string; name?: string };

// Pure filter over one state's listings. Every row kept has at least one location in the state, and the ZIP and city filters only look at those in-state locations.
export function filterListings(listings: Listing[], q: SearchQuery): Listing[] {
  const state = (q.state ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(state)) return [];
  const zip = (q.zip ?? "").replace(/\D/g, "").slice(0, 5);
  const city = (q.city ?? "").trim().toUpperCase();
  const name = (q.name ?? "").trim().toUpperCase();
  return listings.filter((l) => {
    const locs = l.locations.filter((x) => (x.state ?? "").toUpperCase() === state);
    if (locs.length === 0) return false;
    if (zip && !locs.some((x) => (x.postalCode ?? "").replace(/\D/g, "").slice(0, 5).startsWith(zip))) return false;
    if (city && !locs.some((x) => (x.city ?? "").toUpperCase().includes(city))) return false;
    if (name) {
      const full = [l.practitionerName?.text, ...(l.practitionerName?.given ?? []), l.practitionerName?.family].join(" ").toUpperCase();
      if (!full.includes(name)) return false;
    }
    return true;
  });
}

export function searchListings(payer: PayerKey, specialty: SpecialtyKey, q: SearchQuery): Listing[] {
  return filterListings(stateListings(payer, specialty, q.state), q);
}

export function findInSnapshots(payer: PayerKey, roleId: string, hint?: { specialty?: string | null; state?: string | null }): { listing: Listing; specialty: SpecialtyKey; state: string } | null {
  const hs = hint?.specialty as SpecialtyKey | undefined;
  if (hint?.state) {
    for (const sp of hs && hs in SPECIALTIES ? [hs] : (Object.keys(SPECIALTIES) as SpecialtyKey[])) {
      const hit = stateListings(payer, sp, hint.state).find((l) => l.roleId === roleId);
      if (hit) return { listing: hit, specialty: sp, state: hint.state };
    }
  }
  for (const specialty of Object.keys(SPECIALTIES) as SpecialtyKey[]) {
    const m = manifest(payer, specialty);
    if (!m) continue;
    for (const state of Object.keys(m.states)) {
      const hit = stateListings(payer, specialty, state).find((l) => l.roleId === roleId);
      if (hit) return { listing: hit, specialty, state };
    }
  }
  return null;
}

type Leie = { source: string; url: string; retrievedAt: string; sha256: string; npiCount: number; npis: string[] };
let leieSet: Set<string> | null = null;
export function leie(): { meta: Omit<Leie, "npis">; has: (npi: string) => boolean } | null {
  const f = join(DATA, "oig", "leie-npis.json");
  if (!existsSync(f)) return null;
  const j = readJson<Leie>(f);
  leieSet ??= new Set(j.npis);
  const { npis: _drop, ...meta } = j;
  return { meta, has: (npi) => leieSet!.has(npi) };
}
