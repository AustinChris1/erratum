import { isValidNpi } from "./npi.ts";
import { checkUsPhone, listingPhones } from "./phone.ts";
import { isMentalHealthCode, labelFor, specialtyFamily } from "./taxonomy.ts";
import type { Listing, NppesLookup, Overall, Signal, SignalLevel } from "./types.ts";

export const NPPES_UI = (npi: string) => `https://npiregistry.cms.hhs.gov/provider-view/${npi}`;
export const LEIE_URL = "https://oig.hhs.gov/exclusions/exclusions_list.asp";
const DAY = 86_400_000;

export type AssessInput = {
  listing: Listing;
  nppes: NppesLookup | null;
  excluded: boolean | null;
  phoneShareCount: (digits: string) => number;
  directoryUrl: string;
  now: Date;
};

export function assess(input: AssessInput): Signal[] {
  const { listing, nppes, excluded, phoneShareCount, directoryUrl, now } = input;
  const out: Signal[] = [];
  const dir = { label: "Insurer directory record", url: directoryUrl };
  const npi = listing.npi;

  if (!npi || !isValidNpi(npi)) {
    out.push({ id: "npi_check_digit", level: "problem", title: "NPI fails the federal check digit", detail: npi ? `The directory lists NPI ${npi}, which is not a valid NPI number.` : "The directory record has no NPI.", sources: [dir] });
  } else {
    out.push({ id: "npi_check_digit", level: "ok", title: "NPI is well formed", detail: `NPI ${npi} passes the federal check digit.`, sources: [dir] });
  }

  if (npi && nppes && nppes.status === "error") {
    // A transport failure is not evidence about the listing; it never becomes a "not found".
    const src = { label: "NPPES NPI Registry", url: npi ? NPPES_UI(npi) : "https://npiregistry.cms.hhs.gov/" };
    out.push({ id: "nppes_unavailable", level: "info", title: "Registry was unavailable", detail: "The federal NPI registry could not be reached, so its check did not run. Try again later; this says nothing about the listing.", sources: [src] });
  } else if (npi && nppes) {
    const reg = { label: "NPPES NPI Registry", url: NPPES_UI(npi) };
    if (nppes.status === "not_found") {
      out.push({ id: "nppes_status", level: "problem", title: "No active record in the federal NPI registry", detail: "The registry API returns active NPIs only. A missing record usually means the NPI was deactivated.", sources: [reg] });
    } else if (nppes.status === "found") {
      const r = nppes.record;
      out.push({ id: "nppes_status", level: "ok", title: "Active in the federal NPI registry", detail: `${r.name}${r.credential ? `, ${r.credential}` : ""}. Registry record last updated ${r.lastUpdated ?? "unknown"}.`, sources: [reg] });
      const listed = listing.specialties.map(specialtyFamily).filter(Boolean);
      const regCodes = r.taxonomies.map((t) => t.code);
      const primary = r.taxonomies.find((t) => t.primary) ?? r.taxonomies[0];
      const regDesc = primary ? primary.desc : "no specialty";
      if (listed.length && regCodes.some((c) => listed.includes(specialtyFamily(c)))) {
        out.push({ id: "nppes_specialty", level: "ok", title: "Specialty matches the registry", detail: `The registry records ${regDesc}.`, sources: [reg, dir] });
      } else if (regCodes.some(isMentalHealthCode)) {
        out.push({ id: "nppes_specialty", level: "info", title: "Registered under a different mental health profession", detail: `Listed as ${listing.specialties.map(labelFor).join(", ")}. The registry records ${regDesc}. Ask who you would see.`, sources: [reg, dir] });
      } else {
        out.push({ id: "nppes_specialty", level: "caution", title: "Registry specialty differs from the listing", detail: `Listed as ${listing.specialties.map(labelFor).join(", ")}. The registry records ${regDesc}. Ask the office whether this clinician provides the care you need.`, sources: [reg, dir] });
      }
      const dialable = listingPhones(listing).map(checkUsPhone).filter((p) => p.dialable).map((p) => p.digits);
      const regPhones = new Set(r.phones);
      if (dialable.length && !dialable.some((d) => regPhones.has(d))) {
        out.push({ id: "phone_in_registry", level: "info", title: "Listed phone is not in the registry record", detail: "Registry phones are self-reported and often out of date, so this alone means little.", sources: [reg, dir] });
      }
    }
  }

  const checks = listingPhones(listing).map(checkUsPhone);
  const good = checks.filter((c) => c.dialable);
  if (checks.length === 0) {
    out.push({ id: "phone_dialable", level: "problem", title: "No phone number listed", detail: "Neither the clinician record nor the office location record has a phone number.", sources: [dir] });
  } else if (good.length === 0) {
    out.push({ id: "phone_dialable", level: "problem", title: "No listed number can be dialed", detail: checks.map((c) => `"${c.raw}": ${c.reason}`).join(" "), sources: [dir] });
  } else if (good.length < checks.length) {
    out.push({ id: "phone_dialable", level: "caution", title: "Some listed numbers cannot be dialed", detail: checks.filter((c) => !c.dialable).map((c) => `"${c.raw}": ${c.reason}`).join(" "), sources: [dir] });
  } else {
    out.push({ id: "phone_dialable", level: "ok", title: "Listed numbers are dialable", detail: good.map((g) => g.display).join(", "), sources: [dir] });
  }

  const shared = good.map((g) => ({ g, n: phoneShareCount(g.digits) })).filter((x) => x.n >= 10);
  if (shared.length) {
    const top = shared.sort((a, b) => b.n - a.n)[0];
    out.push({ id: "shared_phone", level: "info", title: "Shared scheduling line", detail: `${top.g.display} is listed for ${top.n} clinicians in this state's snapshot. Expect a central line, and ask for this clinician by name.`, sources: [dir] });
  }

  if (listing.lastUpdated) {
    const days = Math.floor((now.getTime() - new Date(listing.lastUpdated).getTime()) / DAY);
    if (days > 90) {
      const level: SignalLevel = days > 365 ? "caution" : "info";
      out.push({ id: "record_age", level, title: `Record last changed ${days} days ago`, detail: "Plans must verify listings at least every 90 days. Verification does not always change this timestamp, so treat it as a prompt to confirm.", sources: [dir] });
    }
  }

  if (npi && excluded === true) {
    out.push({ id: "oig_exclusion", level: "problem", title: "NPI appears on the OIG exclusion list", detail: "The HHS Office of Inspector General lists this NPI as excluded from federal health programs. Check the official search for the current status.", sources: [{ label: "OIG LEIE", url: LEIE_URL }] });
  }

  if (listing.acceptingPatients) {
    const map: Record<string, string> = { newpt: "accepting new patients", existptonly: "existing patients only", nopt: "not accepting patients", existptfam: "existing patients and families" };
    out.push({ id: "accepting_patients", level: "info", title: "What the directory claims", detail: `The insurer lists this office as ${map[listing.acceptingPatients] ?? listing.acceptingPatients}.`, sources: [dir] });
  }
  return out;
}

const RANK: Record<SignalLevel, number> = { ok: 0, info: 0, caution: 1, problem: 2 };

export function overall(signals: Signal[]): Overall {
  const worst = signals.reduce((m, s) => Math.max(m, RANK[s.level]), 0);
  return worst === 2 ? "contradicted" : worst === 1 ? "call_first" : "clear";
}

export const OVERALL_COPY: Record<Overall, { label: string; line: string }> = {
  clear: { label: "No conflicts in public records", line: "Public records agree with this listing. They cannot confirm the office answers or has openings." },
  call_first: { label: "Confirm before you rely on it", line: "Some details need a phone call to confirm. Note who you spoke to and when." },
  contradicted: { label: "Public records contradict this listing", line: "At least one federal record conflicts with what the insurer published. Save the evidence packet." },
};

export const overallRank = (o: Overall) => ({ clear: 0, call_first: 1, contradicted: 2 })[o];
