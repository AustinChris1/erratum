import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isValidNpi, npiCheckDigit } from "../src/core/npi.ts";
import { checkUsPhone } from "../src/core/phone.ts";
import { assess, overall, overallRank, OVERALL_COPY } from "../src/core/signals.ts";
import { CHECKLIST } from "../src/core/packet.ts";
import type { Listing, NppesLookup, Signal, SignalId, SignalLevel } from "../src/core/types.ts";

const nine = fc.stringMatching(/^[12]\d{8}$/);
const BANNED = /\b(ghost|ghosts|fake|fraud|fraudulent|scam|phantom|dead|imposter|impostor|you should take|switch to|sue)\b/i;

const listingArb: fc.Arbitrary<Listing> = fc.record({
  roleId: fc.uuid(),
  practitionerRef: fc.constant("Practitioner/x"),
  npi: fc.option(fc.oneof(nine.map((n) => n + npiCheckDigit(n)), fc.stringMatching(/^\d{10}$/)), { nil: null }),
  practitionerName: fc.constant({ family: "DOE", given: ["ALEX"], text: "ALEX DOE" }),
  specialties: fc.subarray(["2084P0800X", "103T00000X", "207Q00000X"], { minLength: 1 }),
  phones: fc.array(fc.oneof(fc.stringMatching(/^[2-9]\d{2}[2-9]\d{6}$/), fc.string({ maxLength: 14 })), { maxLength: 3 }),
  acceptingPatients: fc.option(fc.constantFrom("newpt", "nopt", "existptonly"), { nil: null }),
  active: fc.boolean(),
  lastUpdated: fc.option(fc.date({ min: new Date("2019-01-01"), max: new Date("2026-12-01"), noInvalidDate: true }).map((d) => d.toISOString()), { nil: null }),
  locations: fc.constant([]),
});

const nppesArb: fc.Arbitrary<NppesLookup | null> = fc.oneof(
  fc.constant(null),
  fc.constant({ status: "not_found", provenance: { source: "t", url: "u", retrievedAt: "r", sha256: "h" } } as NppesLookup),
  fc.record({
    code: fc.constantFrom("2084P0800X", "103T00000X", "207Q00000X", "363A00000X", "363LP0808X"),
    phone: fc.stringMatching(/^[2-9]\d{2}[2-9]\d{6}$/),
  }).map(({ code, phone }) => ({
    status: "found",
    record: { number: "1", name: "ALEX DOE", credential: null, status: "A", lastUpdated: null, taxonomies: [{ code, desc: code, primary: true }], phones: [phone], addresses: [] },
    provenance: { source: "t", url: "u", retrievedAt: "r", sha256: "h" },
  }) as NppesLookup),
);

const run = (l: Listing, n: NppesLookup | null, excluded: boolean | null, share = 0) =>
  assess({ listing: l, nppes: n, excluded, phoneShareCount: () => share, directoryUrl: "https://example.test", now: new Date("2026-12-01") });

const levels: SignalLevel[] = ["ok", "info", "caution", "problem"];
const signalArb: fc.Arbitrary<Signal> = fc.record({
  id: fc.constantFrom<SignalId>("npi_check_digit", "nppes_status", "nppes_specialty", "phone_dialable", "phone_in_registry", "shared_phone", "record_age", "oig_exclusion", "accepting_patients"),
  level: fc.constantFrom(...levels),
  title: fc.string(),
  detail: fc.string(),
  sources: fc.constant([]),
});

describe("NPI check digit", () => {
  it("accepts every number built with the correct check digit", () => {
    fc.assert(fc.property(nine, (n) => isValidNpi(n + npiCheckDigit(n))));
  });
  it("rejects every single-digit change to the check digit", () => {
    fc.assert(fc.property(nine, fc.integer({ min: 1, max: 9 }), (n, delta) => !isValidNpi(n + ((npiCheckDigit(n) + delta) % 10))));
  });
  it("matches real registry NPIs", () => {
    for (const npi of ["1962507954", "1710975354", "1255626230", "1679243232"]) expect(isValidNpi(npi)).toBe(true);
  });
});

