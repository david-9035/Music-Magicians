// Shared date/query helpers for admin analytics backend functions.
export function pad(n) { return String(n).padStart(2, '0'); }
export function ymd(d) { return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; }
export function dayKey(v) {
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return ymd(d);
}
export function startOfDay(d) { const x = new Date(d); x.setUTCHours(0, 0, 0, 0); return x; }
export function endOfDay(d) { const x = new Date(d); x.setUTCHours(23, 59, 59, 999); return x; }
export function addDays(d, n) { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; }
export function mondayOf(d) {
  const x = startOfDay(d);
  const day = x.getUTCDay();
  const diff = (day === 0 ? 6 : day - 1);
  x.setUTCDate(x.getUTCDate() - diff);
  return x;
}
export function startOfMonth(d) { return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)); }
// Fetch all records (MVP scale). High limit; sorted by created_date desc.
export async function all(entity) { return await entity.list('-created_date', 10000) || []; }