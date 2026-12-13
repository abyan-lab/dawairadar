import type { CatalogMedicine } from "../release";

const maxRows = 500;
const normalized = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const nameKey = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

type Row = { name: string; price: number | null; inStock: boolean; medicine?: CatalogMedicine; issue?: "invalid" | "missing" | "ambiguous" | "duplicate" };
type Cells = (string | number | boolean | null)[];

export function pastedRows(text: string): Cells[] {
  return text.split(/\r?\n/).map((line) => {
    if (line.includes("\t")) return line.split("\t");
    if (!line.includes(",")) return [line];
    return Array.from(line.matchAll(/(?:^|,)\s*(?:"((?:[^"]|"")*)"\s*|([^,]*))/g), ([, quoted, plain]) =>
      quoted === undefined ? plain : quoted.replace(/""/g, '"'));
  });
}

export async function sheetRows(file: File): Promise<Cells[]> {
  if (!/\.(xlsx|csv)$/i.test(file.name) || file.size > 5_000_000) throw new Error("file");
  const { read, utils } = await import("xlsx");
  const data = /\.csv$/i.test(file.name) ? await file.text() : await file.arrayBuffer();
  const workbook = read(data, { type: typeof data === "string" ? "string" : "array", raw: true, sheetRows: maxRows + 2 });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error("file");
  const fullRange = sheet["!fullref"];
  if (fullRange && utils.decode_range(fullRange).e.r >= maxRows + 2) throw new RangeError("rows");
  return utils.sheet_to_json<Cells>(sheet, { header: 1, raw: true, defval: null, blankrows: false });
}

export function previewStock(cells: Cells[], catalog: CatalogMedicine[]) {
  const exact = new Map<string, Set<CatalogMedicine>>();
  const brands = catalog.map((medicine) => ({ medicine, key: nameKey(medicine.brand_name) }));
  for (const medicine of catalog) {
    for (const alias of [medicine.brand_name, medicine.generic_formula, medicine.name_ur, `${medicine.brand_name} ${medicine.pack_size}`]) {
      if (!alias) continue;
      const key = normalized(alias);
      const matches = exact.get(key) ?? new Set<CatalogMedicine>();
      matches.add(medicine);
      exact.set(key, matches);
    }
  }
  const rows: Row[] = [];
  const counts = new Map<string, number>();
  let exceeded = false;
  for (const [rawName, rawPrice, rawStatus, ...extra] of cells) {
    const name = String(rawName ?? "").trim().replace(/^(?:[-•*]\s+|\d+\s*[.)]\s+)/, "").replace(/^\*+|\*+$/g, "").trim();
    if (!name || (!rows.length && /^(medicine( name)?|brand( name)?|name|دوا)$/i.test(name))) continue;
    if (rows.length >= maxRows) { exceeded = true; break; }

    const priceText = String(rawPrice ?? "").trim().replace(/^(PKR|Rs\.?)[\s:]*/i, "");
    const price = !priceText ? null : Number(priceText.replace(/,/g, ""));
    const priceValid = price === null || (/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(priceText) && price <= 99_999_999.99);
    const status = String(rawStatus ?? "").trim().toLowerCase().replace(/[_-]/g, " ");
    const available = /^(|in stock|available|yes|true|1|دستیاب)$/i.test(status);
    const unavailable = /^(out of stock|unavailable|no|false|0|دستیاب نہیں)$/i.test(status);
    const row: Row = { name, price, inStock: available };
    if (!priceValid || (!available && !unavailable) || extra.some((value) => String(value ?? "").trim())) {
      rows.push({ ...row, issue: "invalid" });
      continue;
    }
    const key = nameKey(name);
    const matches = [...(exact.get(normalized(name)) ?? brands.filter((entry) => key && entry.key.startsWith(`${key} `)).map((entry) => entry.medicine))];
    if (matches.length !== 1) {
      rows.push({ ...row, issue: matches.length ? "ambiguous" : "missing" });
      continue;
    }
    const medicine = matches[0];
    counts.set(medicine.id, (counts.get(medicine.id) ?? 0) + 1);
    rows.push({ ...row, medicine });
  }
  return {
    exceeded,
    rows: rows.map((row): Row => row.medicine && (counts.get(row.medicine.id) ?? 0) > 1 ? { ...row, issue: "duplicate" } : row),
  };
}
