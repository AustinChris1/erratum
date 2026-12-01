import type { Listing, NppesLookup, Overall, Provenance, Signal } from "./types.ts";

export const NAIC_DOI_URL = "https://content.naic.org/state-insurance-departments";
export const NSA_CITATION = "42 U.S.C. 300gg-115 (Public Health Service Act section 2799A-5)";
export const CMS_NSA_URL = "https://www.cms.gov/files/document/nsa-keyprotections.pdf";

export type ChecklistItem = { text: string; kind: "covers" | "not_covered" | "step" };

// Statements stay within what the No Surprises Act directory provision says; no demands, no legal advice.
export const CHECKLIST: ChecklistItem[] = [
  { kind: "covers", text: "If you saw a clinician because the plan's directory or a plan representative said they were in-network, and they were not, federal law limits what you owe to in-network cost sharing." },
  { kind: "covers", text: "If you already paid more than in-network cost sharing in that situation, the clinician must refund the difference with interest." },
  { kind: "covers", text: "Plans must verify directory information at least every 90 days and answer network-status questions within one business day." },
  { kind: "not_covered", text: "It does not guarantee an appointment, a short wait, or that a correctly listed office has openings." },
  { kind: "not_covered", text: "It does not apply when the network status shown was correct and the problem is access or wait time. That is a network adequacy concern for your state regulator." },
  { kind: "step", text: "Keep this packet and the date and time of every call: who answered, what they said, and the number you dialed." },
  { kind: "step", text: "Ask your plan in writing to name an in-network clinician who is accepting new patients, and keep their reply." },
  { kind: "step", text: "If the plan cannot, file a complaint with your state insurance department and attach this packet." },
];

export type EvidencePacket = {
  packetVersion: 1;
  generatedAt: string;
  payer: string;
  listing: Listing;
  overall: Overall;
  signals: Signal[];
  provenance: { directory: Provenance | null; registry: Provenance | null; exclusions: { source: string; url: string; retrievedAt: string; sha256: string } | null; snapshot: { query: string; finishedAt: string } | null };
  registry: NppesLookup | null;
  checklist: ChecklistItem[];
  references: { label: string; url: string }[];
  disclaimer: string;
};

export function buildPacket(args: Omit<EvidencePacket, "packetVersion" | "checklist" | "references" | "disclaimer">): EvidencePacket {
  return {
    packetVersion: 1,
    ...args,
    checklist: CHECKLIST,
    references: [
      { label: `No Surprises Act directory provision, ${NSA_CITATION}`, url: CMS_NSA_URL },
      { label: "Find your state insurance department (NAIC)", url: NAIC_DOI_URL },
    ],
    disclaimer: "This packet records what public sources showed at the times listed. It is not legal advice and makes no claim about any clinician's conduct. Records can be wrong or out of date.",
  };
}
