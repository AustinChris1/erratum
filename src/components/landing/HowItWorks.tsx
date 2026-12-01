"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FileSearch, Fingerprint, FolderCheck } from "lucide-react";

const STEPS = [
  { icon: FileSearch, title: "Find the listing", body: "Pick specialty and state, narrow by ZIP, city or name. Search runs on a dated copy of the insurer's public directory." },
  { icon: Fingerprint, title: "Check it against federal records", body: "The listing is re-fetched live, then compared with the NPI registry, the OIG exclusion list and phone numbering rules." },
  { icon: FolderCheck, title: "Keep the evidence", body: "A packet with the directory row, retrieval times, SHA-256 hashes and what the No Surprises Act does and does not cover." },
];

export function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(".hiw-line", { scaleX: 0 }, { scaleX: 1, ease: "none", transformOrigin: "left center", scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 60%", scrub: 0.6 } });
      gsap.utils.toArray<HTMLElement>(".hiw-step").forEach((el, i) => {
        gsap.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", delay: i * 0.08, scrollTrigger: { trigger: el, start: "top 85%" } });
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={root} className="relative mt-10">
      <div className="hiw-line absolute left-[8%] right-[8%] top-7 hidden h-px bg-ink/30 sm:block" />
      <ol className="relative grid gap-8 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="hiw-step">
            <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-rule bg-paper">
              <s.icon size={22} />
            </span>
            <p className="mt-4 font-mono text-xs text-ink-2">0{i + 1}</p>
            <h3 className="mt-1 font-serif text-2xl">{s.title}</h3>
            <p className="mt-2 text-ink-2">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
