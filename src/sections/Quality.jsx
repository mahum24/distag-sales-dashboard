// What was done to the data before any figure was produced, and the controls that
// show the conditions holding rather than asserting them.

import { PCT } from "../lib/format.mjs";
import { BarsH } from "../charts/bars.jsx";
import { Callout, Card, DataTable } from "../components/ui.jsx";

export default function Quality({ data }) {
  const q = data.quality;
  return (
    <>
      <Callout>
        <b>No row was deleted.</b> Repeated lines, negative postings, zero-value lines and
        batch-posting dates are retained and flagged, so any section can exclude a category
        explicitly rather than silently, and every total still reconciles to the source workbook.
      </Callout>

      <div className="grid">
        <Card title="Preparation decisions" note="each one with the reason it was taken" className="col-8">
          <DataTable
            scroll={false}
            columns={[
              { key: "item", label: "Item", sortValue: (r) => r.item },
              { key: "value", label: "Value", sortValue: (r) => r.value },
              { key: "note", label: "Treatment", wrap: true, sortValue: (r) => r.note },
            ]}
            rows={q.checks.map((r) => ({ ...r, name: r.item }))}
            initialSort={{ key: "item", dir: "asc" }}
          />
        </Card>

        <Card
          title="Negative-posting rate"
          note="absolute negative postings as a percentage of gross positive sales"
          className="col-4"
        >
          <BarsH
            rows={q.negative_rate.map((r) => ({
              name: String(r.year),
              value: r.negative_pct,
              tipLabel: "Negative posting rate",
            }))}
            format={(v) => PCT(v, 2)}
            rowHeight={30}
          />
          <p className="note" style={{ marginTop: 6 }}>
            Broadly stable while sales grow. By business unit in 2026 it is not uniform:
          </p>
          <BarsH
            rows={q.negative_by_unit.map((r) => ({
              name: r.unit,
              value: r.negative_pct,
              tipLabel: "2026 negative posting rate",
            }))}
            format={(v) => PCT(v, 2)}
            rowHeight={30}
          />
          <p className="note" style={{ marginTop: 6 }}>
            The extract carries no transaction type, so these are named <b>negative postings</b> and
            not credit notes, returns or order errors.
          </p>
        </Card>
      </div>
    </>
  );
}
