/** Existing THB planning display only; no conversion, pricing or ledger writes. */
export function formatPlanningBaht(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1_000_000) return `฿${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `฿${(value / 1_000).toFixed(0)}K`;
  return `฿${Math.round(value).toLocaleString()}`;
}
