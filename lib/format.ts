export function money(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function stamp(iso: string | null): string {
  if (!iso) return "—";
  const valid = new Date(iso);
  if (Number.isNaN(valid.getTime())) return "—";
  return `${valid.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export function shortId(id: string): string {
  return id.slice(-6).toUpperCase();
}
