import { loadStudy, pct } from "@/core/study.ts";
import { leie, manifest } from "@/core/store.ts";

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <tr className="align-top"><td className="py-2 pr-4 text-ink-2">{k}</td><td className="py-2 font-mono text-sm">{v}</td></tr>
);

export default function Method() {
  const s = loadStudy();
  const m = manifest("cigna", "psychiatry");
  const m2 = manifest("cigna", "psychology");
  const ex = leie();
  return (
    <div className="mx-auto max-w-4xl px-6 pt-12">
      <h1 className="font-serif text-5xl tracking-tight">Method</h1>
      <p className="mt-3 text-ink-2">Every number on this site comes from a public source, a query you can rerun, and a file in the repository.</p>

      <h2 className="mt-10 font-serif text-3xl">Sources</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-2">
        <li><span className="text-ink">Cigna provider directory</span>, the public FHIR R4 Da Vinci PDex Plan-Net API that CMS interoperability rules require. No key needed.</li>
        <li><span className="text-ink">CMS NPPES NPI Registry API v2.1.</span> Returns active NPIs only, so an empty result usually means a deactivated NPI.</li>
        <li><span className="text-ink">HHS OIG LEIE</span> exclusion list, reduced to NPIs by <code className="font-mono text-sm">pnpm leie</code>.{ex && ` ${ex.meta.npiCount.toLocaleString()} NPIs, retrieved ${ex.meta.retrievedAt}.`}</li>
      </ul>

      <h2 className="mt-10 font-serif text-3xl">Snapshots</h2>
      <table className="mt-3 w-full text-left"><tbody className="divide-y divide-rule">
        {[m, m2].filter(Boolean).map((x) => (
          <Row key={x!.taxonomy} k={x!.taxonomy === "2084P0800X" ? "Psychiatry" : "Psychologist"} v={<><span className="break-all">{x!.query}</span><br />{x!.listingCount.toLocaleString()} listings, {x!.pageCount} pages, {x!.complete ? "complete" : "partial"}, finished {x!.finishedAt}</>} />
        ))}
      </tbody></table>
      <p className="mt-2 text-sm text-ink-2">Each page&apos;s URL, HTTP status, retrieval time and SHA-256 are in <code className="break-all font-mono">data/snapshots/cigna/&lt;taxonomy&gt;/&lt;date&gt;/manifest.json</code>.</p>

      {s && (
        <>
          <h2 className="mt-10 font-serif text-3xl">Scan of the psychiatry snapshot</h2>
          <p className="mt-2 text-sm text-ink-2">Run with <code className="font-mono">node scripts/study.mjs 2084P0800X</code> at {s.ranAt}. Counts are over listing records; one clinician can have several.</p>
          <table className="mt-3 w-full text-left"><tbody className="divide-y divide-rule">
            <Row k="Listings / unique NPIs" v={`${s.counts.listings.toLocaleString()} / ${s.counts.uniqueNpis.toLocaleString()}`} />
            <Row k="NPI fails check digit" v={`${s.counts.badCheckDigit} (${pct(s.counts.badCheckDigit, s.counts.listings)}%)`} />
            <Row k="No dialable phone (clinician or office record)" v={`${s.counts.noDialablePhone} (${pct(s.counts.noDialablePhone, s.counts.listings)}%)`} />
            <Row k="Record unchanged > 90 days" v={`${s.counts.olderThan90.toLocaleString()} (${pct(s.counts.olderThan90, s.counts.listings)}%)`} />
            <Row k="Record unchanged > 365 days" v={`${s.counts.olderThan365.toLocaleString()} (${pct(s.counts.olderThan365, s.counts.listings)}%)`} />
            <Row k="Number shared by 10+ clinicians" v={`${s.counts.onSharedLine10.toLocaleString()} (${pct(s.counts.onSharedLine10, s.counts.listings)}%)`} />
            <Row k="NPI on OIG LEIE (listings / clinicians)" v={`${s.counts.leieMatches} / ${s.counts.leieUniqueNpis ?? "?"}`} />
            <Row k="Claims accepting new patients" v={`${s.counts.acceptingNew.toLocaleString()} (${pct(s.counts.acceptingNew, s.counts.listings)}%)`} />
          </tbody></table>
          <p className="mt-3 text-sm text-ink-2">A record timestamp is not a verification date. Plans can verify a listing without changing it, so record age is a reason to call, not a finding about the plan.</p>

          <h3 className="mt-8 font-serif text-2xl">Registry sample</h3>
          <p className="mt-2 text-sm text-ink-2">{s.sample.size} unique NPIs, chosen by {s.sample.seed}. Raw rows with retrieval times and hashes: <code className="break-all font-mono">data/study/2084P0800X-nppes-sample.json</code>.</p>
          <table className="mt-3 w-full text-left"><tbody className="divide-y divide-rule">
            <Row k="Registry specialty matches psychiatry" v={`${s.sample.specialtyMatch} (${pct(s.sample.specialtyMatch, s.sample.size)}%)`} />
            <Row k="Other mental health profession" v={`${s.sample.otherMentalHealth} (${pct(s.sample.otherMentalHealth, s.sample.size)}%)`} />
            <Row k="Registered outside mental health" v={`${s.sample.nonMentalHealth} (${pct(s.sample.nonMentalHealth, s.sample.size)}%)`} />
            <Row k="  of which physicians in another specialty" v={`${s.sample.nonMentalHealthPhysician ?? 0} (${pct(s.sample.nonMentalHealthPhysician ?? 0, s.sample.size)}%), the rest PAs and NPs`} />
            <Row k="No active registry record" v={s.sample.notFoundActive} />
            <Row k="Registry errors (excluded)" v={s.sample.errors} />
          </tbody></table>
        </>
      )}

      <h2 className="mt-10 font-serif text-3xl">Limits</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink-2">
        <li>One insurer, two specialties. A snapshot is a point in time; the listing page re-fetches live.</li>
        <li>Phone checks test numbering rules, not whether a line is connected.</li>
        <li>Registry data is self-reported by clinicians and can be stale. A mismatch is a reason to ask, not proof.</li>
        <li>This is not legal advice and makes no claim about any clinician&apos;s conduct.</li>
      </ul>
    </div>
  );
}
