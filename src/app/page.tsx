import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { Hero } from "@/components/landing/Hero";
import { LampChart } from "@/components/landing/LampChart";
import { ErratumScene, type SceneExample } from "@/components/landing/ErratumScene";
import { StepsDemo } from "@/components/landing/StepsDemo";
import { Timeline } from "@/components/landing/Timeline";
import { FileBars } from "@/components/landing/FileBars";
import type { DemoRow } from "@/components/landing/DirectoryDemo";
import { pct, loadStudy } from "@/core/study.ts";
import { findInSnapshots } from "@/core/store.ts";
import { checkUsPhone } from "@/core/phone.ts";
import operators from "../../public/images/operators-1907.webp";

const JAMA = "https://jamanetwork.com/journals/jama-health-forum/fullarticle/2855163";
const H2 = "font-serif text-[clamp(2.4rem,4.5vw,3.8rem)] leading-[1.02] tracking-[-0.02em] text-balance";

const where = (roleId?: string) => {
  const loc = roleId ? findInSnapshots("cigna", roleId)?.listing.locations[0] : null;
  return loc ? `${(loc.city ?? "").replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase())}, ${loc.state}` : "location on file";
};

function demoRows(): DemoRow[] {
  const s = loadStudy();
  if (!s) return [];
  const e = s.examples;
  const rows: DemoRow[] = [];
  if (e.noDialablePhone) rows.push({ label: `Listing in ${where(e.noDialablePhone.roleId)}`, sub: (e.noDialablePhone.phones as string[])[0] ? `phone "${(e.noDialablePhone.phones as string[])[0]}"` : "no phone number in the record", finding: (e.noDialablePhone.phones as string[]).length ? "No listed number can be dialed" : "No phone number listed", level: "problem" });
  if (e.nonMentalHealth) rows.push({ label: `Listing in ${where(e.nonMentalHealth.roleId)}`, sub: `registry: ${e.nonMentalHealth.primaryTaxonomy}`, finding: "Registry specialty differs", level: "caution" });
  if (e.old) rows.push({ label: `Listing in ${where(e.old.roleId)}`, sub: `record changed ${String(e.old.lastUpdated).slice(0, 10)}`, finding: `${e.old.days} days since change`, level: "caution" });
  const line = s.topSharedLines[0];
  if (line) rows.push({ label: "Many listings, one number", sub: checkUsPhone(line.phone).display, finding: `Shared by ${line.clinicians} clinicians`, level: "info" });
  if (e.notFound) rows.push({ label: `Listing in ${where(e.notFound.roleId)}`, sub: `NPI ${e.notFound.npi}`, finding: "No active registry record", level: "problem" });
  return rows;
}

function sceneExample(): SceneExample | null {
  const e = loadStudy()?.examples.noDialablePhone ?? null;
  if (!e) return null;
  const phones = e.phones as string[];
  const reasons = (e.reasons as (string | null)[]).filter(Boolean);
  return { place: where(e.roleId), specialty: "Psychiatry", phone: phones[0] ? `listed phone "${phones[0]}"` : "no phone number in the record", finding: phones.length ? "No listed number can be dialed" : "No phone number listed", detail: reasons[0] ?? "The directory record has no phone number to call." };
}

