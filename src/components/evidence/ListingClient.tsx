"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, CircleDot, MinusCircle, Network, ExternalLink, FileText, Info, Download, Phone, Stamp, XCircle } from "lucide-react";
import { Stepper } from "@/components/Stepper";
import { useEffect, useState } from "react";
import type { CheckResult } from "@/core/check.ts";
import type { Signal, SignalLevel } from "@/core/types.ts";
import { checkUsPhone, listingPhones } from "@/core/phone.ts";
import { labelFor } from "@/core/taxonomy.ts";
import { isAnon, scrubber } from "@/components/anon";

type Resp = CheckResult & { overallCopy: { label: string; line: string }; error?: string };

const LEVEL: Record<SignalLevel, { icon: typeof Info; cls: string; name: string }> = {
  problem: { icon: XCircle, cls: "text-problem", name: "Conflict" },
  caution: { icon: AlertTriangle, cls: "text-caution", name: "Confirm" },
  info: { icon: Info, cls: "text-info", name: "Note" },
  ok: { icon: CheckCircle2, cls: "text-ok", name: "Matches" },
};
const ORDER: SignalLevel[] = ["problem", "caution", "info", "ok"];
const STAMP = { contradicted: { cls: "border-[#b0301c] text-[#b0301c]", word: "Contradicted" }, call_first: { cls: "border-[#9a5f05] text-[#9a5f05]", word: "Call first" }, clear: { cls: "border-[#2f6b4f] text-[#2f6b4f]", word: "No conflicts" } } as const;

const LANES = [
  { key: "directory", label: "Insurer directory, live", sub: "FHIR PractitionerRole by id" },
  { key: "registry", label: "NPPES NPI Registry", sub: "CMS API v2.1" },
  { key: "exclusions", label: "OIG exclusion list", sub: "HHS LEIE" },
] as const;

const time = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : null);

