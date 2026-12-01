"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock, PhoneOff, Search } from "lucide-react";
import { useEffect, useState } from "react";

const STATES = "AL AK AZ AR CA CO CT DC DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

type Row = { roleId: string; name: string; npi: string | null; address: string | null; phone: string | null; undialable: boolean; recordAgeDays: number | null; acceptingPatients: string | null };
type Resp = { total: number; offset: number; rows: Row[]; snapshot: { query: string; finishedAt: string; complete: boolean; listingCount: number } | null; error?: string };

export function CheckClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const [form, setForm] = useState({ specialty: sp.get("specialty") ?? "psychiatry", state: sp.get("state") ?? "", zip: sp.get("zip") ?? "", city: sp.get("city") ?? "", name: sp.get("name") ?? "" });
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async (f = form, offset = 0) => {
    if (!f.state) return;
    setLoading(true);
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    router.replace(`/check?${qs}`, { scroll: false });
    const res = await fetch(`/api/search?${qs}&offset=${offset}`);
    const j: Resp = await res.json();
    setData((prev) => (offset && prev ? { ...j, rows: [...prev.rows, ...j.rows] } : j));
    setLoading(false);
  };

  useEffect(() => {
    if (form.state) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-6xl px-6 pt-12">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-2">Step 1 of 3</p>
      <h1 className="mt-2 font-serif text-5xl leading-[1.05] tracking-tight">Find the listing you were given</h1>
      <p className="mt-3 max-w-2xl text-ink-2">Search a dated copy of Cigna&apos;s public provider directory. Opening a listing re-checks it live.</p>

      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="mt-8 grid gap-3 rounded-xl border border-rule bg-card p-4 sm:grid-cols-12">
        <div className="sm:col-span-12 flex gap-2" role="radiogroup" aria-label="Specialty">
          {[["psychiatry", "Psychiatrist"], ["psychology", "Psychologist"]].map(([k, label]) => (
            <button type="button" key={k} role="radio" aria-checked={form.specialty === k} onClick={() => setForm({ ...form, specialty: k })}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${form.specialty === k ? "border-ink bg-ink text-paper" : "border-rule text-ink-2 hover:border-ink-2"}`}>{label}</button>
          ))}
        </div>
        <label className="sm:col-span-2 text-xs text-ink-2">State
          <select required value={form.state} onChange={set("state")} className="mt-1 block w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-base text-ink">
            <option value="">Choose</option>
            {STATES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="sm:col-span-2 text-xs text-ink-2">ZIP
          <input inputMode="numeric" maxLength={5} value={form.zip} onChange={set("zip")} placeholder="Optional" className="mt-1 block w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-base text-ink placeholder:text-ink-2/60" />
        </label>
        <label className="sm:col-span-3 text-xs text-ink-2">City
          <input value={form.city} onChange={set("city")} placeholder="Optional" className="mt-1 block w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-base text-ink placeholder:text-ink-2/60" />
        </label>
        <label className="sm:col-span-3 text-xs text-ink-2">Clinician name
          <input value={form.name} onChange={set("name")} placeholder="Optional" className="mt-1 block w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-base text-ink placeholder:text-ink-2/60" />
        </label>
        <button disabled={!form.state || loading} className="sm:col-span-2 mt-5 inline-flex items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-paper transition-transform active:scale-[0.98] disabled:opacity-40">
          <Search size={16} /> {loading ? "Searching" : "Search"}
        </button>
      </form>

      {data?.snapshot && (
        <p className="mt-4 font-mono text-[11px] leading-relaxed text-ink-2 break-all">
          Snapshot finished {new Date(data.snapshot.finishedAt).toLocaleString()} · {data.snapshot.listingCount.toLocaleString()} listings · query {data.snapshot.query}
        </p>
      )}

      {data && (
        <div className="mt-8">
          <p className="text-sm text-ink-2"><span className="font-mono text-ink">{data.total.toLocaleString()}</span> listings match</p>
          <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
            <AnimatePresence initial={false}>
              {data.rows.map((r, i) => (
                <motion.li key={r.roleId} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: Math.min(i % 40, 12) * 0.02 }}>
                  <Link href={`/listing/${encodeURIComponent(r.roleId)}`} className="group grid gap-1 px-5 py-4 transition-colors hover:bg-paper-2 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-4">
                      <p className="font-medium">{r.name || "Name not listed"}</p>
                      <p className="font-mono text-xs text-ink-2">NPI {r.npi ?? "none"}</p>
                    </div>
                    <p className="text-sm text-ink-2 sm:col-span-4">{r.address}</p>
                    <div className="flex flex-wrap gap-1.5 sm:col-span-3">
                      {r.undialable ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-problem/10 px-2 py-0.5 text-xs text-problem"><PhoneOff size={12} /> No dialable number</span>
                      ) : (
                        <span className="font-mono text-xs text-ink-2">{r.phone}</span>
                      )}
                      {r.recordAgeDays !== null && r.recordAgeDays > 90 && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${r.recordAgeDays > 365 ? "bg-caution/10 text-caution" : "bg-info/10 text-info"}`}><Clock size={12} /> {r.recordAgeDays}d since change</span>
                      )}
                    </div>
                    <ArrowRight size={16} className="hidden justify-self-end text-ink-2 transition-transform group-hover:translate-x-1 sm:col-span-1 sm:block" />
                  </Link>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {data.rows.length < data.total && (
            <button onClick={() => run(form, data.rows.length)} className="mt-4 rounded-md border border-rule px-4 py-2 text-sm text-ink-2 hover:border-ink-2 hover:text-ink">Show more</button>
          )}
          {data.total === 0 && <p className="mt-4 text-ink-2">No listings in this snapshot match. Try only the state, or the other specialty.</p>}
        </div>
      )}
    </div>
  );
}
