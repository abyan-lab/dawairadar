import { MessageCircle, Navigation, Phone } from "lucide-react";
import { counterAvailabilityUrl, pharmacyDirectionsUrl, type Pharmacy } from "./inventory";
import type { Language } from "./patient-copy";

export function PharmacyActions({ pharmacy, medicines = [], language, demo, primary, storefront, onWhatsApp }: {
  pharmacy: Pharmacy;
  medicines?: readonly string[];
  language: Language;
  demo?: boolean;
  primary?: boolean;
  storefront?: boolean;
  onWhatsApp?: () => void;
}) {
  const urdu = language === "ur";
  const map = pharmacyDirectionsUrl(pharmacy);
  const whatsapp = demo ? null : counterAvailabilityUrl(pharmacy, medicines, language);
  return <>
    {map && <a className="button button-outlined" href={map} target="_blank" rel="noreferrer">
      <Navigation size={17} aria-hidden="true" />{urdu ? "راستہ دیکھیں" : storefront ? "Google Maps Directions" : "Directions"}
    </a>}
    {pharmacy.phone && !demo && <a className="button button-outlined" href={`tel:+${pharmacy.phone}`}>
      <Phone size={17} aria-hidden="true" />{urdu ? "اسٹور کو فون کریں" : "Call Store"}
    </a>}
    {whatsapp && <a className={`button ${primary ? "button-primary" : "button-outlined"}`} href={whatsapp} target="_blank" rel="noreferrer" onClick={onWhatsApp}>
      <MessageCircle size={18} aria-hidden="true" />{urdu ? "واٹس ایپ پر پوچھیں" : storefront ? "Contact on WhatsApp" : "WhatsApp"}
    </a>}
  </>;
}