export function ListingClient({ roleId }: { roleId: string }) {
  const [data, setData] = useState<Resp | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/listing/${encodeURIComponent(roleId)}${window.location.search}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) setError(j.error ?? "Could not load this listing.");
        else setData(j);
      })
      .catch(() => setError("Network error while checking this listing."));
  }, [roleId]);

  const laneState = (key: (typeof LANES)[number]["key"]): { done: boolean; text: string; skipped?: boolean; failed?: boolean } => {
    if (!data) return { done: false, text: "requesting" };
    if (key === "directory") return { done: true, failed: !data.live, text: data.live ? `retrieved ${time(data.directoryProvenance?.retrievedAt)}` : "live fetch failed, using snapshot" };
    if (key === "registry") {
      const r = data.registry;
      return { done: true, skipped: !r, failed: r?.status === "error", text: !r ? "no NPI to look up" : r.status === "error" ? "registry unavailable" : `retrieved ${time(r.provenance.retrievedAt)}` };
    }
    if (!data.exclusionsChecked) return { done: true, skipped: true, text: data.listing.npi ? "check not run" : "no NPI to check" };
    return { done: true, text: data.signals.some((s) => s.id === "oig_exclusion") ? "NPI appears on the list" : "NPI not on the list" };
  };

  const l = data?.listing;
  const fullName = l?.practitionerName?.text ?? [...(l?.practitionerName?.given ?? []), l?.practitionerName?.family].filter(Boolean).join(" ");
  const sc = scrubber(isAnon(), [fullName, data?.registry?.status === "found" ? data.registry.record.name : null], l?.npi);
  const name = sc(fullName);
  const sorted = data ? [...data.signals].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level)) : [];
  const dialable = (l ? listingPhones(l) : []).map(checkUsPhone).filter((p) => p.dialable) ?? [];

  return (
    <div className="mx-auto max-w-4xl px-6 pt-10">
      <Stepper current={1} hrefs={{ 0: "/check" }} />

      <ol className="mt-4 grid gap-2 sm:grid-cols-3" aria-label="Sources checked">
        {LANES.map((lane, i) => {
          const s = laneState(lane.key);
          return (
            <motion.li key={lane.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="relative overflow-hidden rounded-lg border border-rule bg-card px-4 py-3">
              {!s.done && <motion.span className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-ink/5 to-transparent" animate={{ x: ["-100%", "300%"] }} transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut", delay: i * 0.2 }} />}
              <div className="flex items-center gap-2">
                {s.failed ? <AlertTriangle size={15} className="text-caution" /> : s.skipped ? <MinusCircle size={15} className="text-ink-2" /> : s.done ? <CheckCircle2 size={15} className="text-ok" /> : <CircleDot size={15} className="animate-pulse text-ink-2" />}
                <p className="text-sm font-medium">{lane.label}</p>
              </div>
              <p className="mt-1 font-mono text-[11px] text-ink-2">{lane.sub} · {s.text}</p>
            </motion.li>
          );
        })}
      </ol>

      {error && <p className="mt-8 rounded-lg border border-problem/40 bg-problem/5 p-4 text-problem">{error}</p>}

      {data && l && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
          <section className="mt-8">
            <h1 className="font-serif text-4xl leading-[1.05] tracking-tight break-words sm:text-5xl">{name || "Name not listed"}</h1>
            <p className="mt-2 font-mono text-sm text-ink-2 break-words">NPI {sc(l.npi ?? "none")} · listed as {l.specialties.map(labelFor).join(", ")} · {data.payer}</p>
            <ul className="mt-4 space-y-1 text-sm text-ink-2">
              {l.locations.map((x) => <li key={x.id}>{x.line.join(" ")}, {x.city}, {x.state} {x.postalCode}</li>)}
              {l.networks && l.networks.length > 0 && <li className="flex items-start gap-1.5 pt-1"><Network size={14} className="mt-0.5 shrink-0" /> Listed in {data.payer} network{l.networks.length > 1 ? "s" : ""}: {l.networks.join(", ")}. Confirm this matches your plan.</li>}
            </ul>
            {!data.live && <p className="mt-3 text-sm text-caution">The live directory did not return this listing ({data.liveError}). Showing the snapshot row.</p>}
          </section>

          <motion.section initial={{ y: -40, rotate: -6, opacity: 0 }} animate={{ y: 0, rotate: -1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.15 }} className="paper-slip relative mt-10 rounded-sm px-6 py-5 text-[#2a2620] sm:pr-44">
            <p className="font-serif text-xl italic leading-none">Erratum</p>
            <p className="mt-2 text-lg font-semibold">{data.overallCopy.label}</p>
            <p className="mt-1 text-[#5a5446]">{data.overallCopy.line}</p>
            <motion.span initial={{ scale: 2.2, opacity: 0, rotate: -24, filter: "blur(4px)" }} animate={{ scale: 1, opacity: 1, rotate: -9, filter: "blur(0px)" }} transition={{ delay: 0.75, duration: 0.28, ease: [0.7, 0, 0.84, 0] }} className={`absolute right-5 top-5 hidden items-center gap-1.5 rounded-md border-[3px] px-3 py-1 font-mono text-sm font-bold uppercase tracking-widest mix-blend-multiply sm:inline-flex ${STAMP[data.overall].cls}`}>
              <Stamp size={15} /> {STAMP[data.overall].word}
            </motion.span>
          </motion.section>

          <section className="mt-8">
            <h2 className="font-serif text-3xl">What the records say</h2>
            <ul className="mt-4 space-y-3">
              {sorted.map((s: Signal, i) => {
                const L = LEVEL[s.level];
                return (
                  <motion.li key={s.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }} className="rounded-lg border border-rule bg-card p-4">
                    <div className="flex items-start gap-3">
                      <L.icon size={18} className={`mt-0.5 shrink-0 ${L.cls}`} />
                      <div className="min-w-0">
                        <p className="font-medium"><span className={`mr-2 font-mono text-[11px] uppercase tracking-wider ${L.cls}`}>{L.name}</span>{sc(s.title)}</p>
                        <p className="mt-1 text-sm text-ink-2">{sc(s.detail)}</p>
                        {s.sources.length > 0 && (
                          <p className="mt-2 flex flex-wrap gap-3 text-xs">
                            {s.sources.map((src) => (
                              <a key={src.url + src.label} href={src.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-2 underline decoration-rule underline-offset-2 hover:text-ink">{src.label} <ExternalLink size={11} /></a>
                            ))}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          </section>

          <section className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-rule bg-card p-5">
              <h3 className="flex items-center gap-2 font-medium"><Phone size={16} /> If you call</h3>
              <p className="mt-1 text-sm text-ink-2">{dialable.length ? `Listed: ${dialable.map((d) => d.display).join(", ")}` : "No dialable number is listed."}</p>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
                <li>Is {name || "this clinician"} seeing patients at this address?</li>
                <li>Are they in network for my exact {data.payer} plan?</li>
                <li>Are they accepting new patients, and what is the first opening?</li>
                <li>May I have your name and a reference number?</li>
              </ol>
              <p className="mt-3 text-xs text-ink-2">Write the answers down yourself. Nothing you do here is saved.</p>
            </div>
            <div className="rounded-xl border border-rule bg-card p-5">
              <h3 className="flex items-center gap-2 font-medium"><FileText size={16} /> Step 3: keep the evidence</h3>
              <p className="mt-1 text-sm text-ink-2">A printable packet with the directory row, registry result, retrieval times, SHA-256 hashes and a checklist of what the No Surprises Act covers.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/packet/${encodeURIComponent(roleId)}${typeof window === "undefined" ? "" : window.location.search}`} className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm text-paper active:scale-[0.98]">Open evidence packet</Link>
                <a href={`/api/packet/${encodeURIComponent(roleId)}${(() => { if (typeof window === "undefined") return "?download=1"; const q = window.location.search; return `${q}${q ? "&" : "?"}download=1`; })()}`} className="inline-flex items-center gap-2 rounded-md border border-rule px-4 py-2 text-sm hover:border-ink-2"><Download size={14} /> JSON</a>
              </div>
            </div>
          </section>

          <section className="mt-10">
            <h2 className="font-serif text-2xl">Provenance</h2>
            <div className="mt-3 overflow-x-auto rounded-lg border border-rule">
              <table className="w-full text-left text-xs">
                <thead className="bg-paper-2 text-ink-2"><tr><th className="px-3 py-2 font-medium">Source</th><th className="px-3 py-2 font-medium">Retrieved</th><th className="px-3 py-2 font-medium">SHA-256</th></tr></thead>
                <tbody className="divide-y divide-rule font-mono">
                  {[data.directoryProvenance, data.registry && data.registry.status !== "error" ? data.registry.provenance : null].filter(Boolean).map((p) => (
                    <tr key={p!.url}><td className="px-3 py-2"><a href={p!.url} target="_blank" rel="noreferrer" className="underline decoration-rule underline-offset-2">{sc(p!.source)}</a></td><td className="px-3 py-2">{p!.retrievedAt}</td><td className="px-3 py-2 break-all">{p!.sha256}</td></tr>
                  ))}
                  {data.snapshot && <tr><td className="px-3 py-2">Search snapshot</td><td className="px-3 py-2">{data.snapshot.finishedAt}</td><td className="px-3 py-2 text-ink-2">per-page hashes in manifest.json</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </motion.div>
      )}
    </div>
  );
}
