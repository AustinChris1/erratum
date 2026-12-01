// Crawl a payer's public Da Vinci PDex Plan-Net directory for one specialty and
// write normalized listing rows plus a provenance manifest (URL, time, sha256 per page).
// Usage: node scripts/snapshot.mjs <payer> <taxonomyCode> [maxPages]
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PAYERS = {
  cigna: "https://p-hi2.digitaledge.cigna.com/ProviderDirectory/v1",
};
const [payer = "cigna", taxonomy = "2084P0800X", maxPagesArg = "100000"] = process.argv.slice(2);
const base = PAYERS[payer];
if (!base) throw new Error(`unknown payer ${payer}`);
const maxPages = Number(maxPagesArg);
const day = new Date().toISOString().slice(0, 10);
const outDir = join("data", "snapshots", payer, taxonomy, day);
mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function fetchPage(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/fhir+json", "User-Agent": "phantom-panel/0.1 (open-source directory checker)" } });
      const body = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { body, status: res.status, retrievedAt: new Date().toISOString() };
    } catch (err) {
      console.error(`retry ${attempt} ${err.message}`);
      await sleep(2000 * (attempt + 1));
    }
  }
  throw new Error(`gave up on ${url}`);
}

const phoneList = (telecom = []) => telecom.filter((t) => t.system === "phone").map((t) => t.value);
const ext = (r, suffix) => (r.extension || []).find((x) => (x.url || "").endsWith(suffix));

let url = `${base}/PractitionerRole?specialty=${taxonomy}&_count=100&_include=PractitionerRole:practitioner&_include=PractitionerRole:location`;
const pages = [];
const rows = [];
const practitioners = new Map();
const locations = new Map();
let pageNo = 0;
while (url && pageNo < maxPages) {
  const { body, status, retrievedAt } = await fetchPage(url);
  const bundle = JSON.parse(body);
  pages.push({ page: pageNo, url, status, retrievedAt, sha256: createHash("sha256").update(body).digest("hex"), entries: (bundle.entry || []).length });
  const roles = [];
  for (const e of bundle.entry || []) {
    const r = e.resource;
    if (r.resourceType === "Practitioner") practitioners.set(r.id, r);
    else if (r.resourceType === "Location") locations.set(r.id, r);
    else if (r.resourceType === "PractitionerRole") roles.push(r);
  }
  for (const r of roles) {
    const np = ext(r, "newpatients");
    const accepting = np?.extension?.find((x) => x.url === "acceptingPatients")?.valueCodeableConcept?.coding?.[0]?.code ?? null;
    rows.push({
      roleId: r.id,
      practitionerRef: r.practitioner?.reference ?? null,
      locationRefs: (r.location || []).map((l) => l.reference),
      specialties: (r.specialty || []).flatMap((s) => (s.coding || []).map((c) => c.code)),
      phones: phoneList(r.telecom),
      acceptingPatients: accepting,
      active: r.active ?? null,
      lastUpdated: r.meta?.lastUpdated ?? null,
      page: pageNo,
    });
  }
  url = (bundle.link || []).find((l) => l.relation === "next")?.url ?? null;
  pageNo++;
  if (pageNo % 10 === 0) console.error(`page ${pageNo} rows ${rows.length}`);
}

// Resolve references into flat listing rows.
const listings = rows.map((row) => {
  const pid = row.practitionerRef?.split("/")[1];
  const p = pid ? practitioners.get(pid) : undefined;
  const npi = p?.identifier?.find((i) => /npi/i.test(i.system || "") || i.type?.coding?.[0]?.code === "NPI")?.value ?? null;
  const name = p?.name?.[0];
  const locs = row.locationRefs.map((ref) => locations.get(ref.split("/")[1])).filter(Boolean).map((l) => ({
    id: l.id,
    name: l.name ?? null,
    line: l.address?.line ?? [],
    city: l.address?.city ?? null,
    state: l.address?.state ?? null,
    postalCode: l.address?.postalCode ?? null,
    phones: phoneList(l.telecom),
  }));
  return {
    ...row,
    npi,
    practitionerName: name ? { family: name.family ?? null, given: name.given ?? [], text: name.text ?? null } : null,
    locations: locs,
  };
});

const byState = {};
for (const l of listings) {
  const states = new Set(l.locations.map((x) => x.state).filter(Boolean));
  if (states.size === 0) states.add("UNKNOWN");
  for (const s of states) (byState[s] ||= []).push(l);
}
for (const [s, list] of Object.entries(byState)) writeFileSync(join(outDir, `${s}.json`), JSON.stringify(list));
const manifest = {
  payer,
  base,
  taxonomy,
  query: `${base}/PractitionerRole?specialty=${taxonomy}&_count=100&_include=PractitionerRole:practitioner&_include=PractitionerRole:location`,
  startedAt: pages[0]?.retrievedAt,
  finishedAt: new Date().toISOString(),
  complete: !url,
  pageCount: pages.length,
  listingCount: listings.length,
  states: Object.fromEntries(Object.entries(byState).map(([s, l]) => [s, l.length])),
  pages,
};
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ outDir, pages: pages.length, listings: listings.length, complete: !url }));
