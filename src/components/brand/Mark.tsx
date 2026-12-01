// Three candidate marks; the user picks one (see /brand). Each is stroke geometry on a 32 grid.
export type MarkVariant = "missing-row" | "dashed-p" | "sealed-sheet";

export function Mark({ variant = "missing-row", size = 28, className = "" }: { variant?: MarkVariant; size?: number; className?: string }) {
  const common = { width: size, height: size, viewBox: "0 0 32 32", fill: "none", className, "aria-hidden": true } as const;
  if (variant === "dashed-p") {
    return (
      <svg {...common}>
        <path d="M9 28V4h8.5a7.5 7.5 0 0 1 0 15H9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0" />
        <path d="M17.5 4a7.5 7.5 0 0 1 0 15" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="3.2 3.6" />
      </svg>
    );
  }
  if (variant === "sealed-sheet") {
    return (
      <svg {...common}>
        <path d="M7 3.5h12l6 6v19H7z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M11 12h10M11 16.5h6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="21.5" cy="23" r="4.5" fill="var(--accent)" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="3" y="3" width="26" height="26" rx="5" stroke="currentColor" strokeWidth="2.5" />
      <path d="M8.5 10h15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <rect x="8.5" y="14.5" width="15" height="3" rx="1.5" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="2.4 2" />
      <path d="M8.5 22h15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export const MARK_MEANING: Record<MarkVariant, string> = {
  "missing-row": "A directory panel with three listings, where the middle one is only an outline: a listing with nothing behind it.",
  "dashed-p": "A P whose bowl is half drawn: a panel that is only partly there.",
  "sealed-sheet": "A record sheet with a seal: the evidence packet a patient walks away with.",
};

export function Wordmark({ variant = "missing-row" }: { variant?: MarkVariant }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <Mark variant={variant} size={26} />
      <span className="font-serif text-[1.45rem] leading-none tracking-tight">Phantom Panel</span>
    </span>
  );
}
