// Converts per-state snapshot JSON files to .json.gz in place.
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
const dir = process.argv[2];
for (const f of readdirSync(dir).filter((f) => /^([A-Z]{2}|UNKNOWN)\.json$/.test(f))) {
  writeFileSync(join(dir, f + ".gz"), gzipSync(readFileSync(join(dir, f)), { level: 9 }));
  unlinkSync(join(dir, f));
}
console.log("gzipped", dir);
