// One section, used for every Task 1 breakdown.
//
// Business unit, region and sales manager are shown through the same component and
// the same aggregation, so a difference between two breakdowns is a difference in
// the business rather than in the arithmetic.

import { useState } from "react";
import { byDimension } from "../lib/cube.mjs";
import { EUR, EURc, PCT, SEUR, SPCT } from "../lib/format.mjs";
import { BarsH, GroupedBars } from "../charts/bars.jsx";
import { Card, DataTable, Delta, Segmented, Callout } from "../components/ui.jsx";

const YEAR_COLOURS = ["var(--y1)", "var(--y2)", "var(--y3)"];

export default function Dimension({ data, rows, dim, label, note, caveat }) {
  const years = data.meta.years;
  const table = byDimension(data.cube, rows, dim, years);
  const [measure, setMeasure] = useState("change");

  const ranked = [...table]
    .filter((r) => r[2026] !== 0 || r[2025] !== 0)
    .sort((a, b) => {
      if (measure === "value") return b[2026] - a[2026];
      if (measure === "pct") return (b.changePct ?? -Infinity) - (a.changePct ?? -Infinity);
      return b.change - a.change;
    });

  const barRows = ranked.map((r) => {
    const value = measure === "value" ? r[2026] : measure === "pct" ? r.changePct ?? 0 : r.change;
    return {
      name: r.name,
      value,
      color: measure === "value" ? "var(--s1)" : value >= 0 ? "var(--s1)" : "var(--bad)",
      tipLabel: measure === "value" ? "Net sales 2026" : measure === "pct" ? "Change %" : "Change 2025 to 2026",
      tipExtra:
        measure === "value"
          ? `${PCT(r.sharePct)} of 2026 sales`
          : `${SEUR(r.change)} · ${SPCT(r.changePct)} · ${PCT(r.contribPct)} of the group movement`,
    };
  });

  const format = measure === "pct" ? (v) => SPCT(v) : measure === "value" ? EUR : SEUR;

  return (
    <>
      {caveat ? <Callout>{caveat}</Callout> : null}

      <div className="grid">
        <Card
          title={`${label} by year`}
          note={
            table.length > 12
              ? `three observed quarters side by side; the twelve largest of ${table.length} are charted, and all ${table.length} are in the table below`
              : "three observed quarters side by side"
          }
          className="col-6"
        >
          <GroupedBars
            rows={table.slice(0, 12)}
            keys={years}
            labels={years.map(String)}
            colors={YEAR_COLOURS}
            formatAxis={EURc}
            formatValue={EUR}
            height={Math.max(260, Math.min(340, table.length * 26))}
          />
        </Card>

        <Card
          title={`${label}, ranked`}
          note={note}
          className="col-6"
          tail={
            <Segmented
              ariaLabel="Measure"
              value={measure}
              onChange={setMeasure}
              options={[
                { value: "change", label: "Change €" },
                { value: "pct", label: "Change %" },
                { value: "value", label: "2026 €" },
              ]}
            />
          }
        >
          <BarsH rows={barRows} format={format} />
        </Card>

        <Card
          title={`${label}: full comparison`}
          note="click any column heading to sort"
          className="col-12"
        >
          <DataTable
            columns={[
              { key: "name", label, sortValue: (r) => r.name },
              { key: 2024, label: "2024", format: EUR },
              { key: 2025, label: "2025", format: EUR },
              { key: 2026, label: "2026", format: EUR },
              { key: "prevChangePct", label: "2024→25", render: (r) => <Delta value={r.prevChangePct} /> },
              { key: "change", label: "2025→26 €", format: SEUR },
              { key: "changePct", label: "2025→26 %", render: (r) => <Delta value={r.changePct} /> },
              { key: "contribPct", label: "of movement", format: (v) => PCT(v) },
              { key: "sharePct", label: "share 2026", format: (v) => PCT(v) },
            ]}
            rows={table}
            initialSort={{ key: 2026, dir: "desc" }}
            caption="A percentage change is computed against the absolute value of the earlier quarter, so the sign carries the direction. Share of movement is a segment's change as a percentage of the group's change."
          />
        </Card>
      </div>
    </>
  );
}
