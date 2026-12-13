import { cache, Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClinicalShell } from "../../clinical";
import { pharmacyHref, readStorefront } from "../../inventory";
import { JsonLd } from "../../json-ld";
import { pharmacySchema, publicMetadata } from "../../seo";
import { StorefrontNotice, StorefrontView } from "./storefront-view";

type Params = PageProps<"/pharmacy/[slug]">["params"];
const storefrontFor = cache(readStorefront);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await storefrontFor(slug).catch(() => null);
  if (!storefront || storefront.demo) return { title: "Pharmacy | DawaiRadar", robots: { index: false, follow: false } };
  const { pharmacy } = storefront;
  return publicMetadata(pharmacyHref(pharmacy), `${pharmacy.name} · Medicine Stock | DawaiRadar`,
    `Check medicine availability, contact details, and directions for ${pharmacy.name} in ${pharmacy.neighborhood}, ${pharmacy.city ?? "Peshawar"}.`);
}

async function PharmacyContent({ params }: { params: Params }) {
  const { slug } = await params;
  let storefront;
  try {
    storefront = await storefrontFor(slug);
  } catch {
    return <StorefrontNotice status="unavailable" />;
  }
  if (!storefront) notFound();
  return <>
    {!storefront.demo && <JsonLd data={pharmacySchema(storefront.pharmacy)} />}
    <StorefrontView storefront={storefront} />
  </>;
}

export default function PharmacyPage({ params }: { params: Params }) {
  return <ClinicalShell>
    <Suspense fallback={<StorefrontNotice status="loading" />}><PharmacyContent params={params} /></Suspense>
  </ClinicalShell>;
}
