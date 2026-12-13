"use client";

import { ClinicalShell, useClinicalLanguage } from "../clinical";

export function PrivacyContent() {
  const { tr } = useClinicalLanguage();
  const sections = [
    [
      tr("About DawaiRadar", "دوائی ریڈار کے بارے میں"),
      tr("DawaiRadar helps people find medicine listings, pharmacy stock, and listed prices alongside available DRAP limits in Peshawar, Pakistan.",
        "دوائی ریڈار پشاور میں ادویات، میڈیکل اسٹورز کے اسٹاک اور درج قیمتوں کے ساتھ دستیاب سرکاری قیمتیں دکھاتا ہے۔"),
    ],
    [
      tr("Searches, requests, and feedback", "تلاش، درخواستیں اور آراء"),
      tr("DawaiRadar records search counts and WhatsApp pickup clicks. If you request a medicine or city, it records the submitted medicine and area or selected city. When you send feedback, it stores your rating and the submitted comments or stock tags.",
        "دوائی ریڈار تلاشوں اور واٹس ایپ پک اَپ کلکس کی تعداد درج کرتا ہے۔ درخواست بھیجنے پر دوا اور علاقہ یا منتخب شہر محفوظ ہوتے ہیں۔ رائے بھیجنے پر درجہ بندی، تبصرہ یا اسٹاک کے منتخب ٹیگ محفوظ ہوتے ہیں۔"),
    ],
    [
      tr("Location and pickup", "مقام اور پک اَپ"),
      tr("With your permission, your browser uses your location to sort pharmacy results. DawaiRadar keeps your location and basket in the current page. Opening an Express Pickup draft shares the selected medicines and, when enabled, your map pin with WhatsApp. You can review the draft before sending it. This browser stores a pickup review link that expires after seven days.",
        "آپ کی اجازت سے براؤزر قریبی اسٹورز دکھانے کے لیے آپ کا مقام استعمال کرتا ہے۔ آپ کا مقام اور ادویات کی لسٹ اسی صفحے پر رہتے ہیں۔ واٹس ایپ کا مسودہ کھولنے پر منتخب ادویات اور، اگر فعال ہو، مقام کا پن واٹس ایپ کو ملتا ہے۔ بھیجنے سے پہلے مسودہ دیکھ سکتے ہیں۔ براؤزر پک اَپ پر رائے دینے کا لنک محفوظ کرتا ہے جو سات دن بعد ختم ہو جاتا ہے۔"),
    ],
    [
      tr("Pharmacy inquiries", "اسٹور سے رابطہ"),
      tr("Your WhatsApp conversation is directly with the pharmacy and is handled under WhatsApp’s and the pharmacy’s privacy practices. DawaiRadar does not receive or store the contents of those conversations, prescriptions, or prescription photos.",
        "واٹس ایپ گفتگو براہ راست اسٹور سے ہوتی ہے اور واٹس ایپ اور اسٹور کی رازداری کے طریقوں کے تحت ہوتی ہے۔ دوائی ریڈار گفتگو، نسخے یا نسخے کی تصاویر وصول یا محفوظ نہیں کرتا۔"),
    ],
    [
      tr("Accuracy and availability", "درستگی اور دستیابی"),
      tr("Stock and prices may change. Confirm availability, price, and medicine questions with the pharmacy or a qualified healthcare professional before making a decision.",
        "اسٹاک اور قیمت بدل سکتے ہیں۔ فیصلہ کرنے سے پہلے دستیابی، قیمت اور دوا سے متعلق معلومات اسٹور یا اہل طبی ماہر سے معلوم کریں۔"),
    ],
    [
      tr("Contact", "رابطہ"),
      tr("For questions about this policy or a listing, contact the DawaiRadar team through the contact information published on the service.",
        "اس پالیسی یا کسی اندراج کے بارے میں سوال ہو تو سروس پر درج رابطے کے ذریعے دوائی ریڈار کی ٹیم سے بات کریں۔"),
    ],
  ];
  return <ClinicalShell><article className="patient-card mx-auto max-w-3xl p-5 sm:p-8">
    <h1 className="text-4xl font-bold tracking-tight">{tr("Privacy Policy", "رازداری کی پالیسی")}</h1>
    <div className="mt-6 space-y-5">{sections.map(([title, text]) => <section key={title}>
      <h2 className="text-lg font-bold">{title}</h2><p className="mt-1 leading-relaxed text-slate-600">{text}</p>
    </section>)}</div>
  </article></ClinicalShell>;
}
