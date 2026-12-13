"use client";

import { ClinicalShell, ServiceContact, useClinicalLanguage } from "../clinical";
import { drapIndex, launchStatus, serviceName } from "../service-details";

export function PrivacyContent() {
  const { language, tr } = useClinicalLanguage();
  const sections = [
    [
      tr("Radar Assistant and voice input", "ریڈار معاون اور آواز"),
      tr("The Radar Assistant matches text on this device and stores chat history in this browser. Use Clear Chat to erase it. If you use the microphone or read-aloud feature, your browser may use its own speech service. DawaiRadar does not upload chat history or microphone recordings.",
        "ریڈار معاون اسی ڈیوائس پر متن تلاش کرتا ہے اور گفتگو براؤزر میں رکھتا ہے۔ اسے مٹانے کے لیے گفتگو صاف کریں۔ مائیک یا آواز میں سننے کی سہولت استعمال کرنے پر براؤزر اپنی اسپیچ سروس استعمال کر سکتا ہے۔ دوائی ریڈار گفتگو یا مائیک کی ریکارڈنگ اپ لوڈ نہیں کرتا۔"),
    ],
    [
      tr("About DawaiRadar", "دوائی ریڈار کے بارے میں"),
      tr("DawaiRadar is headquartered in Peshawar, Khyber Pakhtunkhwa. We serve patients across Pakistan, with pharmacy coverage live in Peshawar and city requests open nationwide.",
        "دوائی ریڈار کا مرکزی دفتر پشاور، خیبر پختونخوا میں ہے۔ ہم پورے پاکستان کے مریضوں کے لیے کام کرتے ہیں۔ اسٹور کی معلومات پشاور میں دستیاب ہیں اور ملک بھر سے شہروں کی درخواستیں لی جاتی ہیں۔"),
    ],
    [
      tr("Searches, requests, and feedback", "تلاش، درخواستیں اور آراء"),
      tr("DawaiRadar records search counts and clicks on WhatsApp inquiries from My Medicine List. If you request a medicine or city, it records the submitted medicine and area or selected city. When you send feedback, it stores your rating and the submitted comments or stock tags.",
        "دوائی ریڈار تلاشوں اور میری ادویات کی فہرست سے واٹس ایپ رابطے کے کلکس کی تعداد درج کرتا ہے۔ درخواست بھیجنے پر دوا اور علاقہ یا منتخب شہر محفوظ ہوتے ہیں۔ رائے بھیجنے پر درجہ بندی، تبصرہ یا اسٹاک کے منتخب ٹیگ محفوظ ہوتے ہیں۔"),
    ],
    [
      tr("Location and pharmacy contact", "مقام اور اسٹور سے رابطہ"),
      tr("With your permission, your browser uses your location to sort pharmacy results. You can also search by neighborhood. Your location and My Medicine List stay on the current page. A WhatsApp stock inquiry includes the medicine names you choose to ask about. You can review the draft before sending it. Your browser stores a stock review link for seven days after a WhatsApp inquiry from My Medicine List.",
        "آپ کی اجازت سے براؤزر قریبی اسٹورز دکھانے کے لیے آپ کا مقام استعمال کرتا ہے۔ آپ محلے کے نام سے بھی تلاش کر سکتے ہیں۔ آپ کا مقام اور آپ کی ادویات کی فہرست اسی صفحے پر رہتے ہیں۔ واٹس ایپ کے مسودے میں صرف وہ ادویات شامل ہوتی ہیں جن کی دستیابی آپ پوچھنا چاہتے ہیں۔ بھیجنے سے پہلے مسودہ دیکھ سکتے ہیں۔ فہرست سے واٹس ایپ پر رابطے کے بعد براؤزر اسٹاک کی رائے کا لنک سات دن تک محفوظ رکھتا ہے۔"),
    ],
    [
      tr("Pharmacy inquiries", "اسٹور سے رابطہ"),
      tr("Your WhatsApp conversation is directly with the pharmacy and is handled under WhatsApp’s and the pharmacy’s privacy practices. DawaiRadar does not receive or store the contents of those conversations, prescriptions, or prescription photos.",
        "واٹس ایپ گفتگو براہ راست اسٹور سے ہوتی ہے اور واٹس ایپ اور اسٹور کی رازداری کے طریقوں کے تحت ہوتی ہے۔ دوائی ریڈار گفتگو، نسخے یا نسخے کی تصاویر وصول یا محفوظ نہیں کرتا۔"),
    ],
    [
      tr("DRAP price ceilings", "ڈی آر اے پی کی زیادہ سے زیادہ قیمتیں"),
      tr("DawaiRadar shows available Drug Regulatory Authority of Pakistan (DRAP) maximum retail prices as a reference for the listed product, strength, and pack size. The pharmacy’s listed price is separate. Check the current DRAP listing and the MRP printed on the exact pack before paying.",
        "دوائی ریڈار درج دوا، طاقت اور پیک سائز کی دستیاب سرکاری زیادہ سے زیادہ قیمت بطور حوالہ دکھاتا ہے۔ اسٹور کی درج قیمت الگ ہے۔ ادائیگی سے پہلے تازہ سرکاری فہرست اور اصل پیک پر چھپی قیمت چیک کریں۔"),
    ],
    [
      tr("Real-time stock and verification", "اسٹاک کی تازہ معلومات اور تصدیق"),
      tr("Stock and verification timestamps reflect the latest partner reports. A verification timestamp does not guarantee current availability or reserve stock. If a listing says Call to Confirm, contact the pharmacy to check the exact pack and quantity. Confirm the price and stock before you travel.",
        "اسٹاک اور تصدیق کا وقت پارٹنر کی آخری رپورٹ کے مطابق ہے۔ تصدیق کا وقت موجودہ دستیابی یا اسٹاک کی بکنگ کی ضمانت نہیں۔ فون پر تصدیق کے لیے اسٹور سے درست پیک اور تعداد معلوم کریں۔ روانگی سے پہلے قیمت اور دستیابی چیک کریں۔"),
    ],
  ];
  return <ClinicalShell><article className="patient-card mx-auto max-w-3xl p-5 sm:p-8">
    <h1 className="text-4xl font-bold tracking-tight">{tr("Privacy Policy", "رازداری کی پالیسی")}</h1>
    <p className="mt-3 font-bold text-emerald-800">{serviceName[language]}</p>
    <p className="mt-1 text-slate-600">{launchStatus[language]}</p>
    <div className="mt-6 space-y-5">{sections.map(([title, text]) => <section key={title}>
      <h2 className="text-lg font-bold">{title}</h2><p className="mt-1 leading-relaxed text-slate-600">{text}</p>
    </section>)}</div>
    <a href={drapIndex} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center font-semibold text-emerald-800 underline underline-offset-4">{tr("DRAP PharmaPrice Index", "سرکاری قیمتوں کی فہرست")}</a>
    <section className="mt-4 border-t border-slate-200 pt-5">
      <h2 className="mb-2 text-lg font-bold">{tr("Official contact", "آفیشل رابطہ")}</h2>
      <ServiceContact />
    </section>
  </article></ClinicalShell>;
}
