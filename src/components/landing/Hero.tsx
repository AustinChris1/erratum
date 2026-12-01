"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";
import { ArrowRight, ScrollText } from "lucide-react";
import switchboard from "../../../public/images/switchboard.webp";
import { DirectoryDemo, type DemoRow } from "./DirectoryDemo";

const ease = [0.16, 1, 0.3, 1] as const;

export function Hero({ rows }: { rows: DemoRow[] }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(".hero-photo", { yPercent: 12, scale: 1.08, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero-card", { yPercent: -18, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pb-20 pt-12 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pt-20">
      <div className="relative z-10">
        <motion.h1 initial={{ opacity: 0, y: 18, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, ease }} className="font-serif text-[clamp(3rem,7vw,5.6rem)] leading-[0.95] tracking-[-0.02em] text-balance">
          Your plan lists them. <span className="italic text-accent">Can you reach them?</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease }} className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2">
          Insurers publish directories of clinicians who often can&apos;t be reached. Erratum checks one listing against federal records and gives you the evidence, ready for your plan or your state regulator.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.28, ease }} className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/check" className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-paper transition-[transform,box-shadow] hover:shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] active:scale-[0.97]">
            Check a listing <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
          </Link>
          <Link href="/method" className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink">
            <ScrollText size={17} /> How we check
          </Link>
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} className="mt-10 max-w-md border-t border-rule pt-4 text-sm text-ink-2">
          <span className="font-serif text-base italic text-ink">erratum</span> (eh-RAH-tum), <span className="italic">n.</span> the note that a published line is wrong. This is that note for one listing.
        </motion.p>
      </div>

      <div className="relative">
        <motion.figure initial={{ opacity: 0, clipPath: "inset(12% 8% 12% 8% round 16px)" }} animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 16px)" }} transition={{ duration: 1.2, ease }} className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-paper-2">
          <Image src={switchboard} alt="Telephone operators connecting calls at a Bell System switchboard" priority placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="hero-photo photo-ink h-full w-full object-cover" />
          <figcaption className="absolute bottom-3 right-3 rounded-full bg-paper/85 px-3 py-1 text-[11px] text-ink-2 backdrop-blur">Bell System switchboard. U.S. National Archives</figcaption>
        </motion.figure>
        {rows.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.45, ease }} className="hero-card relative z-10 -mt-24 ml-auto w-[92%] sm:-mt-32 lg:ml-8 lg:mr-0 lg:w-[94%]">
            <DirectoryDemo rows={rows} />
          </motion.div>
        )}
      </div>
    </section>
  );
}
