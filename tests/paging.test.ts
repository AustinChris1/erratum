import fc from "fast-check";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { crawlComplete, decidePaging, pageOffset } from "../src/core/paging.ts";
import { PAYERS, PAYER_KEYS, type PayerKey } from "../src/core/sources.ts";
import { normalizeRole, roleUrl } from "../src/core/sources.ts";
import type { Listing } from "../src/core/types.ts";

const payerArb = fc.constantFrom(...PAYER_KEYS);
const statusArb = fc.integer({ min: 400, max: 599 });
const offsetArb = fc.integer({ min: 0, max: 10_000 });

// **Validates: Requirements 1.1, 2.1**
describe("paging stop rule", () => {
  it("never truncates a page that was fetched successfully, for any payer and offset", () => {
    fc.assert(fc.property(payerArb, offsetArb, fc.integer({ min: 200, max: 299 }), (payer, offset, status) => {
      expect(decidePaging(payer, offset, { ok: true, status }).action).toBe("keep");
    }));
  });

  it("truncates the UnitedHealthcare crawl on any 5xx past the first page, recording status and offset", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 10_000 }), fc.integer({ min: 500, max: 599 }), (offset, status) => {
      const d = decidePaging("uhc", offset, { ok: false, status });
      expect(d.action).toBe("stop_truncated");
      if (d.action === "stop_truncated") {
        expect(d.truncation.status).toBe(status);
        expect(d.truncation.offset).toBe(offset);
        expect(crawlComplete(false, d.truncation)).toBe(false);
      }
    }));
  });

  it("never truncates a payer whose directory has no known paging limit, whatever the offset or status", () => {
    const unlimited = PAYER_KEYS.filter((k) => PAYERS[k].offsetLimit === null);
    fc.assert(fc.property(fc.constantFrom(...(unlimited.length ? unlimited : (["cigna"] as PayerKey[]))), offsetArb, statusArb, (payer, offset, status) => {
      const d = decidePaging(payer, offset, { ok: false, status });
      expect(d.action).toBe("retry");
    }));
  });

  it("a crawl with any truncation is never complete, a finished crawl without one is", () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.option(fc.record({ status: fc.integer({ min: 500, max: 599 }), offset: fc.integer({ min: 1, max: 5000 }), reason: fc.string() }), { nil: null }),
        (done, truncation) => {
          expect(crawlComplete(done, truncation)).toBe(done && truncation === null);
        },
      ),
    );
  });

  it("reads the offset out of any FHIR paging URL and treats the initial query as offset 0", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 10_000 }), (n) => {
      expect(pageOffset(`https://x.test/R4?_getpages=abc&_getpagesoffset=${n}&_count=50`)).toBe(n);
      expect(pageOffset(`https://x.test/R4?specialty=2084P0800X&_count=50`)).toBe(0);
    }));
  });
});

// **Validates: Requirements 1.1, 2.1**
describe("UnitedHealthcare Plan-Net mapping", () => {
  const bundle = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "uhc-role.json"), "utf8"));

  it("maps a live UnitedHealthcare PractitionerRole bundle to the Listing model used by search and check", () => {
    const prac = new Map<string, any>();
    const locs = new Map<string, any>();
    const orgs = new Map<string, any>();
    let role: any = null;
    for (const e of bundle.entry ?? []) {
      const r = e.resource;
      if (r.resourceType === "PractitionerRole") role = r;
      else if (r.resourceType === "Practitioner") prac.set(r.id, r);
      else if (r.resourceType === "Location") locs.set(r.id, r);
      else if (r.resourceType === "Organization") orgs.set(r.id, r);
    }
    const l: Listing = normalizeRole(role, prac, locs, orgs);
    expect(l.roleId).toBe("PXRDD0ceGVg754YTWBXF7GQFTi934hE0vOcJHDGRVHh");
    expect(l.npi).toBe("1346311354");
    expect(l.practitionerName?.family).toBe("Cade");
    expect(l.specialties).toContain("2084P0800X");
    expect(l.acceptingPatients).toBe("newpt");
    expect(l.locations.length).toBeGreaterThan(0);
    expect(l.locations[0].state).toBe("NV");
    expect(l.networks?.length).toBeGreaterThan(0);
  });

  it("builds the live re-fetch URL against the UnitedHealthcare base", () => {
    expect(roleUrl("uhc", "x").startsWith("https://flex.optum.com/fhirpublic/R4/PractitionerRole?")).toBe(true);
  });
});
