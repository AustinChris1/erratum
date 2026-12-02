// Resumable Plan-Net crawl: each page is saved as it arrives, then assembled into per-state files and a manifest.
// A directory that ends its paging session with HTTP 500 (UnitedHealthcare) stops the crawl gracefully and the truncation is recorded in the manifest.
// Usage: node scripts/snapshot.mjs <payer> <taxonomyCode> [maxPages]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { normalizeRole, PAYERS, crawlQuery } from "../src/core/sources.ts";
import { crawlComplete, decidePaging, pageOffset, truncationNote } from "../src/core/paging.ts";

const [payer = "cigna", taxonomy = "2084P0800X", maxPagesArg = "100000"] = process.argv.slice(2);
if (!(payer in PAYERS)) throw new Error(`unknown payer ${payer}`);
const base = PAYERS[payer].base;
const maxPages = Number(maxPagesArg);
const day = process.env.SNAPSHOT_DAY ?? new Date().toISOString().slice(0, 10);
const outDir = join("data", "snapshots", payer, taxonomy, day);
const workDir = join("data", "work", payer, taxonomy, day);
mkdirSync(workDir, { recursive: true });
const statePath = join(workDir, "state.json");
const query = crawlQuery(payer, taxonomy);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (s) => createHash("sha256").update(s).digest("hex");

async function fetchPage(url) {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/fhir+json", "User-Agent": "erratum/0.1 (open-source directory checker)" }, signal: AbortSignal.timeout(90_000) });
      const body = await res.text();
      if (!res.ok) {
        const d = decidePaging(payer, pageOffset(url), { ok: false, status: res.status });
        if (d.action === "stop_truncated") return { truncated: d.truncation };
        throw new Error(`HTTP ${res.status}`);
      }
      return { body, status: res.status, retrievedAt: new Date().toISOString() };
    } catch (err) {
      console.error(`retry ${attempt} ${err.message}`);
      await sleep(Math.min(60_000, 3000 * 2 ** attempt));
    }
  }
  return null;
}

let state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : { next: query, page: 0, done: false, truncation: null };
// ASSEMBLE_ONLY=1 rebuilds the output from pages already saved, without fetching.
while (!process.env.ASSEMBLE_ONLY && state.next && !state.done && state.page < maxPages) {
  const got = await fetchPage(state.next);
  if (got && "truncated" in got) {
    console.error(`directory stopped paging: ${got.truncated.reason}`);
    state = { ...state, next: null, done: false, truncation: got.truncated };
    writeFileSync(statePath, JSON.stringify(state));
    break;
  }
  if (!got) {
    console.error(`stopped at page ${state.page}; rerun the same command to resume`);
    process.exit(2);
  }
  const bundle = JSON.parse(got.body);
  const prac = new Map();
  const locs = new Map();
  const roles = [];
  for (const e of bundle.entry ?? []) {
    const r = e.resource;
    if (r.resourceType === "Practitioner") prac.set(r.id, r);
    else if (r.resourceType === "Location") locs.set(r.id, r);
    else if (r.resourceType === "PractitionerRole") roles.push(r);
  }
  const listings = roles.map((r) => normalizeRole(r, prac, locs));
  const meta = { page: state.page, url: state.next, status: got.status, retrievedAt: got.retrievedAt, sha256: sha(got.body), entries: (bundle.entry ?? []).length };
  writeFileSync(join(workDir, `page-${String(state.page).padStart(5, "0")}.json`), JSON.stringify({ meta, listings }));
  const next = (bundle.link ?? []).find((l) => l.relation === "next")?.url ?? null;
  state = { next, page: state.page + 1, done: !next, truncation: state.truncation };
  writeFileSync(statePath, JSON.stringify(state));
  if (state.page % 10 === 0) console.error(`page ${state.page} done=${state.done}`);
}

const pageFiles = readdirSync(workDir).filter((f) => f.startsWith("page-")).sort();
const pages = [];
const byRole = new Map();
for (const f of pageFiles) {
  const { meta, listings } = JSON.parse(readFileSync(join(workDir, f), "utf8"));
  pages.push(meta);
  for (const l of listings) byRole.set(l.roleId, l);
}
const byState = {};
for (const l of byRole.values()) {
  const states = new Set(l.locations.map((x) => x.state).filter(Boolean));
  if (states.size === 0) states.add("UNKNOWN");
  for (const s of states) (byState[s] ||= []).push(l);
}
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const [s, list] of Object.entries(byState)) writeFileSync(join(outDir, `${s}.json.gz`), gzipSync(JSON.stringify(list), { level: 9 }));
const truncation = state.truncation ? { ...state.truncation, note: truncationNote(payer, state.truncation, taxonomy) } : null;
const manifest = {
  payer, base, taxonomy, query,
  startedAt: pages[0]?.retrievedAt,
  finishedAt: pages.at(-1)?.retrievedAt,
  complete: crawlComplete(state.done, truncation),
  truncation,
  pageCount: pages.length,
  listingCount: byRole.size,
  states: Object.fromEntries(Object.entries(byState).map(([s, l]) => [s, l.length])),
  pages,
};
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ outDir, pages: pages.length, listings: byRole.size, complete: manifest.complete, truncated: Boolean(truncation) }));