export default function Home() {
  const s = loadStudy();
  return (
    <>
      <Hero rows={demoRows()} />

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
        <div>
          <h2 className={H2}>Out of every hundred calls, about twelve end in an appointment.</h2>
          <p className="mt-5 max-w-md text-ink-2">Researchers placed 5,822 calls to psychiatrists and psychologists listed in commercial insurance directories across five states. 12.4% booked a visit. Among calls that reached an outcome, 55.6% hit a directory error.</p>
          <a href={JAMA} className="mt-5 inline-flex items-center gap-1.5 text-sm underline decoration-rule hover:decoration-ink">JAMA Health Forum, October 2026 <ArrowRight size={14} /></a>
        </div>
        <LampChart lit={12.4} />
      </section>

      <ErratumScene example={sceneExample()} />

      <section className="mx-auto max-w-6xl px-6 py-24">
        <h2 className={H2}>Three steps. Every claim has a source.</h2>
        <StepsDemo />
      </section>

      {s && (
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <h2 className={H2}>What Cigna&apos;s public file shows</h2>
          <p className="mt-4 max-w-2xl text-ink-2">{s.counts.listings.toLocaleString()} psychiatry listings ({s.counts.uniqueNpis.toLocaleString()} clinicians), {s.snapshot.complete ? "crawled" : `the first ${s.snapshot.pageCount} pages of a crawl still running on`} {new Date(s.snapshot.finishedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}. These describe directory records, not clinicians.</p>
          <FileBars
            rows={[
              { label: "Listing says the office accepts new patients", value: pct(s.counts.acceptingNew, s.counts.listings), note: "the directory's own claim, beside 12.4% of calls that booked" },
              { label: "Record unchanged for more than a year", value: pct(s.counts.olderThan365, s.counts.listings), note: `${s.counts.olderThan365.toLocaleString()} listings` },
              { label: "Number shared by 10 or more clinicians", value: pct(s.counts.onSharedLine10, s.counts.listings), note: s.topSharedLines[0] ? `one number is listed for ${s.topSharedLines[0].clinicians.toLocaleString()} psychiatrists` : "central scheduling lines" },
              { label: "Registered outside mental health", value: pct(s.sample.nonMentalHealth, s.sample.size), note: `seeded sample of ${s.sample.size} NPIs` },
              { label: "No listed number can be dialed", value: pct(s.counts.noDialablePhone, s.counts.listings), note: `${s.counts.noDialablePhone.toLocaleString()} listings` },
            ]}
          />
          {s.counts.leieMatches > 0 && <p className="mt-6 max-w-2xl text-ink-2"><span className="font-serif text-2xl text-ink">{s.counts.leieMatches}</span> listings carry an NPI that appears on the HHS OIG exclusion list of providers barred from federal health programs. Erratum flags this on the listing and links to the official search.</p>}
          <Link href="/method" className="mt-6 inline-flex items-center gap-1.5 text-sm underline decoration-rule hover:decoration-ink">Query, hashes and raw sample rows <ArrowRight size={14} /></Link>
        </section>
      )}

      <section className="border-y border-rule bg-paper-2">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className={H2}>Where this fits</h2>
          <ul className="mt-8 space-y-3 md:hidden">
            {[
              { name: "Ghost Network Watch", does: "Grades a whole plan by county from the insurer's file." },
              { name: "AINPI (FHIR IQ)", does: "Audits the CMS National Provider Directory for directory professionals." },
              { name: "Erratum", does: "Checks one listing for a patient and hands over an evidence packet.", us: true },
            ].map((r) => (
              <li key={r.name} className={`rounded-xl px-4 py-3 ${r.us ? "bg-card" : ""}`}>
                <p className={r.us ? "font-serif text-2xl" : "text-lg"}>{r.name}</p>
                <p className="text-sm text-ink-2">{r.does}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[40rem] text-left">
              <thead>
                <tr className="border-b border-ink/30 text-sm text-ink-2">
                  <th className="py-3 pr-4 font-normal"><span className="sr-only">Tool</span></th>
                  {["Grades a whole plan", "Audits the federal directory", "Checks one listing for a patient", "Evidence packet"].map((h) => <th key={h} className="px-3 py-3 font-normal">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {[
                  { name: "Ghost Network Watch", v: [true, false, false, false], us: false },
                  { name: "AINPI (FHIR IQ)", v: [false, true, false, false], us: false },
                  { name: "Erratum", v: [false, false, true, true], us: true },
                ].map((r) => (
                  <tr key={r.name} className={r.us ? "bg-card" : ""}>
                    <td className={`py-4 pl-3 pr-4 ${r.us ? "font-serif text-2xl" : "text-lg"}`}>{r.name}</td>
                    {r.v.map((x, i) => <td key={i} className="px-3 py-4">{x ? <Check size={20} className={r.us ? "text-accent" : "text-ink"} aria-label="yes" /> : <Minus size={18} className="text-ink-2/40" aria-label="no" />}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-24">
        <h2 className={H2}>The fix is scheduled. The appointment isn&apos;t.</h2>
        <Timeline />
        <p className="mt-8 text-sm text-ink-2">Dates from CMS-4214-P, <a className="underline decoration-rule" href="https://www.govinfo.gov/content/pkg/FR-2026-10-20/html/2026-21420.htm">Federal Register, October 20, 2026</a>.</p>
      </section>

      <section className="mx-auto max-w-6xl px-6">
        <div className="relative overflow-hidden rounded-2xl bg-[#15171a] text-[#ebe7de]">
          <Image src={operators} alt="Two telephone operators at King Street Station, Seattle, 1907" placeholder="blur" sizes="100vw" className="absolute inset-0 h-full w-full object-cover opacity-35 grayscale" />
          <div className="relative grid gap-6 p-10 sm:p-16 md:grid-cols-[1.4fr_1fr] md:items-end">
            <h2 className="font-serif text-[clamp(2.4rem,5vw,4.2rem)] leading-none tracking-[-0.02em]">Pick a state. Open a listing. Keep the slip.</h2>
            <Link href="/check" className="group inline-flex items-center justify-center gap-2 justify-self-start rounded-full bg-[#ebe7de] px-6 py-3.5 text-[#15171a] transition-transform active:scale-[0.97] md:justify-self-end">
              Check a listing <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <p className="relative px-10 pb-5 text-[11px] text-[#ebe7de]/60 sm:px-16">King Street Station, Seattle, 1907. Public domain</p>
        </div>
      </section>
    </>
  );
}
