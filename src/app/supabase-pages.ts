export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const { data, error } = await page(offset, offset + size - 1);
    if (error || !data) throw error ?? new Error("Missing rows");
    rows.push(...data);
    if (data.length < size) return rows;
  }
}
