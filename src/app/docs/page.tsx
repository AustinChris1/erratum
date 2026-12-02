import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Baby, Bot, Briefcase, Building2, ClipboardList, FileSearch, GraduationCap, HandHeart, Landmark, Newspaper, PhoneOff, ReceiptText, Stethoscope } from "lucide-react";
import { DocsNav, type DocsSection } from "@/components/docs/DocsNav";
import { leie, manifest } from "@/core/store.ts";
import { loadStudy } from "@/core/study.ts";

export const metadata: Metadata = {
  title: "Docs: Erratum",
  description: "How to check an insurance directory listing with Erratum, read the results, keep the evidence, and use the MCP server.",
};

const SECTIONS: DocsSection[] = [
  { id: "overview", label: "Overview", group: "Getting started" },
  { id: "quick-start", label: "Quick start", group: "Getting started" },
  { id: "results", label: "Reading the results", group: "Using Erratum" },
  { id: "packet", label: "The evidence packet", group: "Using Erratum" },
  { id: "use-cases", label: "Use cases", group: "Using Erratum" },
  { id: "data", label: "Data sources", group: "Reference" },
  { id: "privacy", label: "Privacy and recording mode", group: "Reference" },
  { id: "mcp", label: "MCP server", group: "Developers" },
  { id: "self-host", label: "Run it yourself", group: "Developers" },
  { id: "limits", label: "Limits", group: "Reference" },
  { id: "faq", label: "FAQ", group: "Reference" },
];

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="group scroll-mt-24 border-t border-rule pt-12 font-serif text-[2.4rem] leading-tight tracking-[-0.02em]">
      <a href={`#${id}`} className="no-underline">{children}<span className="ml-2 text-ink-2/0 transition-colors group-hover:text-ink-2/60">#</span></a>
    </h2>
  );
}

function Code({ children, label }: { children: string; label?: string }) {
  return (
    <figure className="my-5 overflow-hidden rounded-xl border border-rule bg-[#15171a]">
      {label && <figcaption className="border-b border-white/10 px-4 py-2 font-mono text-[11px] text-[#a6a39b]">{label}</figcaption>}
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#ebe7de]"><code>{children}</code></pre>
    </figure>
  );
}

function Note({ tone = "info", children }: { tone?: "info" | "caution"; children: React.ReactNode }) {
  return <div className={`my-5 rounded-xl px-5 py-4 text-[15px] ${tone === "caution" ? "bg-caution/10 text-ink" : "bg-paper-2 text-ink"}`}>{children}</div>;
}

const LEVELS = [
  { name: "Conflict", cls: "text-problem", body: "A federal record or the directory's own data contradicts the listing. Example: the NPI has no active registry record, or no phone number exists on any record." },
  { name: "Confirm", cls: "text-caution", body: "Something worth a phone call before you rely on the listing. Example: the record has not changed in over a year, or the registry lists a different specialty." },
  { name: "Note", cls: "text-info", body: "Context that helps you call. Example: a number shared by many clinicians, which usually means a central scheduling line." },
  { name: "Matches", cls: "text-ok", body: "A check passed. Example: the NPI is valid and active, the specialty matches." },
];

const CHECKS = [
  ["NPI check digit", "The NPI on the listing passes the federal Luhn check (prefix 80840).", "Directory record"],
  ["Registry status", "The NPI has an active record in the CMS NPI Registry. The API returns active NPIs only.", "NPPES API v2.1"],
  ["Registry specialty", "The registry taxonomy matches the listed specialty, is another mental health profession, or is outside mental health.", "NPPES API v2.1"],
  ["Phone numbers", "Every number on the clinician record and the office location record is tested against US numbering rules.", "Directory record"],
  ["Registry phone", "Whether the listed phone also appears in the registry. Registry phones are self-reported, so this is only a note.", "NPPES API v2.1"],
  ["Shared line", "A number listed for 10 or more clinicians in the state, usually a central scheduling line.", "Snapshot"],
  ["Record age", "Days since the directory record last changed. A note after 90 days, a caution after 365.", "Directory record"],
  ["Exclusion list", "Whether the NPI appears on the HHS OIG List of Excluded Individuals and Entities.", "OIG LEIE"],
  ["New patients", "What the directory claims about accepting new patients, shown as the insurer's claim.", "Directory record"],
];

