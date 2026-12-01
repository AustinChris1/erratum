import { Suspense } from "react";
import { PacketClient } from "@/components/evidence/PacketClient";

async function Loader({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <PacketClient roleId={decodeURIComponent(roleId)} />;
}

export default function PacketPage({ params }: PageProps<"/packet/[roleId]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-6 pt-12 text-ink-2">Building packet</div>}>
      <Loader params={params} />
    </Suspense>
  );
}
