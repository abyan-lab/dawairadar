import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | DawaiRadar Peshawar",
  description: "Privacy information for DawaiRadar, Peshawar's pharmacy stock and DRAP price directory.",
};

export default function PrivacyPage() {
  return <main className="min-h-screen bg-slate-950 px-5 py-12 text-slate-100 sm:px-8"><article className="mx-auto max-w-3xl">
    <Link href="/" className="text-sm font-bold">✳ Dawai<span className="text-emerald-400">Radar</span></Link>
    <p className="mt-12 text-xs font-semibold uppercase tracking-[.18em] text-emerald-400">Privacy</p>
    <h1 className="mt-2 text-4xl font-semibold tracking-tight">Privacy Policy</h1>
    <p className="mt-3 text-sm text-slate-400">Last updated December 13, 2026</p>
    <div className="mt-9 space-y-7 text-[15px] leading-7 text-slate-300">
      <section><h2 className="text-lg font-semibold text-slate-100">About DawaiRadar</h2><p className="mt-2">DawaiRadar is a pharmacy stock and DRAP price directory for Peshawar, Pakistan. It helps people find medicine listings, nearby pharmacies, availability information, and listed prices alongside available DRAP maximum retail price information.</p></section>
      <section><h2 className="text-lg font-semibold text-slate-100">Information we handle</h2><p className="mt-2">The directory displays pharmacy and medicine information supplied by participating pharmacies or maintained for the service. Search terms and filters are used to show matching listings. DawaiRadar does not ask users to create a patient profile and does not store medical records, diagnoses, prescriptions, or health histories.</p></section>
      <section><h2 className="text-lg font-semibold text-slate-100">Pharmacy inquiries</h2><p className="mt-2">When you choose to contact a pharmacy, DawaiRadar opens a WhatsApp link to that pharmacy using the contact details provided for its listing. Your conversation is directly with the pharmacy and is handled under WhatsApp’s and the pharmacy’s applicable privacy practices. DawaiRadar does not receive or store the contents of those conversations.</p></section>
      <section><h2 className="text-lg font-semibold text-slate-100">Location, pickup, and city requests</h2><p className="mt-2">With your permission, your browser uses your location to sort pharmacy results. DawaiRadar keeps your location and medicine basket in the current page. Opening an Express Pickup draft shares the selected medicines and, when enabled, your map pin with WhatsApp. You can review the draft before sending it to the pharmacy. When you request a city, DawaiRadar records the selected city and submission time.</p></section>
      <section><h2 className="text-lg font-semibold text-slate-100">Accuracy and availability</h2><p className="mt-2">Stock and price information is provided as a convenience and may change. Confirm availability, price, and any medicine-related questions with the pharmacy or a qualified healthcare professional before making a decision.</p></section>
      <section><h2 className="text-lg font-semibold text-slate-100">Contact</h2><p className="mt-2">For questions about this policy or a listing, contact the DawaiRadar team through the contact information published on the service.</p></section>
    </div>
    <footer className="mt-12 border-t border-white/10 pt-5 text-xs text-slate-500">DawaiRadar · Peshawar, Pakistan</footer>
  </article></main>;
}
