"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FileUp, ShieldCheck } from "lucide-react";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ClinicalShell, jsonRequest, useClinicalLanguage } from "../../clinical";
import { formatPkr } from "../../inventory";
import { areaLabel } from "../../patient-copy";
import type { InventoryEntry, PartnerDashboard } from "../../release";
import { StockTrust, useStockClock } from "../../trust";
import { pastedRows, previewStock, sheetRows } from "../bulk-stock";

function Dashboard() {
  const { language, tr } = useClinicalLanguage();
  const { token } = useParams<{ token: string }>();
  const [state, setState] = useState<{ dashboard?: PartnerDashboard; error?: "token" | "server" }>({});
  const [text, setText] = useState("");
  const [upload, setUpload] = useState<{ name: string; rows: Awaited<ReturnType<typeof sheetRows>> } | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"file" | "limit" | "failed" | "saved" | "reload" | null>(null);
  const now = useStockClock();
  const ready = state.dashboard;
  const preview = useMemo(() => ready ? previewStock(upload?.rows ?? pastedRows(text), ready.catalog) : null, [ready, text, upload]);
  const matched = preview?.rows.filter((row) => row.medicine && !row.issue) ?? [];

  useEffect(() => {
    let active = true;
    void jsonRequest<PartnerDashboard>("/api/partner/dashboard", "POST", { token })
      .then((dashboard) => { if (active) setState({ dashboard }); })
      .catch((error: Error) => { if (active) setState({ error: error.message.includes("invalid") ? "token" : "server" }); });
    return () => { active = false; };
  }, [token]);

  async function chooseFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setStatus(null);
    try {
      setUpload({ name: file.name, rows: await sheetRows(file) });
      setText("");
    } catch (error) {
      setUpload(null);
      setStatus(error instanceof RangeError && error.message === "rows" ? "limit" : "file");
    } finally {
      setReading(false);
    }
  }

  async function publish() {
    if (!ready || !matched.length || preview?.exceeded || busy || reading) return;
    setBusy(true);
    setStatus(null);
    try {
      const saved = await jsonRequest<{ lastSyncedAt: string }>("/api/partner/bulk-sync", "POST", {
        token,
        items: matched.flatMap(({ medicine, inStock, price }) => medicine ? [{ medicine_id: medicine.id, in_stock: inStock, price }] : []),
      });
      setState({ dashboard: { ...ready, pharmacy: { ...ready.pharmacy, last_synced_at: saved.lastSyncedAt } } });
      setText("");
      setUpload(null);
      try {
        const dashboard = await jsonRequest<PartnerDashboard>("/api/partner/dashboard", "POST", { token });
        setState({ dashboard });
        setStatus("saved");
      } catch { setStatus("reload"); }
    } catch { setStatus("failed"); }
    finally { setBusy(false); }
  }

  async function toggle(entry: InventoryEntry) {
    if (!ready || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      await jsonRequest("/api/partner/toggle", "POST", { token, inventoryId: entry.id, inStock: !entry.in_stock });
      setState({ dashboard: { ...ready, inventory: ready.inventory.map((item) => item.id === entry.id ? { ...item, in_stock: !item.in_stock } : item) } });
    } catch { setStatus("failed"); }
    finally { setBusy(false); }
  }

  if (!ready) return <ClinicalShell><section className="patient-card max-w-xl p-5">
    <h1 className="text-2xl font-bold">{tr("Store dashboard", "اسٹور ڈیش بورڈ")}</h1>
    <p role="status" className="mt-2 text-slate-600">{state.error === "token"
      ? tr("This partner code is invalid or inactive.", "پارٹنر کوڈ غلط ہے یا فعال نہیں۔")
      : state.error ? tr("The dashboard is unavailable. Try again shortly.", "ڈیش بورڈ دستیاب نہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔")
        : tr("Loading pharmacy stock…", "اسٹاک لوڈ ہو رہا ہے…")}</p>
    {state.error && <Link href="/partner" className="button button-outlined mt-4">{tr("Back to pharmacist portal", "فارماسسٹ پورٹل پر واپس جائیں")}</Link>}
  </section></ClinicalShell>;

  const { pharmacy, inventory, catalog } = ready;
  const medicines = new Map(catalog.map((medicine) => [medicine.id, medicine]));
  const limitMessage = tr("Split your list into batches of at most 500 medicines.", "فہرست کو زیادہ سے زیادہ ۵۰۰ ادویات کے حصوں میں تقسیم کریں۔");
  const statuses = {
    file: tr("Choose a readable .xlsx or .csv file under 5 MB.", "۵ ایم بی سے چھوٹی درست .xlsx یا .csv فائل منتخب کریں۔"),
    limit: limitMessage,
    failed: tr("The change could not be published. Please try again.", "تبدیلی شائع نہیں ہوئی۔ دوبارہ کوشش کریں۔"),
    saved: tr("Store stock published.", "اسٹور کا اسٹاک شائع ہو گیا۔"),
    reload: tr("Stock was published. Reload to see the updated rows.", "اسٹاک شائع ہو گیا۔ نئی فہرست دیکھنے کے لیے صفحہ دوبارہ لوڈ کریں۔"),
  };
  const issues = {
    invalid: tr("Check price or stock", "قیمت یا اسٹاک چیک کریں"),
    ambiguous: tr("Enter exact brand and pack", "درست برانڈ اور پیک درج کریں"),
    missing: tr("No catalog match", "کیٹلاگ میں نہیں ملا"),
    duplicate: tr("Duplicate medicine", "دوا ایک سے زیادہ بار درج ہے"),
  };
  const stockLabel = (inStock: boolean) => inStock ? tr("In Stock", "دستیاب") : tr("Out of Stock", "دستیاب نہیں");

  return <ClinicalShell>
    <section className="patient-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight"><bdi>{pharmacy.name}</bdi></h1>
        <p className="mt-1 text-slate-600"><bdi>{areaLabel(pharmacy.neighborhood, language)}</bdi></p>
      </div>
      <div className="flex flex-wrap gap-2">
        {pharmacy.is_verified && <span className="pill pill-stock"><ShieldCheck size={16} aria-hidden="true" />{tr("Verified License", "تصدیق شدہ لائسنس")}</span>}
        <StockTrust synced={pharmacy.last_synced_at} now={now} language={language} />
      </div>
    </section>

    <section className="patient-card mt-5 p-5 sm:p-6" aria-labelledby="bulk-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="bulk-heading" className="text-2xl font-bold">{tr("Bulk Paste Stock", "اسٹاک کی فہرست پیسٹ کریں")}</h2>
        <label className="button button-outlined relative focus-within:outline-2 focus-within:outline-emerald-700">
          <FileUp size={19} aria-hidden="true" />{reading ? tr("Reading file…", "فائل پڑھی جا رہی ہے…") : tr("Upload Excel or CSV", "ایکسل یا سی ایس وی اپ لوڈ کریں")}
          <input type="file" className="absolute inset-0 w-full cursor-pointer opacity-0" accept=".xlsx,.csv" disabled={reading || busy} aria-label={tr("Upload Excel or CSV", "ایکسل یا سی ایس وی اپ لوڈ کریں")}
            onChange={(event) => { void chooseFile(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
        </label>
      </div>
      <label className="clinical-label mt-3">
        {tr("Paste from Excel or WhatsApp", "ایکسل یا واٹس ایپ سے پیسٹ کریں")}
        <textarea className="clinical-input min-h-28" rows={4} maxLength={100_000} disabled={busy || reading} dir="auto" value={text}
          placeholder={"Medicine Name, Price, In Stock\nAugmentin Tablets 625mg, 301.78, In Stock"}
          onChange={(event) => { setText(event.target.value); setUpload(null); setStatus(null); }} />
      </label>
      <p className="mt-2 text-sm text-slate-600">{tr("Use Medicine Name, Price, In Stock or one medicine per line. Names alone mark stock as available and keep the existing price. Only the previewed matches are published.", "دوا کا نام، قیمت اور اسٹاک لکھیں یا ہر سطر میں ایک نام دیں۔ صرف نام درج کرنے سے دوا دستیاب ہو گی اور پرانی قیمت برقرار رہے گی۔ صرف ملنے والی ادویات شائع ہوں گی۔")}</p>
      {upload && <p className="mt-2 text-sm font-semibold"><bdi>{upload.name}</bdi></p>}
      {preview?.exceeded && <p role="alert" className="mt-2 text-rose-800">{limitMessage}</p>}
      {status && <p role="status" className={`mt-3 font-semibold ${status === "saved" || status === "reload" ? "text-emerald-800" : "text-rose-800"}`}>{statuses[status]}</p>}
      {preview && preview.rows.length > 0 && <>
        <h3 className="mt-5 font-bold">{tr("Stock preview", "اسٹاک کا پیش منظر")} · {matched.length}/{preview.rows.length}</h3>
        <div className="mt-2 max-h-96 overflow-auto rounded-xl border border-slate-200">
          <table className="clinical-table w-full text-sm">
            <thead className="sticky top-0 bg-slate-50"><tr><th>{tr("Entered medicine", "درج دوا")}</th><th>{tr("Catalog match", "کیٹلاگ کی دوا")}</th><th>{tr("Price", "قیمت")}</th><th>{tr("Stock", "اسٹاک")}</th></tr></thead>
            <tbody>{preview.rows.map(({ name, medicine, issue, price, inStock }, index) => <tr key={index}>
              <td><bdi>{name}</bdi></td>
              <td>{issue ? <span className="font-semibold text-rose-800">{issues[issue]}</span> : <bdi>{medicine?.brand_name} · {medicine?.pack_size}</bdi>}</td>
              <td>{issue ? "—" : price === null ? tr("Keep current", "پرانی قیمت") : <bdi>PKR {formatPkr(price)}</bdi>}</td>
              <td>{issue ? "—" : <span className={`pill ${inStock ? "pill-stock" : "pill-out"}`}>{stockLabel(inStock)}</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </>}
      <button type="button" className="button button-primary mt-4" disabled={busy || reading || !matched.length || preview?.exceeded} onClick={() => void publish()}>
        {busy ? tr("Saving…", "محفوظ ہو رہا ہے…") : tr("Publish Store Stock", "اسٹور کا اسٹاک شائع کریں")}
      </button>
    </section>

    <section className="mt-6" aria-labelledby="store-stock-heading">
      <h2 id="store-stock-heading" className="mb-3 text-xl font-bold">{tr("Current store stock", "اسٹور کا موجودہ اسٹاک")}</h2>
      {inventory.length === 0 && <p className="text-slate-600">{tr("Publish your first stock list to get started.", "شروع کرنے کے لیے اپنی پہلی فہرست شائع کریں۔")}</p>}
      <ul className="grid gap-3 md:grid-cols-2">{inventory.map((entry) => {
        const medicine = medicines.get(entry.medicine_id);
        if (!medicine) return null;
        return <li key={entry.id}><button type="button" disabled={busy} aria-pressed={entry.in_stock} onClick={() => void toggle(entry)}
          className="patient-card flex min-h-18 w-full items-center justify-between gap-3 px-4 py-3 text-start enabled:cursor-pointer enabled:hover:border-emerald-600">
          <span><bdi className="block font-bold">{medicine.brand_name}</bdi><bdi className="block text-sm text-slate-600">{medicine.pack_size}{entry.listed_price_pkr !== null && ` · PKR ${formatPkr(entry.listed_price_pkr)}`}</bdi></span>
          <span className={`pill shrink-0 ${entry.in_stock ? "pill-stock" : "pill-out"}`}>{stockLabel(entry.in_stock)}</span>
        </button></li>;
      })}</ul>
    </section>
  </ClinicalShell>;
}

export default function PartnerPage() {
  return <Suspense fallback={<ClinicalShell /> }><Dashboard /></Suspense>;
}
