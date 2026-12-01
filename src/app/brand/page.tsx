import { Mark, MARK_MEANING, type MarkVariant } from "@/components/brand/Mark";

const VARIANTS: MarkVariant[] = ["missing-row", "dashed-p", "sealed-sheet"];

export default function Brand() {
  return (
    <div className="mx-auto max-w-5xl px-6 pt-12">
      <h1 className="font-serif text-5xl">Mark candidates</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {VARIANTS.map((v) => (
          <div key={v} className="overflow-hidden rounded-xl border border-rule">
            {[["bg-[#f3f0e8] text-[#15171a]", ""], ["bg-[#101214] text-[#ebe7de] dark", "dark"]].map(([cls, k]) => (
              <div key={k} className={`${cls} flex items-end gap-5 p-6`}>
                <Mark variant={v} size={96} />
                <Mark variant={v} size={32} />
                <Mark variant={v} size={16} />
              </div>
            ))}
            <div className="p-4"><p className="font-mono text-xs">{v}</p><p className="mt-1 text-sm text-ink-2">{MARK_MEANING[v]}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}
