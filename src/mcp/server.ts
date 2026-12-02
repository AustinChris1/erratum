// Erratum MCP server (stdio): the same src/core functions the web app calls.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { checkListing, packetFrom } from "../core/check.ts";
import { isValidNpi } from "../core/npi.ts";
import { OVERALL_COPY } from "../core/signals.ts";
import { lookupNppes, PAYER_KEYS } from "../core/sources.ts";
import type { PayerKey } from "../core/sources.ts";
import { leie, manifest, searchListings } from "../core/store.ts";
import { SPECIALTIES, type SpecialtyKey } from "../core/taxonomy.ts";

const server = new McpServer({ name: "erratum", version: "0.1.0" });
const json = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 2) }] });
const specialty = z.enum(Object.keys(SPECIALTIES) as [SpecialtyKey, ...SpecialtyKey[]]);
const payer = z.enum(PAYER_KEYS as [PayerKey, ...PayerKey[]]).default("cigna").describe("Insurer directory to use: cigna or uhc (UnitedHealthcare)");

server.registerTool(
  "snapshot_info",
  { description: "Describe the dated insurer directory snapshot: exact query, crawl time, completeness, listing counts by state, and any paging truncation.", inputSchema: { payer, specialty } },
  async ({ payer: py, specialty: s }) => json(manifest(py, s) ?? { error: "no snapshot" }),
);

server.registerTool(
  "search_listings",
  {
    description: "Search a dated snapshot of the insurer's public Plan-Net directory (Cigna or UnitedHealthcare) for psychiatry or psychologist listings in a state, optionally by ZIP prefix, city or name.",
    inputSchema: { payer, specialty, state: z.string().length(2), zip: z.string().optional(), city: z.string().optional(), name: z.string().optional(), limit: z.number().int().min(1).max(100).default(20) },
  },
  async ({ payer: py, specialty: s, state, zip, city, name, limit }) => {
    const rows = searchListings(py, s, { state: state.toUpperCase(), zip, city, name });
    return json({ total: rows.length, listings: rows.slice(0, limit).map((l) => ({ roleId: l.roleId, npi: l.npi, name: l.practitionerName?.text, phones: l.phones, lastUpdated: l.lastUpdated, locations: l.locations.map((x) => `${x.line.join(" ")}, ${x.city}, ${x.state} ${x.postalCode}`) })) });
  },
);

server.registerTool(
  "check_listing",
  { description: "Re-fetch one listing live from the insurer directory and check it against NPPES, the OIG exclusion list and phone rules. Returns evidence signals with sources.", inputSchema: { payer, roleId: z.string().min(3) } },
  async ({ payer: py, roleId }) => {
    const r = await checkListing(py, roleId);
    return json(r ? { ...r, overallCopy: OVERALL_COPY[r.overall] } : { error: "listing not found live or in snapshot" });
  },
);

server.registerTool(
  "evidence_packet",
  { description: "Build the evidence packet for one listing: directory row, retrieval times, SHA-256 hashes, registry result, signals and the No Surprises Act checklist.", inputSchema: { payer, roleId: z.string().min(3) } },
  async ({ payer: py, roleId }) => {
    const r = await checkListing(py, roleId);
    return json(r ? packetFrom(r) : { error: "listing not found" });
  },
);

server.registerTool(
  "nppes_lookup",
  { description: "Look up an NPI in the federal NPPES registry (active records only) and validate its check digit.", inputSchema: { npi: z.string().regex(/^\d{10}$/) } },
  async ({ npi }) => json({ checkDigitValid: isValidNpi(npi), registry: await lookupNppes(npi) }),
);

server.registerTool(
  "oig_exclusion_check",
  { description: "Check whether an NPI appears in the local copy of the HHS OIG LEIE exclusion list.", inputSchema: { npi: z.string().regex(/^\d{10}$/) } },
  async ({ npi }) => {
    const l = leie();
    return json(l ? { npi, listed: l.has(npi), list: l.meta } : { error: "run pnpm leie first" });
  },
);

await server.connect(new StdioServerTransport());
