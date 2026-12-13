import { StorefrontNotice } from "./storefront-view";
import { ClinicalShell } from "../../clinical";

export default function PharmacyNotFound() {
  return <ClinicalShell><StorefrontNotice status="missing" /></ClinicalShell>;
}
