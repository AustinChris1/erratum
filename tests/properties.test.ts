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
  id: fc.constantFrom<SignalId>("npi_check_digit", "nppes_status", "nppes_unavailable", "nppes_specialty", "phone_dialable", "phone_in_registry", "shared_phone", "record_age", "oig_exclusion", "accepting_patients"),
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

import { filterListings } from "../src/core/store.ts";
import type { ListingLocation } from "../src/core/types.ts";

const statePool = ["CA", "NY", "TX", "ca", "Wa", "12", "", "ZZ"];
const postalArb = fc.oneof(
  fc.stringMatching(/^\d{5}$/),
  fc.stringMatching(/^\d{5}-\d{4}$/),
  fc.constantFrom("", "00000", "92A21", "9212", "123456789"),
  fc.option(fc.stringMatching(/^\d{5}$/), { nil: null }),
);

const locArb: fc.Arbitrary<ListingLocation> = fc.record({
  id: fc.uuid(),
  name: fc.constant(null),
  line: fc.constant([]),
  city: fc.oneof(fc.constantFrom("SAN DIEGO", "AUSTIN", "BUFFALO", "san diego", null), fc.string({ maxLength: 10 })),
  state: fc.constantFrom(...statePool),
  postalCode: postalArb,
  phones: fc.array(fc.stringMatching(/^[2-9]\d{2}[2-9]\d{6}$/), { maxLength: 2 }),
});

const searchListingArb: fc.Arbitrary<Listing> = fc.record({
  roleId: fc.uuid(),
  practitionerRef: fc.constant(null),
  npi: fc.constant(null),
  practitionerName: fc.record({
    family: fc.constantFrom("DOE", "RAO", null),
    given: fc.constant(["ALEX"]),
    text: fc.constant("ALEX DOE"),
  }),
  specialties: fc.constant(["2084P0800X"]),
  phones: fc.constant([]),
  acceptingPatients: fc.constant(null),
  active: fc.constant(true),
  lastUpdated: fc.constant(null),
  locations: fc.array(locArb, { maxLength: 4 }),
});

const zipArb = fc.option(fc.oneof(fc.stringMatching(/^\d{1,5}$/), fc.constantFrom("92121-4", " 92 ", "abc")), { nil: undefined });
const queryArb = fc.record({
  state: fc.oneof(fc.constantFrom(...statePool), fc.stringMatching(/^[A-Za-z]{2}$/)),
  zip: zipArb,
  city: fc.option(fc.oneof(fc.constantFrom("san diego", "AUSTIN", "ZZ"), fc.string({ maxLength: 8 })), { nil: undefined }),
  name: fc.option(fc.oneof(fc.constantFrom("doe", "ALEX", "ZZ"), fc.string({ maxLength: 8 })), { nil: undefined }),
});

const postalZip = (l: ListingLocation) => (l.postalCode ?? "").replace(/\D/g, "").slice(0, 5);

describe("Snapshot search filters", () => {
  it("never returns a listing without a location in the requested state, whatever the other filters. **Validates: Requirements 1.1**", () => {
    fc.assert(fc.property(fc.array(searchListingArb, { maxLength: 30 }), queryArb, (listings, q) => {
      const out = filterListings(listings, q);
      const want = (q.state ?? "").trim().toUpperCase();
      return out.every((l) => l.locations.some((x) => (x.state ?? "").trim().toUpperCase() === want));
    }));
  });

  it("every ZIP-filtered row has a location in the requested state whose postal code starts with the prefix. **Validates: Requirements 1.1, 1.2**", () => {
    fc.assert(fc.property(fc.array(searchListingArb, { maxLength: 30 }), queryArb, (listings, q) => {
      const zip = (q.zip ?? "").replace(/\D/g, "").slice(0, 5);
      const out = filterListings(listings, q);
      const want = (q.state ?? "").trim().toUpperCase();
      return out.every((l) => zip === "" || l.locations.some((x) => (x.state ?? "").trim().toUpperCase() === want && postalZip(x).startsWith(zip)));
    }));
  });

  it("a listing with all locations outside the requested state is never returned, even with no other filters", () => {
    const l: Listing = {
      roleId: "r", practitionerRef: null, npi: null,
      practitionerName: { family: "DOE", given: ["ALEX"], text: "ALEX DOE" },
      specialties: ["2084P0800X"], phones: [], acceptingPatients: null, active: true, lastUpdated: null,
      locations: [{ id: "x", name: null, line: [], city: "RENO", state: "NV", postalCode: "89501", phones: [] }],
    };
    expect(filterListings([l], { state: "CA" })).toHaveLength(0);
    expect(filterListings([l], { state: "NV" })).toHaveLength(1);
  });

  it("a ZIP prefix matches the first five postal digits only, never through the +4 suffix", () => {
    const l: Listing = {
      roleId: "r", practitionerRef: null, npi: null, practitionerName: null,
      specialties: ["2084P0800X"], phones: [], acceptingPatients: null, active: true, lastUpdated: null,
      locations: [{ id: "x", name: null, line: [], city: "SAN DIEGO", state: "CA", postalCode: "92121-1234", phones: [] }],
    };
    expect(filterListings([l], { state: "CA", zip: "92121" })).toHaveLength(1);
    expect(filterListings([l], { state: "CA", zip: "92120" })).toHaveLength(0);
    expect(filterListings([l], { state: "CA", zip: "92121-4" })).toHaveLength(1);
    expect(filterListings([l], { state: "CA", zip: "92" })).toHaveLength(1);
  });
});

