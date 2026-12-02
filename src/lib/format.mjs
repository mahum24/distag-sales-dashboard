// Display formatting.  Every figure on screen is net sales in euro, VAT exclusive.

const eur0 = new Intl.NumberFormat("en-IE", {
  style: "currency", currency: "EUR", maximumFractionDigits: 0,
});
const eur2 = new Intl.NumberFormat("en-IE", {
  style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const int = new Intl.NumberFormat("en-IE");

export const EUR = (v) => (v == null ? "—" : eur0.format(v));
export const EUR2 = (v) => (v == null ? "—" : eur2.format(v));
export const NUM = (v) => (v == null ? "—" : int.format(v));

/** Compact euro for axis ticks and tiles: 1.23m, 456k. */
export function EURc(v) {
  if (v == null) return "—";
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (a >= 1e6) return `${sign}€${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}m`;
  if (a >= 1e3) return `${sign}€${Math.round(a / 1e3)}k`;
  return `${sign}€${Math.round(a)}`;
}

export const PCT = (v, d = 1) => (v == null ? "—" : `${v.toFixed(d)}%`);

/** Signed percentage, for a change rather than a share. */
export const SPCT = (v, d = 1) =>
  v == null ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(d)}%`;

export const SEUR = (v) =>
  v == null ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${eur0.format(Math.abs(v)).replace("-", "")}`;

export const direction = (v) => (v == null ? "flat" : v > 0 ? "up" : v < 0 ? "down" : "flat");
export const arrow = (v) => (v == null ? "" : v > 0 ? "▲" : v < 0 ? "▼" : "–");

export const MONTHS = { 1: "Jan", 2: "Feb", 3: "Mar" };
