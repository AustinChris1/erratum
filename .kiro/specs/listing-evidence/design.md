# Design: listing evidence

## Architecture
```
Cigna Plan-Net FHIR ──crawl──▶ data/snapshots/... (rows + manifest with per-page sha256)
        │                                   │
        └──live _id re-fetch──┐             │ search
NPPES API ──lookup──┐         ▼             ▼
OIG LEIE ──pnpm leie──▶ src/core (assess, overall, packet) ◀── src/mcp/server.ts (stdio)
                              │
                       Next.js route handlers ──▶ UI: search, listing, packet
```

## Why a snapshot
Cigna supports `Location?address-postalcode`, but one Manhattan ZIP returned 3,496 locations and the role lookup across them took over three minutes. Specialty search pages 100 roles in about 7 seconds with no geographic order. So search runs on a dated national snapshot, and the one listing a patient opens is re-fetched live by `_id` in about 1.3 seconds.

## Data model
- `Listing`: roleId, npi, name, specialties (NUCC), phones, acceptingPatients, lastUpdated, locations.
- `Signal`: id, level (ok | info | caution | problem), title, detail, sources[].
- `Overall`: clear | call_first | contradicted, from the worst level (info counts as ok).
- `EvidencePacket`: listing, signals, overall, provenance {directory, registry, exclusions, snapshot}, checklist, references, disclaimer.

## Correctness properties
1. For any nine digits starting 1 or 2, appending `npiCheckDigit` yields a valid NPI; any other final digit is invalid. (Req 2.3)
2. For any valid NANP number in any common punctuation, with or without a leading 1, `checkUsPhone` is dialable and normalizes to the same ten digits. (Req 2.5)
3. For any digit string whose length is not 10 after removing a leading 1, the number is not dialable. (Req 2.5)
4. For any signal set S and signal x, `rank(overall(S ∪ {x})) >= rank(overall(S))`. (Req 3.2)
5. For any generated listing and registry result, `phone_in_registry` and `shared_phone` signals are info level. (Req 2.6, 2.9)
6. For any listing with an NPI, an OIG match yields `contradicted`. (Req 2.8)
7. For any generated input, every non-ok signal has a source. (Req 3.4)
8. For any generated input, listing-level text matches no banned term. (Req 3.3)

## Error handling
- Directory errors fall back to the snapshot row with a visible label.
- NPPES errors drop registry signals and say the registry was unavailable; they never become a "not found".
- Missing LEIE file: the exclusion check is skipped and reported as not run.
