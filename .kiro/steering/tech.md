---
inclusion: always
---

# Tech steering

- Next.js 16 App Router, TypeScript, Tailwind 4, Motion, GSAP, lucide-react. pnpm only.
- `src/core` is pure logic shared by the web app, the MCP server (`src/mcp/server.ts`) and the tests. Import with explicit `.ts` extensions so Node runs it natively.
- Data sources, all public and keyless:
  - Cigna Plan-Net FHIR R4: `https://p-hi2.digitaledge.cigna.com/ProviderDirectory/v1`. Search `PractitionerRole?specialty=<NUCC>`, include `PractitionerRole:practitioner` and `PractitionerRole:location`. Location ZIP search exists but is too slow per request, so we crawl a dated snapshot and re-fetch a single listing live with `_id`.
  - NPPES NPI Registry API v2.1: active NPIs only; empty result means deactivated or unknown.
  - OIG LEIE CSV, reduced to NPIs by `pnpm leie`.
- Every fetched body gets a SHA-256 and a retrieval timestamp. Never show a number without its source.
- Snapshots live in `data/snapshots/<payer>/<taxonomy>/<date>/` with a `manifest.json` holding the exact query and per-page hashes.
- Property tests use fast-check under Vitest. New rules get a property, not just an example.
- Use the `phantom-panel` MCP server to inspect real records before changing a rule.
