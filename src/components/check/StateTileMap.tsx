"use client";
import { motion } from "motion/react";
import { useState } from "react";

// Standard 12x8 US tile grid; one tile per state plus DC.
const GRID: Record<string, [number, number]> = {
  AK: [0, 0], ME: [11, 0], VT: [10, 1], NH: [11, 1],
  WA: [1, 2], ID: [2, 2], MT: [3, 2], ND: [4, 2], MN: [5, 2], IL: [6, 2], WI: [7, 2], MI: [8, 2], NY: [9, 2], RI: [10, 2], MA: [11, 2],
  OR: [1, 3], NV: [2, 3], WY: [3, 3], SD: [4, 3], IA: [5, 3], IN: [6, 3], OH: [7, 3], PA: [8, 3], NJ: [9, 3], CT: [10, 3],
  CA: [1, 4], UT: [2, 4], CO: [3, 4], NE: [4, 4], MO: [5, 4], KY: [6, 4], WV: [7, 4], VA: [8, 4], MD: [9, 4], DE: [10, 4],
  AZ: [2, 5], NM: [3, 5], KS: [4, 5], AR: [5, 5], TN: [6, 5], NC: [7, 5], SC: [8, 5], DC: [9, 5],
  OK: [4, 6], LA: [5, 6], MS: [6, 6], AL: [7, 6], GA: [8, 6],
  HI: [0, 7], TX: [4, 7], FL: [9, 7],
};

export function StateTileMap({ counts, value, onPick }: { counts: Record<string, number>; value: string; onPick: (s: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...Object.values(counts));
  const shade = (n: number) => (n ? 0.12 + 0.88 * (Math.log(n + 1) / Math.log(max + 1)) : 0);
  const focus = hover ?? value;
  return (
    <div>
      <div className="relative grid grid-cols-12 gap-1 sm:gap-1.5" role="radiogroup" aria-label="Choose a state">
        {Object.entries(GRID).map(([st, [x, y]]) => {
          const n = counts[st] ?? 0;
          const selected = value === st;
          return (
            <motion.button
              key={st}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${st}, ${n.toLocaleString()} listings`}
              onClick={() => onPick(st)}
              onMouseEnter={() => setHover(st)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(st)}
              onBlur={() => setHover(null)}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.12, zIndex: 2 }}
              whileTap={{ scale: 0.94 }}
              transition={{ delay: (x + y) * 0.025, type: "spring", stiffness: 420, damping: 24 }}
              style={{ gridColumnStart: x + 1, gridRowStart: y + 1 }}
              className={`relative aspect-square rounded-md text-[10px] font-medium sm:text-xs ${selected ? "ring-2 ring-accent ring-offset-2 ring-offset-paper" : ""}`}
            >
              <span className="absolute inset-0 rounded-md bg-ink" style={{ opacity: shade(n) }} />
              <span className="absolute inset-0 rounded-md border border-rule" />
              <span className={`relative ${shade(n) > 0.5 ? "text-paper" : "text-ink"}`}>{st}</span>
            </motion.button>
          );
        })}
      </div>
      <p className="mt-3 h-5 text-sm text-ink-2" aria-live="polite">
        {focus ? <><span className="font-medium text-ink">{focus}</span>: {(counts[focus] ?? 0).toLocaleString()} listings in the snapshot</> : "Darker states have more listings. Tap one to search it."}
      </p>
    </div>
  );
}