describe("Phone dialability", () => {
  it("every valid NANP number is dialable, with or without a leading 1 and punctuation", () => {
    fc.assert(fc.property(fc.stringMatching(/^[2-9]\d{2}[2-9]\d{6}$/).filter((d) => !(d[1] === "1" && d[2] === "1") && !/^(\d)\1{9}$/.test(d) && !/55501\d\d$/.test(d)), (d) => {
      const pretty = `1 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
      return checkUsPhone(d).dialable && checkUsPhone(pretty).dialable && checkUsPhone(pretty).digits === d;
    }));
  });
  it("any digit count other than 10 (after a leading 1) is never dialable", () => {
    fc.assert(fc.property(fc.stringMatching(/^\d{0,15}$/).filter((d) => d.length !== 10 && !(d.length === 11 && d[0] === "1")), (d) => !checkUsPhone(d).dialable));
  });
  it("catches the real UHC listing 1-702-591000", () => {
    expect(checkUsPhone("1-702-591000").dialable).toBe(false);
  });
});

describe("Assessment invariants", () => {
  it("adding any signal never makes the overall status less severe", () => {
    fc.assert(fc.property(fc.array(signalArb), signalArb, (s, extra) => overallRank(overall([...s, extra])) >= overallRank(overall(s))));
  });
  it("a registry phone mismatch alone never raises the status above clear", () => {
    fc.assert(fc.property(fc.string(), (t) => overall([{ id: "phone_in_registry", level: "info", title: t, detail: t, sources: [] }]) === "clear"));
  });
  it("phone_in_registry and shared_phone are only ever info level", () => {
    fc.assert(fc.property(listingArb, nppesArb, fc.option(fc.boolean(), { nil: null }), fc.nat(50), (l, n, ex, share) =>
      run(l, n, ex, share).filter((s) => s.id === "phone_in_registry" || s.id === "shared_phone").every((s) => s.level === "info")));
  });
  it("a dialable phone on the office location is never reported as missing", () => {
    const dial = fc.stringMatching(/^[2-9]\d{2}[2-9]\d{6}$/).filter((d) => !(d[1] === "1" && d[2] === "1") && !/^(\d){9}$/.test(d) && !/55501\d\d$/.test(d));
    fc.assert(fc.property(listingArb, dial, (l, p) => {
      const withLoc = { ...l, phones: [], locations: [{ id: "x", name: null, line: [], city: null, state: "CA", postalCode: null, phones: [p] }] };
      return !run(withLoc, null, null).some((s) => s.id === "phone_dialable" && s.level === "problem");
    }));
  });
  it("regression: San Diego listing d16-06893cbe with phones only on its location", () => {
    const l: Listing = { roleId: "d16-06893cbe54f4b0699fd6c910241d2617", practitionerRef: null, npi: null, practitionerName: null, specialties: ["2084P0800X"], phones: [], acceptingPatients: null, active: true, lastUpdated: null, locations: [{ id: "loc", name: null, line: [], city: "SAN DIEGO", state: "CA", postalCode: "92121", phones: ["8585348019", "6199935995", "8585348052"] }] };
    const s = run(l, null, null).find((x) => x.id === "phone_dialable");
    expect(s?.level).toBe("ok");
  });
  it("an OIG exclusion always yields contradicted", () => {
    fc.assert(fc.property(listingArb.filter((l) => !!l.npi), nppesArb, (l, n) => overall(run(l, n, true)) === "contradicted"));
  });
  it("every non-ok signal cites at least one source", () => {
    fc.assert(fc.property(listingArb, nppesArb, fc.option(fc.boolean(), { nil: null }), (l, n, ex) => run(l, n, ex).every((s) => s.level === "ok" || s.sources.length > 0)));
  });
  it("listing-level wording never accuses: no ghost, fake, fraud or switching advice", () => {
    fc.assert(fc.property(listingArb, nppesArb, fc.option(fc.boolean(), { nil: null }), fc.nat(50), (l, n, ex, share) => {
      const text = run(l, n, ex, share).map((s) => `${s.title} ${s.detail}`).join(" ");
      return !BANNED.test(text);
    }));
    const fixed = [...Object.values(OVERALL_COPY).flatMap((o) => [o.label, o.line]), ...CHECKLIST.map((c) => c.text)].join(" ");
    expect(BANNED.test(fixed)).toBe(false);
  });
});
