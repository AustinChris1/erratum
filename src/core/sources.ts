import { createHash } from "node:crypto";
import type { Listing, ListingLocation, NppesLookup, NppesRecord, Provenance } from "./types.ts";

export const PAYERS = {
  // crawlPage: page size for the snapshot crawl; offsetLimit: where this directory's paging session ends with HTTP 500 (null: no known limit).
  cigna: { name: "Cigna", base: "https://p-hi2.digitaledge.cigna.com/ProviderDirectory/v1", crawlCount: 100, offsetLimit: null },
  uhc: { name: "UnitedHealthcare", base: "https://flex.optum.com/fhirpublic/R4", crawlCount: 50, offsetLimit: 150 },
} as const;
export type PayerKey = keyof typeof PAYERS;

export const PAYER_KEYS = Object.keys(PAYERS) as PayerKey[];

export function asPayer(s: string | null | undefined): PayerKey | null {
  return s && (s in PAYERS) ? (s as PayerKey) : null;
}

// The first page of the crawl query; later pages come from the bundle's next link.
export function crawlQuery(payer: PayerKey, taxonomy: string): string {
  const c = PAYERS[payer].crawlCount;
  return `${PAYERS[payer].base}/PractitionerRole?specialty=${taxonomy}&_count=${c}&_include=PractitionerRole:practitioner&_include=PractitionerRole:location`;
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const UA = "erratum/0.1 (open-source directory checker)";

async function getText(url: string, accept: string, timeoutMs = 25_000) {
  const res = await fetch(url, { headers: { Accept: accept, "User-Agent": UA }, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  const body = await res.text();
  return { ok: res.ok, status: res.status, body, retrievedAt: new Date().toISOString() };
}

const digits10 = (s: string | null | undefined) => {
  const d = (s ?? "").replace(/\D/g, "");
  return d.length === 11 && d[0] === "1" ? d.slice(1) : d;
};

// NPPES API returns active NPIs only; result_count 0 for deactivated or unknown numbers.
export async function lookupNppes(npi: string): Promise<NppesLookup> {
  const url = `https://npiregistry.cms.hhs.gov/api/?version=2.1&number=${encodeURIComponent(npi)}`;
  try {
    const r = await getText(url, "application/json");
    if (!r.ok) return { status: "error", message: `NPPES HTTP ${r.status}` };
    const provenance: Provenance = { source: "NPPES NPI Registry API v2.1", url, retrievedAt: r.retrievedAt, sha256: sha256(r.body) };
    const j = JSON.parse(r.body);
    const x = j.results?.[0];
    if (!x) return { status: "not_found", provenance };
    const b = x.basic ?? {};
    const name = b.organization_name ?? [b.first_name, b.middle_name, b.last_name].filter(Boolean).join(" ");
    const addresses = [...(x.addresses ?? []), ...(x.practiceLocations ?? [])].map((a: Record<string, string>) => ({
      purpose: a.address_purpose ?? "LOCATION",
      line: [a.address_1, a.address_2].filter(Boolean).join(", "),
      city: a.city,
      state: a.state,
      postalCode: a.postal_code,
      phone: a.telephone_number ?? null,
    }));
    const record: NppesRecord = {
      number: String(x.number),
      name,
      credential: b.credential ?? null,
      status: b.status ?? null,
      lastUpdated: b.last_updated ?? null,
      taxonomies: (x.taxonomies ?? []).map((t: Record<string, unknown>) => ({ code: String(t.code), desc: String(t.desc ?? t.code), primary: Boolean(t.primary), state: (t.state as string) ?? null, license: (t.license as string) ?? null })),
      phones: [...new Set(addresses.map((a: { phone: string | null }) => digits10(a.phone)).filter((d: string) => d.length === 10))] as string[],
      addresses,
    };
    return { status: "found", record, provenance };
  } catch (e) {
    return { status: "error", message: e instanceof Error ? e.message : String(e) };
  }
}

type Res = Record<string, any>;
const phonesOf = (telecom: Res[] = []) => telecom.filter((t) => t.system === "phone").map((t) => String(t.value));

export function normalizeRole(role: Res, practitioners: Map<string, Res>, locations: Map<string, Res>, orgs?: Map<string, Res>): Listing {
  const np = (role.extension ?? []).find((x: Res) => String(x.url ?? "").endsWith("newpatients"));
  const accepting = np?.extension?.find((x: Res) => x.url === "acceptingPatients")?.valueCodeableConcept?.coding?.[0]?.code ?? null;
  const pid = role.practitioner?.reference?.split("/")[1];
  const p = pid ? practitioners.get(pid) : undefined;
  const npi = p?.identifier?.find((i: Res) => /npi/i.test(i.system ?? "") || i.type?.coding?.[0]?.code === "NPI")?.value ?? null;
  const name = p?.name?.[0];
  const locs: ListingLocation[] = (role.location ?? [])
    .map((l: Res) => locations.get(String(l.reference).split("/")[1]))
    .filter(Boolean)
    .map((l: Res) => ({ id: l.id, name: l.name ?? null, line: l.address?.line ?? [], city: l.address?.city ?? null, state: l.address?.state ?? null, postalCode: l.address?.postalCode ?? null, phones: phonesOf(l.telecom) }));
  return {
    roleId: role.id,
    practitionerRef: role.practitioner?.reference ?? null,
    npi,
    practitionerName: name ? { family: name.family ?? null, given: name.given ?? [], text: name.text ?? null } : null,
    specialties: (role.specialty ?? []).flatMap((s: Res) => (s.coding ?? []).map((c: Res) => c.code)),
    phones: phonesOf(role.telecom),
    acceptingPatients: accepting,
    active: role.active ?? null,
    lastUpdated: role.meta?.lastUpdated ?? null,
    locations: locs,
    ...(orgs ? { networks: networkNames(role, orgs) } : {}),
  };
}

// Plan-Net puts network membership in a network-reference extension pointing at an Organization.
function networkNames(role: Res, orgs: Map<string, Res>): string[] {
  const refs = (role.extension ?? []).filter((x: Res) => String(x.url ?? "").endsWith("network-reference")).map((x: Res) => String(x.valueReference?.reference ?? "").split("/")[1]);
  const named = refs.map((id: string) => orgs.get(id)?.name).filter(Boolean) as string[];
  if (named.length) return [...new Set(named)];
  return [...orgs.values()].filter((o) => (o.type ?? []).some((t: Res) => (t.coding ?? []).some((c: Res) => c.code === "ntwk"))).map((o) => String(o.name));
}

export const roleUrl = (payer: PayerKey, roleId: string) =>
  `${PAYERS[payer].base}/PractitionerRole?_id=${encodeURIComponent(roleId)}&_include=PractitionerRole:practitioner&_include=PractitionerRole:location&_include=PractitionerRole:network`;

export type LiveListing = { listing: Listing | null; provenance: Provenance; rawBody: string } | { listing: null; error: string };

export async function fetchListingLive(payer: PayerKey, roleId: string): Promise<LiveListing> {
  const url = roleUrl(payer, roleId);
  try {
    const r = await getText(url, "application/fhir+json", 30_000);
    if (!r.ok) return { listing: null, error: `Directory HTTP ${r.status}` };
    const bundle = JSON.parse(r.body);
    const prac = new Map<string, Res>();
    const orgs = new Map<string, Res>();
    const locs = new Map<string, Res>();
    let role: Res | null = null;
    for (const e of bundle.entry ?? []) {
      const res = e.resource;
      if (res.resourceType === "PractitionerRole" && res.id === roleId) role = res;
      else if (res.resourceType === "Practitioner") prac.set(res.id, res);
      else if (res.resourceType === "Location") locs.set(res.id, res);
      else if (res.resourceType === "Organization") orgs.set(res.id, res);
    }
    const provenance: Provenance = { source: `${PAYERS[payer].name} Plan-Net provider directory (FHIR R4)`, url, retrievedAt: r.retrievedAt, sha256: sha256(r.body) };
    return { listing: role ? normalizeRole(role, prac, locs, orgs) : null, provenance, rawBody: r.body };
  } catch (e) {
    return { listing: null, error: e instanceof Error ? e.message : String(e) };
  }
}
