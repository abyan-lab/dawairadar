import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ClinicalShell } from "../../clinical";
import { readStorefront } from "../../inventory";
import { StorefrontNotice, StorefrontView } from "./storefront-view";

type Params = PageProps<"/pharmacy/[slug]">["params"];

async function PharmacyContent({ params }: { params: Params }) {
  const { slug } = await params;
  let storefront;
  try {
    storefront = await readStorefront(slug);
  } catch {
    return <StorefrontNotice status="unavailable" />;
  }
  if (!storefront) notFound();
  return <StorefrontView storefront={storefront} />;
}

export default function PharmacyPage({ params }: { params: Params }) {
  return <ClinicalShell>
    <Suspense fallback={<StorefrontNotice status="loading" />}><PharmacyContent params={params} /></Suspense>
  </ClinicalShell>;
}
