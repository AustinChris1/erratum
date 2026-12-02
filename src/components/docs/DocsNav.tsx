"use client";
import { useEffect, useState } from "react";

export type DocsSection = { id: string; label: string; group: string };

// Sidebar with scroll-spy: the section nearest the top of the viewport is marked current.
export function DocsNav({ sections }: { sections: DocsSection[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);
  const groups = [...new Set(sections.map((s) => s.group))];
  return (
    <nav aria-label="Documentation" className="text-sm">
      {groups.map((g) => (
        <div key={g} className="mb-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-2">{g}</p>
          <ul className="space-y-0.5 border-l border-rule">
            {sections.filter((s) => s.group === g).map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined} className={`-ml-px block border-l py-1.5 pl-4 transition-colors ${active === s.id ? "border-accent font-medium text-ink" : "border-transparent text-ink-2 hover:border-ink-2 hover:text-ink"}`}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
