// Small presentational pieces shared by every section.

import { useMemo, useState } from "react";
import { EUR, PCT, SPCT, arrow, direction } from "../lib/format.mjs";

export function Card({ title, note, tail, className = "col-12", children }) {
  return (
    <section className={`card ${className}`}>
      <header>
        <h2>{title}</h2>
        {note ? <p className="note">{note}</p> : null}
        {tail ? <div className="tail">{tail}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function Tile({ label, value, deltaValue, deltaText, note }) {
  return (
    <div className="tile">
      <div className="k">{label}</div>
      <div className="v">{value}</div>
      <div className="d">
        {deltaValue != null ? (
          <span className={`delta ${direction(deltaValue)}`}>
            {arrow(deltaValue)} {SPCT(deltaValue)}
          </span>
        ) : null}
        <span>{deltaText || note}</span>
      </div>
    </div>
  );
}

export function Delta({ value, digits = 1 }) {
  return (
    <span className={`delta ${direction(value)}`}>
      {value == null ? "—" : `${arrow(value)} ${SPCT(value, digits)}`}
    </span>
  );
}

export function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div className="seg" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * A sortable table.  Columns declare their own formatter and alignment, so the
 * same component serves every section and every numeric column keeps tabular
 * figures and a single sort rule.
 */
export function DataTable({ columns, rows, initialSort, scroll = true, caption }) {
  const [sort, setSort] = useState(initialSort || { key: columns[1]?.key, dir: "desc" });

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const get = col.sortValue || ((r) => r[col.key]);
    const copy = [...rows];
    copy.sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "string") {
        return sort.dir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sort.dir === "asc" ? va - vb : vb - va;
    });
    return copy;
  }, [rows, sort, columns]);

  const toggle = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }));

  const body = (
    <table>
      {caption ? <caption className="note" style={{ captionSide: "bottom", textAlign: "left", paddingTop: 8 }}>{caption}</caption> : null}
      <thead>
        <tr>
          {columns.map((c) => (
            <th
              key={c.key}
              className={c.wrap ? "wrap" : undefined}
              onClick={() => toggle(c.key)}
              aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
              title="Sort by this column"
            >
              {c.label}
              {sort.key === c.key ? <span className="caret">{sort.dir === "asc" ? "▲" : "▼"}</span> : null}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((r, i) => (
          <tr key={r.key || r.name || r.cell || i}>
            {columns.map((c) => (
              <td
                key={c.key}
                className={[c.key === columns[0].key ? "name" : "", c.wrap ? "wrap" : ""]
                  .filter(Boolean)
                  .join(" ") || undefined}
              >
                {c.render ? c.render(r) : c.format ? c.format(r[c.key]) : r[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  if (!rows.length) return <div className="empty">No rows under the current filter.</div>;
  return scroll ? <div className="scroller">{body}</div> : body;
}

export function Callout({ children }) {
  return <div className="callout">{children}</div>;
}

export const fmtEUR = (v) => EUR(v);
export const fmtPCT = (v) => PCT(v);