const USE_CASES = [
  { icon: Stethoscope, title: "Check a psychiatrist before you call", body: "You found a name in your plan's directory. Open the listing first: if the registry has no active record or there is no working number, you skip a wasted afternoon." },
  { icon: PhoneOff, title: "Document a week of calls that went nowhere", body: "Print the packet, fill in the call log by hand, and you have a dated record to send your plan when you ask it to name an in-network clinician who is taking patients." },
  { icon: ReceiptText, title: "Back up a billing dispute", body: "If you saw a clinician because the directory said in-network and they were not, the No Surprises Act limits you to in-network cost sharing. The packet records what the directory published and when." },
  { icon: Baby, title: "Find care for a child or a parent", body: "Caregivers often call on someone else's behalf. The listing page gives a four-question call script and shows which Cigna networks the listing is in, so you ask the right questions once." },
  { icon: GraduationCap, title: "Choose where to start in a new city", body: "Students and people who just moved can compare a ZIP code's listings, see which records are stale, and call the ones with current records and direct lines first." },
  { icon: HandHeart, title: "Patient navigators and social workers", body: "People who help many patients find care can check a listing in seconds and hand the patient a printed packet instead of a list of numbers that may not work." },
  { icon: Landmark, title: "State insurance complaint teams", body: "A complaint that arrives with the directory row, the registry result, retrieval times and SHA-256 hashes is easier to verify than a description of phone calls." },
  { icon: Newspaper, title: "Journalists and researchers", body: "The snapshot manifest records every page's URL, time and hash, and the study script draws a seeded sample anyone can rerun. Findings can be reproduced, not just quoted." },
  { icon: Briefcase, title: "Employers who buy a health plan", body: "Benefits teams can spot-check the mental health network their employees are paying for, in the ZIP codes where those employees live." },
  { icon: Building2, title: "Practices checking their own listing", body: "A clinic can confirm its directory entry carries the right specialty and a phone number that rings, before patients find out it does not." },
  { icon: Bot, title: "AI agents and developer tools", body: "The same checks run as an MCP server, so an agent in Kiro, Claude or any MCP client can search listings, check one, and build a packet." },
];

const FAQ = [
  ["Does Erratum call the office for me?", "No. It never places calls. It tells you what the public records say, and gives you a script and a call log for your own calls."],
  ["Does a clean result mean I will get an appointment?", "No. It means public records agree with the listing. They cannot tell you whether the office answers or has openings."],
  ["Is a conflict an accusation against the clinician?", "No. Every finding describes the directory record. Records go stale, numbers move, and NPIs get deactivated for ordinary reasons."],
  ["Why only Cigna?", "Cigna's public Plan-Net directory pages through the whole file. UnitedHealthcare's public directory stops paging after about 150 records, so a crawl would hold only a few dozen psychiatrists. The adapter exists and switches on if a fuller source appears."],
  ["How current is the data?", "Search runs on a dated snapshot shown under the search form. The listing you open is fetched again live, and the packet records the exact retrieval times."],
  ["Is this legal advice?", "No. The checklist states what the No Surprises Act directory rule covers and does not cover, and points you to your state insurance department."],
  ["Do I need an account?", "No. There are no accounts, nothing you type is stored, and the packet exists only on your screen and in what you print or download."],
];

