import { useState } from "react";
import { byDimension, byMonth, linesByYear, totalsByYear } from "../lib/cube.mjs";
import { EUR, EURc, MONTHS, NUM, PCT, SEUR, SPCT } from "../lib/format.mjs";
import { GroupedBars, BarsH } from "../charts/bars.jsx";
import { MonthLines } from "../charts/lines.jsx";
import { Callout, Card, DataTable, Delta, Segmented, Tile } from "../components/ui.jsx";

const YEAR_COLOURS = ["var(--y1)", "var(--y2)", "var(--y3)"];

export default function Overview({ data, rows, filtered }) {
  const years = data.meta.years;
  const totals = totalsByYear(rows, years);
  const lines = linesByYear(rows, years);
  const growth26 = totals[2025] === 0 ? null : ((totals[2026] - totals[2025]) / Math.abs(totals[2025])) * 100;
  const growth25 = totals[2024] === 0 ? null : ((totals[2025] - totals[2024]) / Math.abs(totals[2024])) * 100;

  const units = byDimension(data.cube, rows, "BusinessUnit", years);
  const tiers = byDimension(data.cube, rows, "Tier1", years);
  const series = byMonth(rows, years);
  const tradingDays = data.quality.trading_days;

  // Unit and tier each decompose the same group movement, so they are shown one at
  // a time. Putting both in a single ranked list would count the movement twice.
  const [split, setSplit] = useState("BusinessUnit");
  const contributions = split === "BusinessUnit" ? units : tiers;

  return (
    <>
      <div className="tiles">
        <Tile
          label={`Net sales ${2026}`}
          value={EUR(totals[2026])}
          deltaValue={growth26}
          deltaText={`${SEUR(totals[2026] - totals[2025])} vs 2025`}
        />
        <Tile
          label="Two-year movement"
          value={SEUR(totals[2026] - totals[2024])}
          deltaValue={totals[2024] === 0 ? null : ((totals[2026] - totals[2024]) / Math.abs(totals[2024])) * 100}
          deltaText="2024 to 2026"
        />
        <Tile
          label="Pace of growth"
          value={SPCT(growth26)}
          deltaText={`against ${SPCT(growth25)} the year before`}
        />
        <Tile
          label="Invoice lines 2026"
          value={NUM(lines[2026])}
          deltaValue={lines[2025] === 0 ? null : ((lines[2026] - lines[2025]) / lines[2025]) * 100}
          deltaText="administrative volume"
        />
        <Tile
          label="Trading days per quarter"
          value={years.map((y) => tradingDays[y]).join(" / ")}
          deltaText="identical, so no day-count adjustment"
        />
      </div>

      <Callout>
        The extract covers <b>January to March only</b>, in each of 2024, 2025 and 2026. Every
        comparison on this dashboard is therefore <b>Q1 against Q1</b>, not a financial year, and
        annual seasonality cannot be read from it. All figures are net sales, VAT exclusive, in euro,
        with negative postings included.
      </Callout>

      <div className="grid">
        <Card
          title="Net sales by month"
          note="each observed quarter, with the year labelled at its last point"
          className="col-7"
        >
          <MonthLines
            series={series}
            colors={YEAR_COLOURS}
            labels={years.map(String)}
            xLabels={[1, 2, 3].map((m) => MONTHS[m])}
            formatAxis={EURc}
            formatValue={EUR}
            height={320}
          />
        </Card>

        <Card title="Business unit by year" note="three observed quarters side by side" className="col-5">
          <GroupedBars
            rows={units}
            keys={years}
            labels={years.map(String)}
            colors={YEAR_COLOURS}
            formatAxis={EURc}
            formatValue={EUR}
            height={320}
          />
        </Card>

        <Card
          title="Where the 2025 to 2026 movement came from"
          note="value change, because a percentage alone would rank these differently"
          className="col-6"
          tail={
            <Segmented
              ariaLabel="Decomposition"
              value={split}
              onChange={setSplit}
              options={[
                { value: "BusinessUnit", label: "Unit" },
                { value: "Tier1", label: "Product tier" },
              ]}
            />
          }
        >
          <BarsH
            rows={contributions
              .filter((r) => r.change !== 0)
              .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
              .slice(0, 8)
              .map((r) => ({
                name: r.name,
                value: r.change,
                color: r.change >= 0 ? "var(--s1)" : "var(--bad)",
                tipLabel: "Change 2025 to 2026",
                tipExtra: `${SPCT(r.changePct)} · ${PCT(r.contribPct)} of the group movement`,
              }))}
            format={SEUR}
          />
        </Card>

        <Card
          title="Business unit summary"
          note={filtered ? "under the current filter" : "every row in the extract"}
          className="col-6"
        >
          <DataTable
            scroll={false}
            columns={[
              { key: "name", label: "Business unit", sortValue: (r) => r.name },
              { key: 2024, label: "2024", format: EUR },
              { key: 2025, label: "2025", format: EUR },
              { key: 2026, label: "2026", format: EUR },
              { key: "change", label: "Change", format: SEUR },
              { key: "changePct", label: "%", render: (r) => <Delta value={r.changePct} /> },
              { key: "contribPct", label: "of movement", format: (v) => PCT(v) },
            ]}
            rows={units}
            initialSort={{ key: 2026, dir: "desc" }}
          />
        </Card>
      </div>
    </>
  );
}
