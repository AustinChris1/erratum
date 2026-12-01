// Fails if listing-level code or UI contains accusatory or advice wording (steering: evidence-language.md).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const BANNED = /\b(ghost|ghosts|fake|fraud|fraudulent|scam|phantom|dead|imposter|impostor|you should take|switch to|sue)\b/i;
const ROOTS = ["src/core/signals.ts", "src/core/packet.ts", "src/components/evidence", "src/app/listing", "src/app/packet"];
const files = [];
const walk = (p) => {
  try { statSync(p); } catch { return; }
  if (statSync(p).isDirectory()) for (const f of readdirSync(p)) walk(join(p, f));
  else if (/\.(ts|tsx)$/.test(p)) files.push(p);
};
ROOTS.forEach(walk);
const hits = [];
for (const f of files) {
  readFileSync(f, "utf8").split(/\r?\n/).forEach((line, i) => {
    const strings = line.match(/(["'`])(?:(?!\1).)*\1|>[^<{}]+</g) ?? [];
    for (const s of strings) if (BANNED.test(s) && !line.includes("wording-allow")) hits.push(`${f}:${i + 1}: ${s.trim()}`);
  });
}
if (hits.length) {
  console.error("Accusatory or advice wording found on a listing-level surface:\n" + hits.join("\n"));
  process.exit(1);
}
console.log(`wording ok (${files.length} files)`);
