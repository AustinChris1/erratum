"use client";
import { motion } from "motion/react";
import { CountUp } from "./CountUp";

export function FileBars({ rows }: { rows: { label: string; value: number; note: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="mt-10 divide-y divide-rule border-y border-rule">
      {rows.map((r, i) => (
        <li key={r.label} className="grid items-center gap-3 py-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_6rem]">
          <div>
            <p className="text-lg">{r.label}</p>
            <p className="text-sm text-ink-2">{r.note}</p>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-paper-2">
            <motion.div initial={{ scaleX: 0 }} whileInView={{ scaleX: r.value / max }} viewport={{ once: true, margin: "-15% 0px" }} transition={{ duration: 1.1, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }} className="h-full origin-left rounded-full bg-ink" />
          </div>
          <p className="font-serif text-4xl md:text-right"><CountUp to={r.value} decimals={1} suffix="%" /></p>
        </li>
      ))}
    </ul>
  );
}
