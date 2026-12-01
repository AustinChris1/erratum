import { Suspense } from "react";
import { CheckClient } from "@/components/CheckClient";

export default function CheckPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-6 pt-12 text-ink-2">Loading search</div>}>
      <CheckClient />
    </Suspense>
  );
}
