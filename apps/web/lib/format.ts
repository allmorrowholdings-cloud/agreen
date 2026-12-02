export function money(value: number | string | null | undefined, currency = 'GHS') {
  const amount = Number(value || 0);
  try { return new Intl.NumberFormat('en-GH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return `${currency} ${amount.toLocaleString()}`; }
}
export function compactNumber(value: number) { return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value); }
export function relativeHours(date?: string | null) {
  if (!date) return 'Not set'; const hours = Math.max(0, Math.round((new Date(date).getTime() - Date.now()) / 3600000));
  return hours <= 0 ? 'Due now' : `${hours}h`;
}
export function titleCase(input?: string | null) { return (input || '').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()); }
export function initials(name?: string | null) { return (name || 'CQ').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase(); }
