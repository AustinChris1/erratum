// Downloads the OIG LEIE exclusion list and keeps only the NPIs, with provenance.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const url = "https://oig.hhs.gov/exclusions/downloadables/UPDATED.csv";
const res = await fetch(url, { headers: { "User-Agent": "phantom-panel/0.1 (open-source directory checker)" } });
if (!res.ok) throw new Error(`LEIE HTTP ${res.status}`);
const body = await res.text();
const lines = body.split(/\r?\n/);
const header = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
const npiCol = header.indexOf("NPI");
if (npiCol < 0) throw new Error("NPI column missing");
const npis = new Set();
for (const line of lines.slice(1)) {
  const cols = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "")) ?? [];
  const npi = cols[npiCol]?.trim();
  if (npi && /^\d{10}$/.test(npi) && npi !== "0000000000") npis.add(npi);
}
mkdirSync("data/oig", { recursive: true });
const out = { source: "HHS OIG List of Excluded Individuals/Entities (LEIE)", url, retrievedAt: new Date().toISOString(), sha256: createHash("sha256").update(body).digest("hex"), rows: lines.length - 1, npiCount: npis.size, npis: [...npis].sort() };
writeFileSync("data/oig/leie-npis.json", JSON.stringify(out));
console.log(JSON.stringify({ rows: out.rows, npiCount: out.npiCount }));
