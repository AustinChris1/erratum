# Erratum

Check one insurance directory listing against federal records, and keep the evidence.

*Erratum* (eh-RAH-tum): the note a publisher attaches when a printed line is wrong. This is that note for one directory listing.

A **ghost network** is an insurer directory full of listings a patient cannot use: wrong numbers, wrong specialty, deactivated clinicians. In a JAMA Health Forum secret shopper study (October 2026), 5,822 calls to psychiatrists and psychologists listed in commercial directories produced an appointment 12.4% of the time, and 55.6% of evaluable calls hit a directory error.

Erratum is the patient path through that problem:

1. **Find** the listing in a dated snapshot of Cigna's public provider directory (psychiatrists and psychologists, all states).
2. **Check** it: the listing is re-fetched live, then compared with the CMS NPI registry, the HHS OIG exclusion list and US phone numbering rules. Every finding links to its source.
3. **Keep** an evidence packet: the directory row, retrieval times, SHA-256 hashes, the registry result, and a checklist of what the No Surprises Act directory rule covers and what it does not.

It never labels a clinician, stores nothing, places no calls, and gives no legal advice.

## Data sources (public, no keys)

| Source | Use |
| --- | --- |
| Cigna Plan-Net FHIR R4 `p-hi2.digitaledge.cigna.com/ProviderDirectory/v1` | Directory listings, snapshot and live re-fetch |
| CMS NPPES NPI Registry API v2.1 | Active status, taxonomy, registry phones |
| HHS OIG LEIE `UPDATED.csv` | Exclusion check by NPI |

Snapshots live in `data/snapshots/cigna/<NUCC code>/<date>/` with a `manifest.json` that records the exact query and each page's URL, time and SHA-256. The scan behind the numbers on the site is `scripts/study.mjs`; its seeded NPPES sample rows are in `data/study/`.

## Run it

```bash
pnpm install
pnpm leie                                # OIG exclusion NPIs
pnpm snapshot cigna 2084P0800X           # psychiatry (about 20 minutes)
pnpm snapshot cigna 103T00000X           # psychologists
node scripts/study.mjs 2084P0800X 400    # scan + seeded registry sample
pnpm dev
```

Tests: `pnpm test` (fast-check properties), `pnpm check:wording`, `pnpm typecheck`.

MCP server: `pnpm mcp` (stdio). Tools: `snapshot_info`, `search_listings`, `check_listing`, `evidence_packet`, `nppes_lookup`, `oig_exclusion_check`. Configured for Kiro in `.kiro/settings/mcp.json`.

## How Kiro is used

See `.kiro/`:

- `steering/` product scope, evidence language rules (file-matched to listing code), tech conventions.
- `specs/listing-evidence/` EARS requirements, design with 8 correctness properties, tasks.
- `hooks/` property tests on every agent save under `src/core`, a wording guard on listing surfaces, an agent hook that keeps properties in step with requirements, and a typecheck plus test gate when the agent stops.
- `settings/mcp.json` the project's own `erratum` MCP server, used to inspect real records before changing a rule.

## The mark

A directory panel of three lines where the middle one is set apart in red: the one published line that is wrong, which is what an erratum corrects.

## Limits

One insurer and two specialties. Phone checks test numbering rules, not whether a line is connected. Registry data is self-reported. Record timestamps are not verification dates. Not legal advice.

## License

MIT