export default function Docs() {
  const psych = manifest("cigna", "psychiatry");
  const psychol = manifest("cigna", "psychology");
  const ex = leie();
  const s = loadStudy();
  const n = (x?: number) => (x ?? 0).toLocaleString();
  const date = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "unknown");

  return (
    <div className="mx-auto max-w-6xl px-6 pt-10">
      <div className="grid gap-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-10">
            <DocsNav sections={SECTIONS} />
          </div>
        </aside>

        <article className="min-w-0 max-w-3xl pb-10 text-[16.5px] leading-[1.7] [&_p]:my-4 [&_p]:text-ink-2">
          <p className="!my-0 text-sm text-ink-2">Documentation</p>
          <h1 className="mt-2 font-serif text-[clamp(2.8rem,5vw,4.2rem)] leading-none tracking-[-0.02em]">Erratum docs</h1>
          <p className="text-lg">Everything you need to check an insurance directory listing, read what the records say, and keep the evidence.</p>

          <details className="my-6 rounded-xl border border-rule bg-card px-5 py-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-medium">On this page</summary>
            <div className="mt-3"><DocsNav sections={SECTIONS} /></div>
          </details>

          <H2 id="overview">Overview</H2>
          <p>Health insurers publish directories of the clinicians in their networks. Many listings cannot be used: the number is wrong, the clinician has moved or retired, or the specialty is not what it says. Policy researchers call this a <span className="text-ink">ghost network</span>. In a JAMA Health Forum study published in October 2026, 5,822 calls to psychiatrists and psychologists listed in commercial directories produced an appointment 12.4% of the time.</p>
          <p>Erratum checks one listing at a time. It fetches the listing from the insurer&apos;s public directory, compares it with federal records, and gives you an evidence packet you can take to your plan or your state regulator. An <em>erratum</em> is the note a publisher attaches when a printed line is wrong. This is that note for one listing.</p>
          <div className="my-6 grid gap-3 sm:grid-cols-3">
            {[
              { icon: FileSearch, t: "Find", d: "Search Cigna's directory by state, ZIP, city or name." },
              { icon: ClipboardList, t: "Check", d: "Live directory, NPI registry and OIG exclusion list." },
              { icon: ReceiptText, t: "Keep", d: "A packet with times, hashes and a checklist." },
            ].map((x) => (
              <div key={x.t} className="rounded-xl border border-rule bg-card p-4">
                <x.icon size={20} className="text-accent" />
                <p className="!my-2 font-medium !text-ink">{x.t}</p>
                <p className="!my-0 text-sm">{x.d}</p>
              </div>
            ))}
          </div>

          <H2 id="quick-start">Quick start</H2>
          <ol className="my-5 space-y-5">
            {[
              ["Open the search", <>Go to <Link href="/check" className="text-ink underline decoration-rule">Check a listing</Link>. Choose <strong className="text-ink">Psychiatrist</strong> or <strong className="text-ink">Psychologist</strong>.</>],
              ["Pick a state", "Click a state on the map. Darker states have more listings. The count appears under the map."],
              ["Narrow it down", "Add a ZIP code, a city, or the clinician's name from your plan's directory, then press Search."],
              ["Open the listing", "Erratum fetches it again from the insurer, then checks the NPI registry and the exclusion list. Each source shows when it answered. This takes a few seconds."],
              ["Read the slip", "The stamp at the top summarises the result. The findings below say what each record shows and link to the source."],
              ["Keep the evidence", "Press Open evidence packet, then Print or save as PDF, or download the JSON. Write your calls in the log at the bottom."],
            ].map(([t, d], i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr] gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-mono text-sm text-paper">{i + 1}</span>
                <div><p className="!my-0 font-medium !text-ink">{t}</p><p className="!my-1">{d}</p></div>
              </li>
            ))}
          </ol>

          <H2 id="results">Reading the results</H2>
          <p>Every listing gets one of three summaries. Adding a finding can make the summary more serious, never less.</p>
          <div className="my-5 overflow-x-auto rounded-xl border border-rule">
            <table className="w-full text-left text-[15px]">
              <thead className="bg-paper-2 text-sm text-ink-2"><tr><th className="px-4 py-2.5 font-medium">Stamp</th><th className="px-4 py-2.5 font-medium">Meaning</th></tr></thead>
              <tbody className="divide-y divide-rule">
                <tr><td className="px-4 py-3 font-mono text-sm font-bold text-problem">CONTRADICTED</td><td className="px-4 py-3 text-ink-2">At least one federal record conflicts with what the insurer published. Save the packet.</td></tr>
                <tr><td className="px-4 py-3 font-mono text-sm font-bold text-caution">CALL FIRST</td><td className="px-4 py-3 text-ink-2">Some details need a phone call to confirm. Note who you spoke to and when.</td></tr>
                <tr><td className="px-4 py-3 font-mono text-sm font-bold text-ok">NO CONFLICTS</td><td className="px-4 py-3 text-ink-2">Public records agree with the listing. They cannot confirm the office answers or has openings.</td></tr>
              </tbody>
            </table>
          </div>
          <p>Each finding has a level:</p>
          <ul className="my-4 space-y-2">
            {LEVELS.map((l) => <li key={l.name} className="grid grid-cols-[6rem_1fr] gap-3"><span className={`font-mono text-xs font-bold uppercase tracking-wider ${l.cls}`}>{l.name}</span><span className="text-ink-2">{l.body}</span></li>)}
          </ul>
          <p>The checks, and where each answer comes from:</p>
          <div className="my-5 overflow-x-auto rounded-xl border border-rule">
            <table className="w-full min-w-[34rem] text-left text-[15px]">
              <thead className="bg-paper-2 text-sm text-ink-2"><tr><th className="px-4 py-2.5 font-medium">Check</th><th className="px-4 py-2.5 font-medium">What it tests</th><th className="px-4 py-2.5 font-medium">Source</th></tr></thead>
              <tbody className="divide-y divide-rule">
                {CHECKS.map(([a, b, c]) => <tr key={a}><td className="px-4 py-3 font-medium">{a}</td><td className="px-4 py-3 text-ink-2">{b}</td><td className="px-4 py-3 font-mono text-xs text-ink-2">{c}</td></tr>)}
              </tbody>
            </table>
          </div>
          <Note>If a source does not answer, its lane shows a warning and Erratum says so. A registry outage is never reported as a deactivated NPI, and a missing exclusion file shows &ldquo;check not run&rdquo;.</Note>

          <H2 id="packet">The evidence packet</H2>
          <p>The packet is a printable record of one check. It contains:</p>
          <ul className="my-4 list-disc space-y-1.5 pl-5 text-ink-2">
            <li>What the insurer published: specialty codes, every phone number, networks, the accepting-patients claim and when the record last changed.</li>
            <li>Every finding, with the URL of its source.</li>
            <li>Each source&apos;s URL, retrieval time and SHA-256 hash, plus the packet&apos;s own hash.</li>
            <li>A checklist of what the No Surprises Act directory rule covers, what it does not, and next steps.</li>
            <li>A link to your state insurance department and a blank call log.</li>
          </ul>
          <Note tone="caution">The packet is evidence, not legal advice. It makes no claim about any clinician&apos;s conduct, and it does not demand anything on your behalf.</Note>

          <H2 id="use-cases">Use cases</H2>
          <p>Who uses Erratum, and for what.</p>
          <div className="my-6 grid gap-3 sm:grid-cols-2">
            {USE_CASES.map((u) => (
              <div key={u.title} className="rounded-xl border border-rule bg-card p-5 transition-colors hover:border-ink-2">
                <u.icon size={20} className="text-accent" />
                <p className="!mb-1 !mt-3 font-medium !text-ink">{u.title}</p>
                <p className="!my-0 text-[15px]">{u.body}</p>
              </div>
            ))}
          </div>

          <H2 id="data">Data sources</H2>
          <p>Every source is public and needs no key.</p>
          <div className="my-5 overflow-x-auto rounded-xl border border-rule">
            <table className="w-full min-w-[34rem] text-left text-[15px]">
              <thead className="bg-paper-2 text-sm text-ink-2"><tr><th className="px-4 py-2.5 font-medium">Source</th><th className="px-4 py-2.5 font-medium">Used for</th><th className="px-4 py-2.5 font-medium">Freshness</th></tr></thead>
              <tbody className="divide-y divide-rule">
                <tr><td className="px-4 py-3 font-medium">Cigna provider directory (FHIR R4, Da Vinci PDex Plan-Net)</td><td className="px-4 py-3 text-ink-2">Search snapshot and live listing fetch</td><td className="px-4 py-3 text-ink-2">Snapshot {date(psych?.finishedAt)}; listing live on open</td></tr>
                <tr><td className="px-4 py-3 font-medium">CMS NPPES NPI Registry API v2.1</td><td className="px-4 py-3 text-ink-2">NPI status, specialty, registry phones</td><td className="px-4 py-3 text-ink-2">Live on every check</td></tr>
                <tr><td className="px-4 py-3 font-medium">HHS OIG LEIE exclusion list</td><td className="px-4 py-3 text-ink-2">Exclusion check by NPI</td><td className="px-4 py-3 text-ink-2">{ex ? `${n(ex.meta.npiCount)} NPIs, retrieved ${date(ex.meta.retrievedAt)}` : "not loaded"}</td></tr>
              </tbody>
            </table>
          </div>
          <p>Current snapshots: <span className="text-ink">{n(psych?.listingCount)}</span> psychiatry listings{s ? <> covering <span className="text-ink">{n(s.counts.uniqueNpis)}</span> clinicians</> : null}, and <span className="text-ink">{n(psychol?.listingCount)}</span> psychologist listings. Each snapshot&apos;s <code className="font-mono text-[14px] text-ink">manifest.json</code> records the exact query and every page&apos;s URL, HTTP status, time and SHA-256. The full method and raw sample rows are on the <Link href="/method" className="text-ink underline decoration-rule">Method</Link> page.</p>

          <H2 id="privacy">Privacy and recording mode</H2>
          <p>Erratum has no accounts and stores nothing you type. Searches run against a snapshot on the server; the packet is built on request and is not saved.</p>
          <p>Directory listings name real clinicians. If you are recording a demo, writing an article, or sharing your screen, add <code className="font-mono text-[14px] text-ink">?anon=1</code> to the search page. Names become initials and NPIs are masked on search results, listings and packets, including inside findings and source links.</p>
          <Code label="URL">{`https://erratum-app.vercel.app/check?anon=1`}</Code>

          <H2 id="mcp">MCP server</H2>
          <p>The checks the website runs are also an MCP server, so AI agents can use them directly. It runs the same code as the site.</p>
          <Code label=".kiro/settings/mcp.json (or any MCP client config)">{`{
  "mcpServers": {
    "erratum": {
      "command": "node",
      "args": ["src/mcp/server.ts"]
    }
  }
}`}</Code>
          <p>Run it from the repository root with Node 22.6 or newer. Tools:</p>
          <div className="my-5 overflow-x-auto rounded-xl border border-rule">
            <table className="w-full min-w-[34rem] text-left text-[15px]">
              <thead className="bg-paper-2 text-sm text-ink-2"><tr><th className="px-4 py-2.5 font-medium">Tool</th><th className="px-4 py-2.5 font-medium">Input</th><th className="px-4 py-2.5 font-medium">Returns</th></tr></thead>
              <tbody className="divide-y divide-rule font-[450]">
                {[
                  ["snapshot_info", "payer, specialty", "Query, crawl time, completeness, counts by state"],
                  ["search_listings", "payer, specialty, state, zip?, city?, name?, limit", "Matching listings with phones and addresses"],
                  ["check_listing", "payer, roleId", "Live re-fetch, findings with sources, summary"],
                  ["evidence_packet", "payer, roleId", "The full packet as JSON"],
                  ["nppes_lookup", "npi", "Check digit result and registry record"],
                  ["oig_exclusion_check", "npi", "Whether the NPI is on the exclusion list"],
                ].map(([a, b, c]) => <tr key={a}><td className="px-4 py-3 font-mono text-[13px] text-ink">{a}</td><td className="px-4 py-3 font-mono text-[12px] text-ink-2">{b}</td><td className="px-4 py-3 text-ink-2">{c}</td></tr>)}
              </tbody>
            </table>
          </div>
          <Code label="Example prompt">{`Use the erratum MCP server to search psychiatry listings in MA with ZIP 01760, then check the first one.`}</Code>

          <H2 id="self-host">Run it yourself</H2>
          <p>Erratum is open source under the MIT license. You need Node 22.6+ and pnpm.</p>
          <Code label="Terminal">{`git clone https://github.com/AustinChris1/erratum
cd erratum
pnpm install
pnpm dev                                 # http://localhost:3000

pnpm leie                                # refresh the OIG exclusion list
pnpm snapshot cigna 2084P0800X           # recrawl psychiatry (resumable)
pnpm snapshot cigna 103T00000X           # recrawl psychologists
node scripts/study.mjs 2084P0800X 400    # rerun the scan and seeded sample

pnpm test                                # property-based and regression tests
pnpm check:wording                       # no accusatory words on listing text`}</Code>
          <p>The repository includes the dated snapshots, so the app runs without crawling first.</p>

          <H2 id="limits">Limits</H2>
          <ul className="my-4 list-disc space-y-1.5 pl-5 text-ink-2">
            <li>One insurer (Cigna) and two specialties (psychiatry, psychology).</li>
            <li>Phone checks test numbering rules. They cannot tell whether a line is connected or answered.</li>
            <li>Registry data is self-reported by clinicians and can be out of date.</li>
            <li>A record&apos;s last-changed date is not a verification date. Plans can verify a listing without changing it.</li>
            <li>Erratum shows which Cigna networks a listing is in, but it does not know which plan you have. Confirm with your plan.</li>
          </ul>

          <H2 id="faq">FAQ</H2>
          <div className="my-4 divide-y divide-rule border-y border-rule">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q}
                  <span className="text-ink-2 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="!mb-0 !mt-2">{a}</p>
              </details>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-paper-2 p-6">
            <p className="!my-0 font-serif text-2xl !text-ink">Ready to check a listing?</p>
            <Link href="/check" className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-paper">Open the search <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link>
          </div>
        </article>
      </div>
    </div>
  );
}
