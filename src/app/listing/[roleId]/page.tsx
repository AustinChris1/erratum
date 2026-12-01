import { Suspense } from "react";
import { ListingClient } from "@/components/evidence/ListingClient";

async function Loader({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  return <ListingClient roleId={decodeURIComponent(roleId)} />;
}

export default function ListingPage({ params }: PageProps<"/listing/[roleId]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-6 pt-12 text-ink-2">Opening listing</div>}>
      <Loader params={params} />
    </Suspense>
  );
}
