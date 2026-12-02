// The filter row.  Selections apply to every chart and table in the section,
// because each one aggregates the same fact table under this state.

import { DIM_FIELDS, isFiltered } from "../lib/cube.mjs";

const SERIES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)"];
const COLOURED = new Set(["BusinessUnit", "Tier1"]);

const LABELS = {
  BusinessUnit: "Business unit",
  Region: "Region",
  SalesManager: "Sales manager",
  Tier1: "Product tier 1",
};

export default function FilterBar({ cube, filters, setFilters, dims }) {
  const toggle = (dim, value) =>
    setFilters((prev) => {
      const current = prev[dim] || [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [dim]: next };
    });

  const clear = () =>
    setFilters(Object.fromEntries(Object.keys(DIM_FIELDS).map((d) => [d, []])));

  return (
    <div className="filters">
      {dims.map((dim) => (
        <div className="fgroup" key={dim}>
          <div className="flabel">{LABELS[dim]}</div>
          <div className="chips">
            {cube.keys[dim].map((value, i) => {
              const on = (filters[dim] || []).includes(value);
              return (
                <button
                  type="button"
                  className="chip"
                  key={value}
                  aria-pressed={on}
                  onClick={() => toggle(dim, value)}
                >
                  {COLOURED.has(dim) ? (
                    <span className="dot" style={{ background: SERIES[i % SERIES.length] }} />
                  ) : null}
                  {value}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {isFiltered(cube, filters) ? (
        <button type="button" className="ghost reset" onClick={clear}>
          Clear filters
        </button>
      ) : null}
    </div>
  );
}
