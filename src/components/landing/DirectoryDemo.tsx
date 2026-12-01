"use client";
import { motion, useReducedMotion } from "motion/react";
import { CheckCircle2, Info, AlertTriangle, XCircle } from "lucide-react";
import { useEffect, useState } from "react";

export type DemoRow = { label: string; sub: string; finding: string; level: "ok" | "info" | "caution" | "problem" };
const ICON = { ok: CheckCircle2, info: Info, caution: AlertTriangle, problem: XCircle };
const CLS = { ok: "text-ok", info: "text-info", caution: "text-caution", problem: "text-problem" };

// Animates the product's real mechanic: a scan line passes each directory row and leaves its finding.
export function DirectoryDemo({ rows }: { rows: DemoRow[] }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(reduce ? rows.length : 0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setStep((s) => (s >= rows.length + 3 ? 0 : s + 1)), 900);
    return () => clearInterval(id);
  }, [reduce, rows.length]);
  return (
    <div className="relative rounded-xl border border-rule bg-card shadow-[0_1px_0_var(--rule),0_20px_40px_-24px_rgba(0,0,0,0.25)]">
      <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-2">Insurer directory · psychiatry</p>
        <p className="font-mono text-[11px] text-ink-2">checking {Math.min(step, rows.length)}/{rows.length}</p>
      </div>
      <ul className="divide-y divide-rule">
        {rows.map((r, i) => {
          const shown = step > i;
          const active = step === i;
          const Icon = ICON[r.level];
          return (
            <li key={r.label + i} className="relative px-4 py-3">
              {active && <motion.span layoutId="scan" className="absolute inset-0 bg-ink/[0.04]" transition={{ type: "spring", stiffness: 300, damping: 30 }} />}
              <div className="relative flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.label}</p>
                  <p className="truncate font-mono text-[11px] text-ink-2">{r.sub}</p>
                </div>
                <motion.p initial={false} animate={{ opacity: shown ? 1 : 0, x: shown ? 0 : 6 }} transition={{ duration: 0.25 }} className={`flex shrink-0 items-center gap-1.5 text-xs ${CLS[r.level]}`}>
                  <Icon size={14} /> {r.finding}
                </motion.p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
