"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Brain, Clock, MapPin, PhoneOff, Search, Stethoscope, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Stepper } from "./Stepper";
import { StateTileMap } from "./check/StateTileMap";
import { anonName, anonNpi, isAnon } from "./anon";
import medical from "../../public/images/listing-medical.webp";

type Row = { roleId: string; name: string; npi: string | null; address: string | null; phone: string | null; undialable: boolean; recordAgeDays: number | null; acceptingPatients: string | null };
type Resp = { total: number; offset: number; rows: Row[]; snapshot: { query: string; finishedAt: string; complete: boolean; listingCount: number; truncation: { reason: string; offset: number; status: number } | null } | null; error?: string };
type Snap = { psychiatry: { states: Record<string, number> } | null; psychology: { states: Record<string, number> } | null; available: string[] };

const ease = [0.16, 1, 0.3, 1] as const;
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("");
const title = (n: string) => n.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const address = (a: string) => title(a).replace(/, (\w\w) (\d{5})$/, (_, st: string, z: string) => `, ${st.toUpperCase()} ${z}`);

export function CheckClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const [anon, setAnon] = useState(sp.has("anon"));
  useEffect(() => setAnon(isAnon()), []);
  const [form, setForm] = useState({ payer: sp.get("payer") ?? "cigna", specialty: sp.get("specialty") ?? "psychiatry", state: sp.get("state") ?? "", zip: sp.get("zip") ?? "", city: sp.get("city") ?? "", name: sp.get("name") ?? "" });
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);
  const [snap, setSnap] = useState<Snap | null>(null);

  useEffect(() => {
    fetch(`/api/snapshot?payer=${form.payer}`).then((r) => r.json()).then(setSnap).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.payer]);

  const run = async (f = form, offset = 0) => {
    if (!f.state) return;
    setLoading(true);
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    router.replace(`/check?${qs}${anon ? "&anon=1" : ""}`, { scroll: false });
    try {
      const res = await fetch(`/api/search?${qs}&offset=${offset}`);
      const j: Resp = await res.json();
      setData((prev) => (offset && prev ? { ...j, rows: [...prev.rows, ...j.rows] } : j));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (form.state) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const counts = (form.specialty === "psychology" ? snap?.psychology?.states : snap?.psychiatry?.states) ?? {};
  const pick = (patch: Partial<typeof form>) => {
    const next = { ...form, ...patch };
    setForm(next);
    if (patch.payer) setData(null);
    if (next.state) run(next);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 pt-10">
      <Stepper current={0} />
      <h1 className="mt-8 font-serif text-[clamp(2.6rem,5vw,4.2rem)] leading-none tracking-[-0.02em]">Find the listing you saw</h1>
      <p className="mt-3 max-w-2xl text-ink-2">Search a dated copy of {form.payer === "uhc" ? "UnitedHealthcare's" : "Cigna's"} public directory. Opening a listing checks it again, live, and shows which networks it is listed in.</p>

      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div>
          {(snap?.available?.length ?? 0) > 1 && (
          <div className="mb-5 inline-flex rounded-full border border-rule bg-card p-1" role="radiogroup" aria-label="Insurance directory">
            {([["cigna", "Cigna"], ["uhc", "UnitedHealthcare"]] as const).filter(([k]) => snap?.available.includes(k)).map(([k, label]) => (
              <button type="button" key={k} role="radio" aria-checked={form.payer === k} onClick={() => pick({ payer: k })} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${form.payer === k ? "bg-ink text-paper" : "text-ink-2"}`}>
                {label}
              </button>
            ))}
          </div>
          )}
          <div className="mb-5 inline-flex rounded-full border border-rule bg-card p-1" role="radiogroup" aria-label="Specialty">
            {([["psychiatry", "Psychiatrist", Stethoscope], ["psychology", "Psychologist", Brain]] as const).map(([k, label, Icon]) => (
              <button type="button" key={k} role="radio" aria-checked={form.specialty === k} onClick={() => pick({ specialty: k })} className="relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm">
                {form.specialty === k && <motion.span layoutId="spec-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <Icon size={15} className={`relative ${form.specialty === k ? "text-paper" : "text-ink-2"}`} />
                <span className={`relative ${form.specialty === k ? "text-paper" : "text-ink-2"}`}>{label}</span>
              </button>
            ))}
          </div>
          <StateTileMap counts={counts} value={form.state} onPick={(st) => pick({ state: st })} />
        </div>

        <div className="space-y-4 lg:pt-14">
          {([["zip", "ZIP code", MapPin, "numeric"], ["city", "City", MapPin, "text"], ["name", "Clinician name", UserRound, "text"]] as const).map(([k, label, Icon, mode]) => (
            <label key={k} className="block">
              <span className="text-sm text-ink-2">{label} <span className="text-ink-2/70">(optional)</span></span>
              <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-rule bg-card px-4 transition-colors focus-within:border-ink">
                <Icon size={16} className="text-ink-2" />
                <input inputMode={mode} maxLength={k === "zip" ? 5 : 60} value={form[k]} onChange={set(k)} className="w-full bg-transparent py-3 text-base outline-none" />
              </span>
            </label>
          ))}
          <button disabled={!form.state || loading} className="group mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-paper transition-[transform,opacity] active:scale-[0.98] disabled:opacity-40">
            <Search size={16} /> {loading ? "Searching" : form.state ? `Search ${form.state}` : "Pick a state first"}
          </button>
        </div>
      </form>

      {data?.snapshot && (
        <p className="mt-6 break-all font-mono text-[11px] leading-relaxed text-ink-2">
          {data.snapshot.complete
            ? "Snapshot finished"
            : data.snapshot.truncation
              ? `Partial snapshot: the directory stopped paging (HTTP ${data.snapshot.truncation.status ?? 500} past offset ${data.snapshot.truncation.offset}), last page`
              : "Partial snapshot, crawl still running, last page"} {new Date(data.snapshot.finishedAt).toLocaleString()} · {data.snapshot.listingCount.toLocaleString()} listings · {data.snapshot.query}
        </p>
      )}

      <div className="mt-10">
        {!data && !loading && (
          <motion.figure initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="grid items-center gap-8 rounded-2xl border border-dashed border-rule p-6 sm:grid-cols-[1fr_1.2fr] sm:p-10">
            <div className="overflow-hidden rounded-lg bg-[#ece6d8] p-2 -rotate-1 shadow-[0_18px_32px_-22px_rgba(0,0,0,0.45)]">
              <Image src={medical} alt="A 1952 telephone directory listing" placeholder="blur" className="h-auto w-full mix-blend-multiply" sizes="400px" />
            </div>
            <figcaption>
              <p className="font-serif text-3xl leading-tight">Start with a listing from {form.payer === "uhc" ? "UnitedHealthcare's" : "Cigna's"} directory.</p>
              <p className="mt-2 text-ink-2">Pick a state on the map. Add a ZIP or a name to narrow it down.</p>
            </figcaption>
          </motion.figure>
        )}

        {loading && !data?.rows.length && (
          <ul className="divide-y divide-rule rounded-2xl border border-rule bg-card" aria-busy>
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-5">
                <span className="h-10 w-10 animate-pulse rounded-full bg-paper-2" />
                <span className="h-3 w-48 animate-pulse rounded bg-paper-2" />
                <span className="ml-auto h-3 w-24 animate-pulse rounded bg-paper-2" />
              </li>
            ))}
          </ul>
        )}

        {data && (
          <>
            <p className="text-sm text-ink-2"><span className="font-serif text-3xl text-ink">{data.total.toLocaleString()}</span> listings match</p>
            <ul className="mt-4 divide-y divide-rule overflow-hidden rounded-2xl border border-rule bg-card">
              <AnimatePresence initial={false}>
                {data.rows.map((r, i) => (
                  <motion.li key={r.roleId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i % 40, 10) * 0.03, ease }}>
                    <Link href={`/listing/${encodeURIComponent(r.roleId)}?sp=${form.specialty}&st=${form.state}&payer=${form.payer}${anon ? "&anon=1" : ""}`} className="group grid items-center gap-3 px-5 py-4 transition-colors hover:bg-paper-2 sm:grid-cols-[2.5rem_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)_1.5rem]">
                      <span className="hidden h-10 w-10 items-center justify-center rounded-full bg-paper-2 font-serif text-lg transition-colors group-hover:bg-ink group-hover:text-paper sm:flex">{initials(r.name || "?")}</span>
                      <span>
                        <span className="block font-medium">{r.name ? (anon ? anonName(title(r.name)) : title(r.name)) : "Name not listed"}</span>
                        <span className="font-mono text-xs text-ink-2">NPI {anon ? anonNpi(r.npi) : r.npi ?? "none"}</span>
                      </span>
                      <span className="text-sm text-ink-2">{r.address ? address(r.address) : ""}</span>
                      <span className="flex flex-wrap gap-1.5">
                        {r.undialable ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-problem/10 px-2.5 py-1 text-xs text-problem"><PhoneOff size={12} /> No dialable number</span>
                        ) : (
                          <span className="font-mono text-xs text-ink-2">{r.phone}</span>
                        )}
                        {r.recordAgeDays !== null && r.recordAgeDays > 365 && <span className="inline-flex items-center gap-1 rounded-full bg-caution/10 px-2.5 py-1 text-xs text-caution"><Clock size={12} /> {Math.floor(r.recordAgeDays / 30)} mo unchanged</span>}
                      </span>
                      <ArrowRight size={16} className="hidden text-ink-2 transition-transform group-hover:translate-x-1 group-hover:text-ink sm:block" />
                    </Link>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {data.rows.length < data.total && (
              <button onClick={() => run(form, data.rows.length)} className="mt-5 rounded-full border border-rule px-5 py-2.5 text-sm text-ink-2 transition-colors hover:border-ink hover:text-ink">{loading ? "Loading" : `Show more (${(data.total - data.rows.length).toLocaleString()} left)`}</button>
            )}
            {data.total === 0 && <p className="mt-4 text-ink-2">No listings in this snapshot match. Try the state alone, or the other specialty.</p>}
          </>
        )}
      </div>
    </div>
  );
}
