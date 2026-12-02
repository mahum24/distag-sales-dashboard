// Client-side aggregation over the compact fact table.
//
// The dashboard holds one fact table at Year x Month x Business Unit x Region x
// Sales Manager x Product Tier.  Every chart aggregates that same object under the
// current filter, so no two views can disagree and a filter reaches all of them.

export const DIM_FIELDS = {
  BusinessUnit: "bu",
  Region: "region",
  SalesManager: "manager",
  Tier1: "tier1",
};

const COL = { year: 0, month: 1, bu: 2, region: 3, manager: 4, tier1: 5, amount: 6, lines: 7 };

/** Rows surviving the filter.  An empty selection for a dimension means "all". */
export function filterRows(cube, filters) {
  const active = Object.entries(DIM_FIELDS)
    .map(([dim, field]) => {
      const chosen = filters[dim];
      if (!chosen || chosen.length === 0 || chosen.length === cube.keys[dim].length) return null;
      const allowed = new Set(chosen.map((v) => cube.keys[dim].indexOf(v)));
      return [COL[field], allowed];
    })
    .filter(Boolean);
  if (active.length === 0) return cube.rows;
  return cube.rows.filter((r) => active.every(([i, allowed]) => allowed.has(r[i])));
}

/** Net sales per year over the given rows. */
export function totalsByYear(rows, years) {
  const out = {};
  years.forEach((y) => { out[y] = 0; });
  rows.forEach((r) => { out[r[COL.year]] += r[COL.amount]; });
  return out;
}

export function linesByYear(rows, years) {
  const out = {};
  years.forEach((y) => { out[y] = 0; });
  rows.forEach((r) => { out[r[COL.year]] += r[COL.lines]; });
  return out;
}

/** Net sales per Year x Month, in calendar order. */
export function byMonth(rows, years) {
  const map = new Map();
  rows.forEach((r) => {
    const key = `${r[COL.year]}-${r[COL.month]}`;
    map.set(key, (map.get(key) || 0) + r[COL.amount]);
  });
  return years.map((y) => ({
    year: y,
    points: [1, 2, 3].map((m) => ({ month: m, value: map.get(`${y}-${m}`) || 0 })),
  }));
}

/**
 * One row per value of a dimension, with a column per year and the 2025 to 2026
 * movement expressed as value, percentage and share of the group's movement.
 */
export function byDimension(cube, rows, dim, years) {
  const field = COL[DIM_FIELDS[dim]];
  const keys = cube.keys[dim];
  const acc = new Map();
  rows.forEach((r) => {
    const name = keys[r[field]];
    let rec = acc.get(name);
    if (!rec) { rec = { name, lines: 0 }; years.forEach((y) => { rec[y] = 0; }); acc.set(name, rec); }
    rec[r[COL.year]] += r[COL.amount];
    rec.lines += r[COL.lines];
  });
  const list = [...acc.values()];
  const groupChange = list.reduce((s, r) => s + (r[2026] - r[2025]), 0);
  const latestTotal = list.reduce((s, r) => s + r[2026], 0);
  list.forEach((r) => {
    r.change = r[2026] - r[2025];
    r.changePct = r[2025] === 0 ? null : (r.change / Math.abs(r[2025])) * 100;
    r.prevChange = r[2025] - r[2024];
    r.prevChangePct = r[2024] === 0 ? null : (r.prevChange / Math.abs(r[2024])) * 100;
    r.contribPct = groupChange === 0 ? null : (r.change / groupChange) * 100;
    r.sharePct = latestTotal === 0 ? null : (r[2026] / latestTotal) * 100;
  });
  return list.sort((a, b) => b[2026] - a[2026]);
}

/** A cross-tabulation of two dimensions for one year, as rows of numbers. */
export function crossTab(cube, rows, rowDim, colDim, year) {
  const rf = COL[DIM_FIELDS[rowDim]];
  const cf = COL[DIM_FIELDS[colDim]];
  const rowKeys = cube.keys[rowDim];
  const colKeys = cube.keys[colDim];
  const grid = rowKeys.map(() => colKeys.map(() => 0));
  rows.forEach((r) => {
    if (r[COL.year] !== year) return;
    grid[r[rf]][r[cf]] += r[COL.amount];
  });
  return { rowKeys, colKeys, grid };
}

/** Whether any dimension is currently narrowed. */
export function isFiltered(cube, filters) {
  return Object.entries(DIM_FIELDS).some(([dim]) => {
    const chosen = filters[dim];
    return chosen && chosen.length > 0 && chosen.length < cube.keys[dim].length;
  });
}
