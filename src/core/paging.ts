import { crawlQuery, PAYERS, type PayerKey } from "./sources.ts";

// Decisions for the snapshot crawl loop, kept pure so the paging-stop rule can be property tested.
export type Truncation = { status: number; offset: number; reason: string };

export type PagingDecision =
  | { action: "keep" }
  | { action: "retry" }
  | { action: "stop_truncated"; truncation: Truncation };

// UnitedHealthcare's public Plan-Net ends its paging session with HTTP 500 (observed at offset 150 with the 50-role page). A 5xx there means the directory stopped paging, not a transient fault.
export function decidePaging(payer: PayerKey, offset: number, r: { ok: boolean; status: number }): PagingDecision {
  if (r.ok) return { action: "keep" };
  const limit = PAYERS[payer].offsetLimit;
  if (limit !== null && offset > 0 && r.status >= 500) {
    return { action: "stop_truncated", truncation: { status: r.status, offset, reason: `the directory stopped paging at offset ${offset} with HTTP ${r.status}, past its offset ${limit} limit` } };
  }
  return { action: "retry" };
}

// A truncated crawl is never marked complete, whatever the loop state says.
export function crawlComplete(done: boolean, truncation: Truncation | null): boolean {
  return done && truncation === null;
}

// Offset of the next page from a FHIR search paging URL; 0 for the initial query.
export function pageOffset(url: string): number {
  const m = /[?&](?:_getpagesoffset|offset)=(\d+)/.exec(url);
  return m ? Number(m[1]) : 0;
}

// Manifest record of a crawl that the directory cut short.
export function truncationNote(payer: PayerKey, truncation: Truncation, taxonomy: string): string {
  return `${PAYERS[payer].name} crawl of ${taxonomy}: ${truncation.reason}. Listings past offset ${truncation.offset} are not in this snapshot.`;
}

export { crawlQuery };
