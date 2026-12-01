// Reproducible scan of the latest snapshot: whole-file counts plus a seeded NPPES sample, raw rows saved.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { checkUsPhone, listingPhones } from "../src/core/phone.ts";
import { isValidNpi } from "../src/core/npi.ts";
import { isMentalHealthCode, specialtyFamily } from "../src/core/taxonomy.ts";
import { lookupNppes } from "../src/core/sources.ts";

const [taxonomy = "2084P0800X", sampleSize = "400"] = process.argv.slice(2);
const root = join("data", "snapshots", "cigna", taxonomy);
const day = readdirSync(root).filter((d) => existsSync(join(root, d, "manifest.json"))).sort().pop();
const dir = join(root, day);
const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
const seen = new Map();
for (const f of readdirSync(dir).filter((f) => /^([A-Z]{2}|UNKNOWN)\.json(\.gz)?$/.test(f))) {
  const raw = readFileSync(join(dir, f));
  for (const l of JSON.parse((f.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8"))) seen.set(l.roleId, l);
}
const listings = [...seen.values()];
const now = new Date(manifest.finishedAt).getTime();
const DAY = 86_400_000;
const leie = existsSync("data/oig/leie-npis.json") ? new Set(JSON.parse(readFileSync("data/oig/leie-npis.json", "utf8")).npis) : new Set();

const phoneOwners = new Map();
for (const l of listings) for (const p of listingPhones(l)) {
  const c = checkUsPhone(p);
  if (c.dialable) (phoneOwners.get(c.digits) ?? phoneOwners.set(c.digits, new Set()).get(c.digits)).add(l.npi ?? l.roleId);
}
const counts = { listings: listings.length, uniqueNpis: new Set(listings.map((l) => l.npi).filter(Boolean)).size, noNpi: 0, badCheckDigit: 0, noDialablePhone: 0, olderThan90: 0, olderThan365: 0, onSharedLine10: 0, leieMatches: 0, acceptingNew: 0, notAccepting: 0, acceptingUnstated: 0 };
const examples = {};
const leieNpis = new Set();
for (const l of listings) {
  if (!l.npi) counts.noNpi++;
  else if (!isValidNpi(l.npi)) counts.badCheckDigit++;
  const ph = listingPhones(l).map(checkUsPhone);
  if (!ph.some((p) => p.dialable)) { counts.noDialablePhone++; examples.noDialablePhone ??= { roleId: l.roleId, phones: listingPhones(l), reasons: ph.map((p) => p.reason) }; }
  const age = l.lastUpdated ? Math.floor((now - new Date(l.lastUpdated).getTime()) / DAY) : null;
  if (age !== null && age > 90) counts.olderThan90++;
  if (age !== null && age > 365) { counts.olderThan365++; examples.old ??= { roleId: l.roleId, lastUpdated: l.lastUpdated, days: age }; }
  if (ph.some((p) => p.dialable && phoneOwners.get(p.digits).size >= 10)) counts.onSharedLine10++;
  if (l.npi && leie.has(l.npi)) { counts.leieMatches++; leieNpis.add(l.npi); examples.leie ??= { roleId: l.roleId, npi: l.npi }; }
  if (l.acceptingPatients === "newpt") counts.acceptingNew++; else if (l.acceptingPatients === "nopt") counts.notAccepting++; else if (!l.acceptingPatients) counts.acceptingUnstated++;
}
const topLines = [...phoneOwners.entries()].map(([d, s]) => ({ phone: d, clinicians: s.size })).sort((a, b) => b.clinicians - a.clinicians).slice(0, 5);

// Seeded sample of unique NPIs so anyone can rerun the same draw.
const npis = [...new Set(listings.map((l) => l.npi).filter((n) => n && isValidNpi(n)))].sort();
const rank = (n) => createHash("sha256").update("erratum-seed-1:" + n).digest("hex");
const sample = npis.map((n) => [rank(n), n]).sort().slice(0, Number(sampleSize)).map(([, n]) => n);
const rows = [];
for (let i = 0; i < sample.length; i += 6) {
  const batch = await Promise.all(sample.slice(i, i + 6).map(async (npi) => [npi, await lookupNppes(npi)]));
  for (const [npi, r] of batch) {
    const listing = listings.find((l) => l.npi === npi);
    const fam = listing.specialties.map(specialtyFamily).filter(Boolean);
    let specialty = null;
    if (r.status === "found") {
      const codes = r.record.taxonomies.map((t) => t.code);
      specialty = codes.some((c) => fam.includes(specialtyFamily(c))) ? "match" : codes.some(isMentalHealthCode) ? "other_mental_health" : "non_mental_health";
    }
    rows.push({ npi, roleId: listing.roleId, nppes: r.status, specialty, primaryTaxonomy: r.status === "found" ? (r.record.taxonomies.find((t) => t.primary) ?? r.record.taxonomies[0])?.desc ?? null : null, retrievedAt: r.provenance?.retrievedAt ?? null, sha256: r.provenance?.sha256 ?? null });
  }
  process.stderr.write(`nppes ${rows.length}/${sample.length}\r`);
}
const tally = (k, v) => rows.filter((r) => r[k] === v).length;
const sampleSummary = { size: rows.length, seed: "sha256('erratum-seed-1:' + npi), lowest first", notFoundActive: tally("nppes", "not_found"), errors: tally("nppes", "error"), specialtyMatch: tally("specialty", "match"), otherMentalHealth: tally("specialty", "other_mental_health"), nonMentalHealth: tally("specialty", "non_mental_health") };
// Prefer a physician specialty: PAs and NPs often work legitimately inside psychiatric practices.
examples.nonMentalHealth = rows.find((r) => r.specialty === "non_mental_health" && !/assistant|nurse/i.test(r.primaryTaxonomy ?? "")) ?? rows.find((r) => r.specialty === "non_mental_health") ?? null;
sampleSummary.nonMentalHealthPhysician = rows.filter((r) => r.specialty === "non_mental_health" && !/assistant|nurse/i.test(r.primaryTaxonomy ?? "")).length;
examples.notFound = rows.find((r) => r.nppes === "not_found") ?? null;

counts.leieUniqueNpis = leieNpis.size;
const out = { taxonomy, snapshot: { query: manifest.query, startedAt: manifest.startedAt, finishedAt: manifest.finishedAt, complete: manifest.complete, pageCount: manifest.pageCount }, ranAt: new Date().toISOString(), counts, topSharedLines: topLines, sample: sampleSummary, examples };
mkdirSync("data/study", { recursive: true });
writeFileSync(join("data/study", `${taxonomy}-summary.json`), JSON.stringify(out, null, 2));
writeFileSync(join("data/study", `${taxonomy}-nppes-sample.json`), JSON.stringify(rows, null, 2));
console.log(JSON.stringify(out, null, 2));
