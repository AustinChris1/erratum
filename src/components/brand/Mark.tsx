// The mark: a directory panel of three lines where the middle one is set apart as the line that is wrong.
export function Mark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <rect x="3" y="3" width="26" height="26" rx="5" stroke="currentColor" strokeWidth="2.5" />
      <path d="M8.5 10h15M8.5 22h15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <rect x="8.5" y="14" width="15" height="4" rx="2" stroke="var(--accent)" strokeWidth="1.8" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <Mark size={26} />
      <span className="font-serif text-[1.45rem] leading-none tracking-tight">Erratum</span>
    </span>
  );
}
