"use client";
import { Download, Printer } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import type { EvidencePacket } from "@/core/packet.ts";
import { Mark } from "@/components/brand/Mark";
import { listingPhones } from "@/core/phone.ts";
import { isAnon, scrubber } from "@/components/anon";
import { Stepper } from "@/components/Stepper";

const LEVEL_NAME = { problem: "Conflict", caution: "Confirm", info: "Note", ok: "Matches" } as const;
const OVERALL = { contradicted: "Public records contradict this listing", call_first: "Confirm before you rely on it", clear: "No conflicts in public records" } as const;

export function PacketClient({ roleId }: { roleId: string }) {
  const [p, setP] = useState<EvidencePacket | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/packet/${encodeURIComponent(roleId)}${window.location.search}`).then(async (r) => {
      if (!r.ok) return setError("Could not build the packet.");
      setHash(r.headers.get("X-Packet-SHA256"));
      setP(await r.json());
    });
  }, [roleId]);

  if (error) return <p className="mx-auto max-w-3xl px-6 pt-12 text-problem">{error}</p>;
  if (!p) return <p className="mx-auto max-w-3xl px-6 pt-12 text-ink-2">Re-checking every source for the packet</p>;

  const l = p.listing;
  const fullName = l.practitionerName?.text ?? [...(l.practitionerName?.given ?? []), l.practitionerName?.family].filter(Boolean).join(" ");
  const sc = scrubber(isAnon(), [fullName, p.registry?.status === "found" ? p.registry.record.name : null], l.npi);
  const name = sc(fullName);
  const prov = [p.provenance.directory, p.provenance.registry, p.provenance.exclusions].filter(Boolean) as { source: string; url: string; retrievedAt: string; sha256: string }[];

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8 print:pt-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Stepper current={2} hrefs={{ 0: "/check", 1: `/listing/${encodeURIComponent(roleId)}` }} />
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm text-paper"><Printer size={14} /> Print or save as PDF</button>
          <a href={`/api/packet/${encodeURIComponent(roleId)}${(() => { if (typeof window === "undefined") return "?download=1"; const q = window.location.search; return `${q}${q ? "&" : "?"}download=1`; })()}`} className="inline-flex items-center gap-2 rounded-md border border-rule px-4 py-2 text-sm"><Download size={14} /> JSON</a>
        </div>
      </div>

      <article className="rounded-xl border border-rule bg-card p-8 shadow-sm print:border-0 print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b border-rule pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-2">Directory evidence packet</p>
            <h1 className="mt-1 font-serif text-4xl leading-tight">{name || "Name not listed"}</h1>
            <p className="mt-1 font-mono text-xs text-ink-2">NPI {sc(l.npi ?? "none")} · {p.payer} directory listing {l.roleId}</p>
          </div>
          <Mark size={34} />
        </header>

        <section className="mt-5 grid gap-1 font-mono text-xs text-ink-2 sm:grid-cols-2">
          <p>Generated {p.generatedAt}</p>
          {hash && <p className="break-all">Packet SHA-256 {hash}</p>}
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-2">Summary</h2>
          <p className="mt-1 text-lg font-medium">{OVERALL[p.overall]}</p>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-2">What the insurer published</h2>
          <dl className="mt-2 grid grid-cols-[9rem_1fr] gap-y-1 text-sm">
            <dt className="text-ink-2">Specialty codes</dt><dd className="font-mono">{l.specialties.join(", ")}</dd>
            <dt className="text-ink-2">Phones</dt><dd className="font-mono">{listingPhones(l).join(", ") || "none"}</dd>
            <dt className="text-ink-2">Networks</dt><dd>{l.networks?.length ? l.networks.join(", ") : "not returned"}</dd>
            <dt className="text-ink-2">New patients</dt><dd>{l.acceptingPatients ?? "not stated"}</dd>
            <dt className="text-ink-2">Record changed</dt><dd className="font-mono">{l.lastUpdated ?? "not stated"}</dd>
            {l.locations.map((x) => (<Fragment key={x.id}><dt className="text-ink-2">Location</dt><dd>{x.line.join(" ")}, {x.city}, {x.state} {x.postalCode}</dd></Fragment>))}
          </dl>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-2">Findings</h2>
          <table className="mt-2 w-full text-left text-sm">
            <tbody className="divide-y divide-rule">
              {p.signals.map((s) => (
                <tr key={s.id} className="align-top">
                  <td className="w-24 py-2 pr-3 font-mono text-[11px] uppercase tracking-wider text-ink-2">{LEVEL_NAME[s.level]}</td>
                  <td className="py-2"><p className="font-medium">{sc(s.title)}</p><p className="text-ink-2">{sc(s.detail)}</p><p className="mt-0.5 break-all font-mono text-[10px] text-ink-2">{sc(s.sources.map((x) => x.url).join("  "))}</p></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-2">Sources and hashes</h2>
          <ul className="mt-2 space-y-2 font-mono text-[11px]">
            {prov.map((x) => (<li key={x.url}><span className="font-sans text-xs font-medium">{x.source}</span><br /><span className="break-all">{sc(x.url)}</span><br />retrieved {x.retrievedAt} · sha256 <span className="break-all">{x.sha256}</span></li>))}
            {p.provenance.snapshot && <li><span className="font-sans text-xs font-medium">Search snapshot</span><br /><span className="break-all">{p.provenance.snapshot.query}</span><br />finished {p.provenance.snapshot.finishedAt}</li>}
          </ul>
        </section>

        <section className="mt-6 print-break">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-2">Checklist</h2>
          {(["covers", "not_covered", "step"] as const).map((k) => (
            <div key={k} className="mt-3">
              <p className="text-sm font-medium">{k === "covers" ? "What the No Surprises Act directory rule covers" : k === "not_covered" ? "What it does not cover" : "Next steps"}</p>
              <ul className="mt-1 space-y-1 text-sm">
                {p.checklist.filter((c) => c.kind === k).map((c) => (<li key={c.text} className="flex gap-2"><span className="mt-1 inline-block h-3 w-3 shrink-0 rounded-sm border border-ink-2" />{c.text}</li>))}
              </ul>
            </div>
          ))}
          <ul className="mt-4 space-y-1 text-sm">
            {p.references.map((r) => (<li key={r.url}><a href={r.url} className="underline decoration-rule underline-offset-2">{r.label}</a> <span className="break-all font-mono text-[10px] text-ink-2">{r.url}</span></li>))}
          </ul>
        </section>

        <section className="mt-6 grid gap-2 border-t border-rule pt-4 text-sm">
          <p className="font-medium">Call log (fill in by hand)</p>
          {[1, 2, 3].map((n) => (<p key={n} className="ruled h-8 border-b border-rule text-xs text-ink-2">Date, time, number dialed, who answered, what they said</p>))}
        </section>

        <p className="mt-6 text-xs text-ink-2">{p.disclaimer}</p>
      </article>
    </div>
  );
}