// Simulated NPPES failure outcomes: network failure, non-200 status, malformed body.
const nppesErrorArb: fc.Arbitrary<NppesLookup> = fc
  .oneof(
    fc.constantFrom("fetch failed", "ENOTFOUND npiregistry.cms.hhs.gov", "This operation was aborted due to timeout"),
    fc.integer({ min: 400, max: 599 }).map((c) => `NPPES HTTP ${c}`),
    fc.constant("Unexpected token < in JSON at position 0"),
    fc.string({ minLength: 1, maxLength: 60 }),
  )
  .map((message) => ({ status: "error", message }) as NppesLookup);

describe("NPPES error handling", () => {
  it("a registry error produces no nppes_status problem and instead reports the registry as unavailable. **Validates: Requirements 2.4**", () => {
    fc.assert(
      fc.property(listingArb.filter((l) => !!l.npi && isValidNpi(l.npi as string)), nppesErrorArb, (l, e) => {
        const signals = run(l, e, null);
        const registryIds = new Set(["nppes_status", "nppes_specialty", "phone_in_registry"]);
        if (signals.some((s) => registryIds.has(s.id))) return false;
        const un = signals.filter((s) => s.id === "nppes_unavailable");
        if (un.length !== 1) return false;
        if (un[0].level !== "info" || un[0].sources.length === 0) return false;
        return !/no active record|deactivated/i.test(un[0].detail);
      }),
    );
  });

  it("each real failure mode (network, HTTP 503, malformed body) yields the unavailable signal, not a problem", () => {
    const l: Listing = {
      roleId: "r", practitionerRef: null, npi: "1962507954",
      practitionerName: { family: "DOE", given: ["ALEX"], text: "ALEX DOE" },
      specialties: ["2084P0800X"], phones: ["6195551234"], acceptingPatients: null, active: true, lastUpdated: null,
      locations: [{ id: "x", name: null, line: [], city: "SAN DIEGO", state: "CA", postalCode: "92121", phones: [] }],
    };
    for (const message of ["fetch failed", "NPPES HTTP 503", "Unexpected token < in JSON at position 0"]) {
      const signals = run(l, { status: "error", message }, null);
      expect(signals.some((s) => s.id === "nppes_status")).toBe(false);
      const un = signals.find((s) => s.id === "nppes_unavailable");
      expect(un?.level).toBe("info");
      expect(un?.sources.length ?? 0).toBeGreaterThan(0);
    }
  });

  it("an unreachable registry leaves the overall status driven only by the remaining signals", () => {
    fc.assert(
      fc.property(listingArb.filter((l) => !!l.npi && isValidNpi(l.npi as string)), nppesErrorArb, (l, e) => {
        const withErr = run(l, e, null);
        const without = run(l, null, null);
        return overallRank(overall(withErr)) >= overallRank(overall(without));
      }),
    );
  });

  it("a reachable registry with an empty result is still a not_found problem, never conflated with an error", () => {
    fc.assert(
      fc.property(listingArb.filter((l) => !!l.npi && isValidNpi(l.npi as string)), (l) => {
        const signals = run(l, { status: "not_found", provenance: { source: "t", url: "u", retrievedAt: "r", sha256: "h" } }, null);
        const st = signals.find((s) => s.id === "nppes_status");
        expect(st?.level).toBe("problem");
        expect(signals.some((s) => s.id === "nppes_unavailable")).toBe(false);
      }),
    );
  });
});
