// Product detail below tier 1: where administrative volume and revenue separate,
// and the largest movers at tier 2 and tier 3.
//
// These views read pre-aggregated product tables rather than the filtered cube,
// because tier 2 and tier 3 sit below the grain the cube is built at.

import { useState } from "react";
import { EUR, EURc, NUM, PCT, SEUR, SPCT } from "../lib/format.mjs";
import { BarsH } from "../charts/bars.jsx";
import { Card, Callout, DataTable, Delta, Segmented } from "../components/ui.jsx";

export default function Products({ data }) {
  const [level, setLevel] = useState("tier2");
  const p = data.products;
  const movers = p[level];
  const all = [...movers.up, ...movers.down];

  return (
    <>
      <Callout>
        Invoice-line counts are <b>administrative volume, never physical units</b>: the extract
        carries no quantity field, so a value per invoice line is not a price per unit. Tier 2 and
        tier 3 figures here cover the whole extract and are not affected by the filters above.
      </Callout>

      <div className="grid">
        <Card
          title="Revenue against invoice-line volume"
          note="the share of sales a tier earns beside the share of lines it raises"
          className="col-6"
        >
          <DataTable
            scroll={false}
            columns={[
              { key: "tier1", label: "Tier 1", sortValue: (r) => r.tier1 },
              { key: "net_sales", label: "Net sales", format: EUR },
              { key: "share_sales_pct", label: "% of sales", format: (v) => PCT(v) },
              { key: "lines", label: "Lines", format: NUM },
              { key: "share_lines_pct", label: "% of lines", format: (v) => PCT(v) },
              { key: "mean_line", label: "Mean line", format: (v) => EUR(v) },
            ]}
            rows={p.intensity.map((r) => ({ ...r, name: r.tier1 }))}
            initialSort={{ key: "net_sales", dir: "desc" }}
            caption="Positive lines only. A tier can raise a large share of the paperwork while earning a small share of the revenue."
          />
        </Card>

        <Card
          title="Mean value per invoice line"
          note="the same table read as a single measure"
          className="col-6"
        >
          <BarsH
            rows={p.intensity.map((r) => ({
              name: r.tier1,
              value: r.mean_line,
              tipLabel: "Mean positive line",
              tipExtra: `${PCT(r.share_sales_pct)} of sales from ${PCT(r.share_lines_pct)} of lines`,
            }))}
            format={(v) => EUR(v)}
            rowHeight = {30}
          />
        </Card>

        <Card
          title={`Largest movers, ${level === "tier2" ? "product tier 2" : "product tier 3"}`}
          note={`${movers.categories} categories exist at this level; the eight largest increases and the eight largest reductions are shown`}
          className="col-12"
          tail={
            <Segmented
              ariaLabel="Product level"
              value={level}
              onChange={setLevel}
              options={[
                { value: "tier2", label: "Tier 2" },
                { value: "tier3", label: "Tier 3" },
              ]}
            />
          }
        >
          <div className="grid" style={{ gap: 16 }}>
            <div className="col-6">
              <BarsH
                rows={movers.up.map((r) => ({
                  name: r.name,
                  value: r.change,
                  tipLabel: "Change 2025 to 2026",
                  tipExtra: `${EUR(r.y2025)} → ${EUR(r.y2026)} · ${SPCT(r.change_pct)}`,
                }))}
                format={SEUR}
              />
            </div>
            <div className="col-6">
              <BarsH
                rows={movers.down.map((r) => ({
                  name: r.name,
                  value: r.change,
                  color: "var(--bad)",
                  tipLabel: "Change 2025 to 2026",
                  tipExtra: `${EUR(r.y2025)} → ${EUR(r.y2026)} · ${SPCT(r.change_pct)}`,
                }))}
                format={SEUR}
              />
            </div>
          </div>
        </Card>

        <Card title="Movers in full" note="click any column heading to sort" className="col-12">
          <DataTable
            columns={[
              { key: "name", label: level === "tier2" ? "Tier 2" : "Tier 3", sortValue: (r) => r.name },
              { key: "y2025", label: "2025", format: EUR },
              { key: "y2026", label: "2026", format: EUR },
              { key: "change", label: "Change", format: SEUR },
              { key: "change_pct", label: "%", render: (r) => <Delta value={r.change_pct} /> },
            ]}
            rows={all}
            initialSort={{ key: "change", dir: "desc" }}
          />
        </Card>
      </div>
    </>
  );
}
