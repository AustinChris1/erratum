"use client";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CircleDot, FileCheck2, Hash, ScanSearch, Search } from "lucide-react";
import { useEffect, useState } from "react";

const STEPS = [
  { icon: Search, title: "Find the listing", body: "Specialty and state, then ZIP, city or name. Search runs on a dated copy of the insurer's public directory, with the exact query shown." },
  { icon: ScanSearch, title: "Check the records", body: "The listing is fetched again live, then compared with the federal NPI registry, the OIG exclusion list and US phone numbering rules." },
  { icon: FileCheck2, title: "Keep the evidence", body: "A printable packet: the directory row, every retrieval time and SHA-256 hash, and what the No Surprises Act covers and does not." },
];

function Preview({ step }: { step: number }) {
  if (step === 0)
    return (
      <div className="space-y-3">
        <div className="flex gap-2">{["Psychiatrist", "Psychologist"].map((t, i) => <span key={t} className={`rounded-full border px-3 py-1 text-xs ${i === 0 ? "border-ink bg-ink text-paper" : "border-rule text-ink-2"}`}>{t}</span>)}</div>
        <div className="grid grid-cols-3 gap-2 text-xs">{["State", "ZIP", "City"].map((l, i) => <motion.div key={l} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }} className="rounded-md border border-rule bg-paper px-2 py-2 text-ink-2">{l}{i === 0 && <span className="float-right text-ink">CA</span>}</motion.div>)}</div>
        {[0, 1, 2].map((i) => <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.12 }} className="flex items-center justify-between rounded-md bg-paper px-3 py-2 text-xs"><span className="h-2 w-28 rounded bg-rule" /><span className="h-2 w-16 rounded bg-rule" /></motion.div>)}
      </div>
    );
  if (step === 1)
    return (
      <div className="space-y-2">
        {["Cigna directory, live", "NPPES NPI Registry", "OIG exclusion list"].map((l, i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15 }} className="flex items-center gap-2 rounded-md bg-paper px-3 py-2.5 text-sm">
            <span className="relative inline-block h-[15px] w-[15px]">
              <motion.span initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.5 + i * 0.35 }} className="absolute inset-0"><CircleDot size={15} className="animate-pulse text-ink-2" /></motion.span>
              <motion.span initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.35, type: "spring", stiffness: 500, damping: 18 }} className="absolute inset-0"><CheckCircle2 size={15} className="text-ok" /></motion.span>
            </span>
            {l}
          </motion.div>
        ))}
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} className="pt-1 text-xs text-ink-2">Each source returns its own retrieval time.</motion.p>
      </div>
    );
  return (
    <motion.div initial={{ rotate: -2, y: 12, opacity: 0 }} animate={{ rotate: -1, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 20 }} className="paper-slip rounded-sm p-4 text-[#2a2620]">
      <p className="font-serif text-lg italic">Directory evidence packet</p>
      {["Directory row", "Registry result", "Exclusion list"].map((l, i) => (
        <motion.p key={l} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.12 }} className="mt-2 flex items-center gap-2 font-mono text-[11px]"><Hash size={11} /> {l} · sha256 {["ed96b3c9", "8c85a4ee", "e3c50a29"][i]}…</motion.p>
      ))}
      <p className="mt-3 text-xs text-[#5a5446]">Checklist: what the No Surprises Act covers, and what it does not.</p>
    </motion.div>
  );
}

export function StepsDemo() {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setStep((s) => (s + 1) % 3), 4200);
    return () => clearInterval(id);
  }, [auto]);
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
      <ol className="space-y-2" role="tablist" aria-label="How Erratum works">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button role="tab" aria-selected={step === i} onClick={() => { setStep(i); setAuto(false); }} className={`relative w-full rounded-xl px-5 py-4 text-left transition-colors ${step === i ? "" : "hover:bg-paper-2"}`}>
              {step === i && <motion.span layoutId="step-bg" className="absolute inset-0 rounded-xl bg-card shadow-[0_12px_28px_-18px_rgba(0,0,0,0.35)]" transition={{ type: "spring", stiffness: 350, damping: 32 }} />}
              <span className="relative flex items-start gap-4">
                <s.icon size={22} className={step === i ? "text-accent" : "text-ink-2"} />
                <span>
                  <span className="block font-serif text-2xl leading-tight">{s.title}</span>
                  <AnimatePresence initial={false}>
                    {step === i && (
                      <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="block overflow-hidden text-ink-2">
                        <span className="block pt-1.5">{s.body}</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {step === i && auto && <motion.span key={`bar-${i}`} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 4.2, ease: "linear" }} className="mt-3 block h-px origin-left bg-ink/40" />}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="relative min-h-[17rem] rounded-2xl border border-rule bg-paper-2 p-6">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, filter: "blur(4px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(4px)" }} transition={{ duration: 0.25 }}>
            <Preview step={step} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
