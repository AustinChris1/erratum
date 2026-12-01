"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const POINTS = [
  { year: "Oct 2026", label: "JAMA Health Forum audit and CMS proposed rule CMS-4214-P", now: false },
  { year: "Today", label: "A patient needs an appointment this week", now: true },
  { year: "CY 2028", label: "Medicare Advantage 90-day directory verification begins", now: false },
  { year: "CY 2029", label: "Public directory accuracy scores required", now: false },
];

export function Timeline() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(".tl-line", { scaleX: 0 }, { scaleX: 1, transformOrigin: "left center", ease: "none", scrollTrigger: { trigger: root.current, start: "top 80%", end: "top 35%", scrub: 0.5 } });
      gsap.fromTo(".tl-point", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.6, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%" } });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={root} className="relative mt-10">
      <div className="tl-line absolute left-0 right-0 top-[9px] hidden h-px bg-ink/40 md:block" />
      <ol className="relative grid gap-8 md:grid-cols-4">
        {POINTS.map((p) => (
          <li key={p.year} className="tl-point">
            <span className={`relative block h-[19px] w-[19px] rounded-full border-2 ${p.now ? "border-accent bg-accent" : "border-ink bg-paper"}`}>
              {p.now && <span className="absolute inset-0 animate-ping rounded-full bg-accent/50" />}
            </span>
            <p className={`mt-4 font-serif text-3xl ${p.now ? "text-accent" : ""}`}>{p.year}</p>
            <p className="mt-1 max-w-[16rem] text-sm text-ink-2">{p.label}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
