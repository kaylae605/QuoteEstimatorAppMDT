const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const currencyWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** $1,234.50 */
export const money = (n: number) => currency.format(n);
/** $1,235 */
export const moneyWhole = (n: number) => currencyWhole.format(n);
/** +$120 / −$40 */
export const moneyDiff = (n: number, whole = true) => {
  const f = whole ? moneyWhole : money;
  if (n === 0) return f(0);
  return (n > 0 ? '+' : '−') + f(Math.abs(n));
};

/** Parse dates; plain yyyy-mm-dd strings are treated as local dates. */
export const toDate = (iso: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(iso + 'T00:00:00') : new Date(iso);

/** Oct 24 */
export const shortDate = (iso: string) =>
  toDate(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
/** Oct 24, 2026 */
export const longDate = (iso: string) =>
  toDate(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
/** October 24, 2026 */
export const fullDate = (iso: string) =>
  toDate(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
/** 4:12 PM */
export const time = (iso: string) =>
  toDate(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** "2026-10" style key for grouping by month. */
export const monthKey = (iso: string | Date) => {
  const d = typeof iso === 'string' ? toDate(iso) : iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};
export const monthName = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long' });
};
export const dayKey = (iso: string) => {
  const d = toDate(iso);
  return `${monthKey(d)}-${String(d.getDate()).padStart(2, '0')}`;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

/** "Maria Lopez" -> "Maria" */
export const firstName = (name: string) => name.split(/\s+/)[0] ?? name;
