"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Stamp } from "lucide-react";
import medical from "../../../public/images/listing-medical.webp";

export type SceneExample = { place: string; specialty: string; phone: string; finding: string; detail: string };

// The one authored moment: an erratum slip lands on a 1952 directory line, then on a 2026 listing.
export function ErratumScene({ example }: { example: SceneExample | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 768px)", () => {
      setAnimated(true);
      gsap.set(".beat", { autoAlpha: 0, y: 24 });
      gsap.set(".beat-1", { autoAlpha: 1, y: 0 });
      gsap.set([".slip-1", ".card-2026", ".slip-2", ".stamp-2"], { autoAlpha: 0 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=220%", scrub: 0.7, pin: true } });
      tl.fromTo(".slip-1", { yPercent: -160, rotate: -14, autoAlpha: 0 }, { yPercent: 0, rotate: -3, autoAlpha: 1, duration: 1, ease: "power3.out" })
        .to(".beat-1", { autoAlpha: 0, y: -24, duration: 0.4 }, "<0.3")
        .to(".beat-2", { autoAlpha: 1, y: 0, duration: 0.4 }, "<0.1")
        .fromTo(".page-1952", { filter: "blur(0px)" }, { filter: "blur(2px)", scale: 0.94, yPercent: -6, duration: 0.8 }, "+=0.4")
        .fromTo(".card-2026", { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, ease: "power3.out" }, "<")
        .to(".beat-2", { autoAlpha: 0, y: -24, duration: 0.4 }, "<")
        .to(".beat-3", { autoAlpha: 1, y: 0, duration: 0.4 }, "<0.2")
        .fromTo(".slip-2", { yPercent: -140, rotate: 12, autoAlpha: 0 }, { yPercent: 0, rotate: 2, autoAlpha: 1, duration: 0.9, ease: "back.out(1.4)" })
        .fromTo(".stamp-2", { scale: 1.8, autoAlpha: 0, rotate: -18 }, { scale: 1, autoAlpha: 1, rotate: -8, duration: 0.35, ease: "power4.in" });
      return () => setAnimated(false);
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden border-y border-rule bg-paper-2">
      <div className={`mx-auto grid max-w-6xl ${animated ? "min-h-svh" : ""} items-center gap-10 px-6 py-20 md:grid-cols-[0.9fr_1.1fr]`}>
        <div className={`relative ${animated ? "min-h-64" : ""}`}>
          <div className={`beat beat-1 ${animated ? "absolute inset-0" : ""}`}>
            <h2 className="font-serif text-[clamp(2.4rem,4.5vw,3.8rem)] leading-none tracking-[-0.02em]">Directories have always gone stale.</h2>
            <p className="mt-4 max-w-md text-ink-2">Kannapolis, North Carolina, 1952. Under &ldquo;Oxygen, Medical&rdquo; the phone book lists two funeral homes. In much of 1950s America, funeral homes ran the ambulances. Time made the line wrong.</p>
          </div>
          <div className={`beat beat-2 ${animated ? "absolute inset-0" : "mt-10"}`}>
            <h2 className="font-serif text-[clamp(2.4rem,4.5vw,3.8rem)] leading-none tracking-[-0.02em]">Printers fixed it with a slip of paper.</h2>
            <p className="mt-4 max-w-md text-ink-2">An erratum, tipped in over the wrong line. It does not argue. It says what the record shows, and when.</p>
          </div>
          <div className={`beat beat-3 ${animated ? "absolute inset-0" : "mt-10"}`}>
            <h2 className="font-serif text-[clamp(2.4rem,4.5vw,3.8rem)] leading-none tracking-[-0.02em]">Insurer directories need the same slip.</h2>
            <p className="mt-4 max-w-md text-ink-2">Erratum attaches one to a single listing, using the NPI registry, the OIG exclusion list and the listing&apos;s own published data.</p>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <figure className="page-1952 relative overflow-hidden rounded-xl bg-[#ece6d8] p-3 shadow-[0_24px_48px_-28px_rgba(0,0,0,0.45)]">
            <Image src={medical} alt="1952 Kannapolis telephone directory: the Oxygen, Medical heading listing two funeral homes" placeholder="blur" sizes="(min-width: 768px) 560px, 100vw" className="h-auto w-full mix-blend-multiply" />
            <figcaption className="mt-2 px-1 text-[11px] text-[#5a5446]">Telephone Directory, Kannapolis and China Grove, N.C., 1952, p. 93. Digital Public Library of America</figcaption>
            <div className="slip-1 paper-slip absolute left-[6%] top-[34%] w-[70%] -rotate-3 rounded-sm px-3 py-2 text-[#2a2620] sm:left-[8%] sm:top-[52%] sm:w-[62%] sm:px-4 sm:py-3">
              <p className="font-serif text-lg italic leading-none">Erratum</p>
              <p className="mt-1 text-[12px] leading-snug sm:text-[13px]">A listing is only as current as the last person who checked it.</p>
            </div>
          </figure>

          {example && (
            <div className="card-2026 relative -mt-16 ml-auto w-[90%] rounded-xl border border-rule bg-card p-5 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.4)] md:absolute md:bottom-[-6%] md:right-[-4%] md:mt-0 md:w-[82%]">
              <p className="text-sm font-medium">{example.specialty} listing, {example.place}</p>
              <p className="font-mono text-xs text-ink-2">Cigna directory, retrieved 2026 · {example.phone}</p>
              <div className="slip-2 paper-slip relative mt-4 rotate-2 rounded-sm px-4 py-3 text-[#2a2620]">
                <p className="font-serif text-lg italic leading-none">Erratum</p>
                <p className="mt-1 text-[13px] font-medium">{example.finding}</p>
                <p className="text-[12px] leading-snug text-[#5a5446]">{example.detail}</p>
                <span className="stamp-2 absolute -right-3 -top-4 inline-flex rotate-[-8deg] items-center gap-1 rounded-md border-2 border-[#b0301c] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#b0301c]">
                  <Stamp size={12} /> Checked
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
