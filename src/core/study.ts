import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Study = {
  taxonomy: string;
  snapshot: { query: string; startedAt: string; finishedAt: string; complete: boolean; pageCount: number };
  ranAt: string;
  counts: { listings: number; uniqueNpis: number; noNpi: number; badCheckDigit: number; noDialablePhone: number; olderThan90: number; olderThan365: number; onSharedLine10: number; leieMatches: number; acceptingNew: number; notAccepting: number; acceptingUnstated: number; leieUniqueNpis?: number };
  topSharedLines: { phone: string; clinicians: number }[];
  sample: { size: number; seed: string; notFoundActive: number; errors: number; specialtyMatch: number; otherMentalHealth: number; nonMentalHealth: number; nonMentalHealthPhysician?: number };
  examples: Record<string, { roleId: string; [k: string]: unknown } | null>;
};

export function loadStudy(taxonomy = "2084P0800X"): Study | null {
  const f = join(process.cwd(), "data", "study", `${taxonomy}-summary.json`);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Study) : null;
}

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);
