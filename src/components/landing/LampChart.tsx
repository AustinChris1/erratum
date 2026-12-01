"use client";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

// Unit chart: 100 switchboard lamps, one per 1% of calls in the JAMA Health Forum audit.
// Lit lamps are the default render; the power-on sequence is an enhancement once in view.
export function LampChart({ lit = 12.4 }: { lit?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  const [phase, setPhase] = useState<"static" | "armed" | "on" | "done">("static");
  const [hover, setHover] = useState<number | null>(null);
  const on = Math.round(lit);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPhase((p) => (p === "static" ? "armed" : p));
  }, []);
  useEffect(() => {
    if (inView && phase === "armed") setPhase("on");
    if (phase !== "on") return;
    const t = setTimeout(() => setPhase("done"), 250 + on * 90 + 700);
    return () => clearTimeout(t);
  }, [inView, phase, on]);

  return (
    <div ref={ref}>
      <div className="grid grid-cols-10 gap-2 sm:gap-2.5" role="img" aria-label={`${lit}% of 5,822 calls produced an appointment: about ${on} lamps out of 100.`}>
        {Array.from({ length: 100 }, (_, i) => {
          const isOn = i < on;
          const dim = phase === "armed" || (phase === "on" && !isOn);
          return (
            <span
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              className={`aspect-square rounded-full transition-[background-color,box-shadow,transform] duration-500 ease-out hover:scale-125 ${dim ? "bg-rule" : isOn ? "bg-caution shadow-[0_0_14px_1px_color-mix(in_oklab,var(--caution)_55%,transparent)]" : "bg-rule"}`}
              style={{ transitionDelay: phase === "on" && isOn ? `${250 + i * 90}ms` : "0ms" }}
            />
          );
        })}
      </div>
      <p className="mt-4 h-5 text-sm text-ink-2">
        {hover === null ? "Each lamp is 1% of the calls, about 58 calls." : hover < on ? <span className="text-ink">Lit: about 58 calls that ended in an appointment.</span> : "Dark: about 58 calls that did not."}
      </p>
    </div>
  );
}
