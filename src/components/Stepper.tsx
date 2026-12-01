"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { FileCheck2, ScanSearch, Search } from "lucide-react";

const STEPS = [
  { key: "find", label: "Find the listing", icon: Search },
  { key: "check", label: "Check the records", icon: ScanSearch },
  { key: "keep", label: "Keep the evidence", icon: FileCheck2 },
] as const;

export function Stepper({ current, hrefs = {} }: { current: 0 | 1 | 2; hrefs?: Partial<Record<0 | 1 | 2, string>> }) {
  return (
    <nav aria-label="Progress" className="no-print">
      <ol className="flex items-center gap-2 text-sm">
        {STEPS.map((s, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          const body = (
            <span className={`relative inline-flex items-center gap-2 rounded-full px-3 py-1.5 transition-colors ${state === "now" ? "text-paper" : state === "done" ? "text-ink hover:bg-paper-2" : "text-ink-2"}`}>
              {state === "now" && <motion.span layoutId="stepper-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <s.icon size={15} className="relative" />
              <span className="relative hidden sm:inline">{s.label}</span>
            </span>
          );
          const href = hrefs[i as 0 | 1 | 2];
          return (
            <li key={s.key} className="flex items-center gap-2" aria-current={state === "now" ? "step" : undefined}>
              {href && state === "done" ? <Link href={href}>{body}</Link> : body}
              {i < STEPS.length - 1 && <span className={`h-px w-6 sm:w-10 ${i < current ? "bg-ink" : "bg-rule"}`} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
