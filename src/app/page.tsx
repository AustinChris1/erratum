import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CountUp } from "@/components/landing/CountUp";
import { DirectoryDemo, type DemoRow } from "@/components/landing/DirectoryDemo";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { pct, loadStudy } from "@/core/study.ts";
import { findInSnapshots } from "@/core/store.ts";
import { checkUsPhone } from "@/core/phone.ts";

const JAMA = "https://jamanetwork.com/journals/jama-health-forum/fullarticle/2855163";
const FR = "https://www.govinfo.gov/content/pkg/FR-2026-10-20/html/2026-21420.htm";

function demoRows(): DemoRow[] {
  const s = loadStudy();
  if (!s) return [];
  const where = (roleId?: string) => {
    const hit = roleId ? findInSnapshots("cigna", roleId) : null;
    const loc = hit?.listing.locations[0];
    return loc ? `${loc.city}, ${loc.state}` : "location on file";
  };
  const rows: DemoRow[] = [];
  const e = s.examples;
  if (e.noDialablePhone) rows.push({ label: `Listing in ${where(e.noDialablePhone.roleId)}`, sub: `phone "${(e.noDialablePhone.phones as string[])[0] ?? ""}"`, finding: "No listed number can be dialed", level: "problem" });
  if (e.nonMentalHealth) rows.push({ label: `Listing in ${where(e.nonMentalHealth.roleId)}`, sub: `registry: ${e.nonMentalHealth.primaryTaxonomy}`, finding: "Registry specialty differs", level: "caution" });
  if (e.old) rows.push({ label: `Listing in ${where(e.old.roleId)}`, sub: `record changed ${String(e.old.lastUpdated).slice(0, 10)}`, finding: `${e.old.days} days since change`, level: "caution" });
  const line = s.topSharedLines[0];
  if (line) rows.push({ label: "Many listings, one number", sub: checkUsPhone(line.phone).display, finding: `Shared by ${line.clinicians} clinicians`, level: "info" });
  if (e.notFound) rows.push({ label: `Listing in ${where(e.notFound.roleId)}`, sub: `NPI ${e.notFound.npi}`, finding: "No active registry record", level: "problem" });
  return rows;
}

export default function Home() {
  const s = loadStudy();
  const rows = demoRows();
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-16 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">For ghost networks in health insurance</p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.98] tracking-tight sm:text-7xl">Your plan lists them. Can you reach them?</h1>
          <p className="mt-6 max-w-xl text-lg text-ink-2">Erratum checks one listing from your insurer&apos;s directory against federal records and hands you an evidence packet for your plan or your state regulator.</p>
          <p className="mt-3 max-w-xl text-sm text-ink-2"><span className="font-serif text-base italic text-ink">erratum</span> (eh-RAH-tum): the note that a published line is wrong. This is that note for one listing.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/check" className="group inline-flex items-center gap-2 rounded-md bg-ink px-5 py-3 text-paper transition-transform active:scale-[0.98]">Check a listing <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" /></Link>
            <Link href="/method" className="inline-flex items-center rounded-md border border-rule px-5 py-3 hover:border-ink-2">How we check</Link>
          </div>
        </div>
        {rows.length > 0 && <DirectoryDemo rows={rows} />}
      </section>

      <section className="border-y border-rule bg-paper-2">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-3">
          <div><p className="font-serif text-6xl"><CountUp to={5822} /></p><p className="mt-1 text-ink-2">secret shopper calls to psychiatrists and psychologists in commercial directories, five states</p></div>
          <div><p className="font-serif text-6xl"><CountUp to={12.4} decimals={1} suffix="%" /></p><p className="mt-1 text-ink-2">of calls produced an appointment</p></div>
          <div><p className="font-serif text-6xl"><CountUp to={55.6} decimals={1} suffix="%" /></p><p className="mt-1 text-ink-2">of evaluable calls hit a directory error</p></div>
          <p className="text-xs text-ink-2 sm:col-span-3">JAMA Health Forum, October 2026. <a className="underline decoration-rule underline-offset-2" href={JAMA}>Mental Health Ghost Networks in Commercial Insurance Plans</a></p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-serif text-5xl tracking-tight">Three steps, every one sourced</h2>
        <HowItWorks />
      </section>

      {s && (
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <h2 className="font-serif text-5xl tracking-tight">What the public file shows</h2>
          <p className="mt-3 max-w-2xl text-ink-2">Cigna psychiatry listings, crawled {new Date(s.snapshot.finishedAt).toLocaleDateString()}. These describe directory records, not clinicians.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: s.counts.listings, label: "listings in the snapshot", fmt: "n" },
              { n: pct(s.counts.olderThan365, s.counts.listings), label: "of records unchanged for over a year", fmt: "%" },
              { n: pct(s.counts.onSharedLine10, s.counts.listings), label: "list a number shared by 10 or more clinicians", fmt: "%" },
              { n: pct(s.sample.nonMentalHealth, s.sample.size), label: `of a seeded sample of ${s.sample.size} NPIs are registered outside mental health`, fmt: "%" },
            ].map((x) => (
              <div key={x.label} className="rounded-xl border border-rule bg-card p-5">
                <p className="font-serif text-5xl">{x.fmt === "%" ? <CountUp to={x.n} decimals={1} suffix="%" /> : <CountUp to={x.n} />}</p>
                <p className="mt-2 text-sm text-ink-2">{x.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm"><Link href="/method" className="underline decoration-rule underline-offset-2">Method, query, hashes and raw sample rows</Link></p>
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-10 px-6 pb-8 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-4xl tracking-tight">Where this fits</h2>
          <ul className="mt-4 space-y-3 text-ink-2">
            <li><span className="text-ink">Ghost Network Watch</span> grades plans by county from insurer files. It makes no claim about an individual listing.</li>
            <li><span className="text-ink">AINPI</span> audits the CMS National Provider Directory for people who work on directories.</li>
            <li><span className="text-ink">Erratum</span> is the patient path: one listing, its sources, and a packet.</li>
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-4xl tracking-tight">Why now</h2>
          <p className="mt-4 text-ink-2">CMS proposed rule CMS-4214-P starts 90-day directory verification for Medicare Advantage in contract year 2028, and public accuracy scores in contract year 2029. <a className="underline decoration-rule underline-offset-2" href={FR}>Federal Register, Oct 20, 2026</a>.</p>
          <p className="mt-3 text-ink">The packet is for the person who needs an appointment this week.</p>
        </div>
      </section>
    </>
  );
}
