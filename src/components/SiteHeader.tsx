"use client";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Wordmark } from "./brand/Mark";
import { isAnon } from "./anon";

export function SiteHeader() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    isAnon();
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("erratum-theme", next ? "dark" : "light");
    } catch {}
  };
  return (
    <header className="no-print sticky top-0 z-30 border-b border-rule bg-paper/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Link href="/" aria-label="Erratum home">
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/check" className="whitespace-nowrap rounded-md px-2 py-2 sm:px-3 text-ink-2 hover:bg-paper-2 hover:text-ink transition-colors">Check a listing</Link>
          <Link href="/docs" className="whitespace-nowrap rounded-md px-2 py-2 sm:px-3 text-ink-2 hover:bg-paper-2 hover:text-ink transition-colors">Docs</Link>
          <Link href="/method" className="hidden sm:inline-block rounded-md px-3 py-2 text-ink-2 hover:bg-paper-2 hover:text-ink transition-colors">Method</Link>
          <button onClick={toggle} aria-label="Toggle dark mode" className="ml-1 rounded-md p-2 text-ink-2 hover:bg-paper-2 hover:text-ink transition-colors">
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </nav>
      </div>
    </header>
  );
}
