// The customer base: how many accounts trade, how concentrated the book is, and
// which accounts produced the movement.
//
// Computed over the whole extract rather than the filtered cube, because customer
// identity sits below the grain the cube is built at.

import { EUR, NUM, PCT, SEUR, SPCT } from "../lib/format.mjs";
import { BarsH } from "../charts/bars.jsx";
import { ConcentrationCurve } from "../charts/lines.jsx";
import { Callout, Card, DataTable, Tile } from "../components/ui.jsx";

const YEAR_COLOURS = ["var(--y1)", "var(--y2)", "var(--y3)"];

export default function Customers({ data }) {
  const c = data.customers;
  const m = c.movement;
  const latest = c.counts[c.counts.length - 1];
  const prior = c.counts[c.counts.length - 2];

  return (
    <>
      <div className="tiles">
        <Tile
          label="Active customers 2026"
          value={NUM(latest.active)}
          deltaValue={((latest.active - prior.active) / prior.active) * 100}
          deltaText={`from ${NUM(prior.active)} in 2025`}
        />
        <Tile
          label="Net sales per active customer"
          value={EUR(latest.per_customer)}
          deltaValue={((latest.per_customer - prior.per_customer) / prior.per_customer) * 100}
          deltaText="the book grew in count, not in average account"
        />
        <Tile
          label="Repeat presence 2025 to 2026"
          value={PCT(m.repeat_rate_pct)}
          deltaText={`${NUM(m.retained_customers)} of ${NUM(prior.active)} accounts`}
        />
        <Tile
          label="Movement from the same accounts"
          value={SEUR(m.retained_change)}
          deltaValue={m.retained_change_pct}
          deltaText={`${PCT((m.retained_change / m.group_change) * 100)} of the group movement`}
        />
      </div>

      <Callout>
        An active customer has <b>positive net sales</b> in the quarter, after credits raised
        against the same account. &ldquo;Not observed&rdquo; is not &ldquo;lost&rdquo;: trade in the
        nine unobserved months of each year cannot be seen, so this is <b>repeat presence across two
        Q1 windows</b> and not a retention rate.
      </Callout>

      <div className="grid">
        <Card
          title="Where the movement came from"
          note="the same accounts, accounts newly observed, and accounts not observed in 2026"
          className="col-5"
        >
          <BarsH
            rows={[
              {
                name: "Same accounts, both quarters",
                value: m.retained_change,
                tipLabel: "Change 2025 to 2026",
                tipExtra: `${NUM(m.retained_customers)} accounts · ${SPCT(m.retained_change_pct)}`,
              },
              {
                name: "Newly observed in 2026",
                value: m.new_value,
                tipLabel: "2026 net sales",
                tipExtra: `${NUM(m.new_customers)} accounts · first appearance in this extract, which is not evidence of a new customer`,
              },
              {
                name: "Not observed in 2026",
                value: -m.lapsed_value,
                color: "var(--bad)",
                tipLabel: "2025 net sales carried out",
                tipExtra: `${NUM(m.lapsed_customers)} accounts`,
              },
            ]}
            format={SEUR}
            rowHeight={34}
          />
          <p className="note" style={{ marginTop: 10 }}>
            Across the whole book, {EUR(m.gross_up)} of customer-level increases meet{" "}
            {EUR(Math.abs(m.gross_down))} of reductions to produce the {SEUR(m.group_change)} net
            movement. Every euro of reported growth therefore required about{" "}
            {(Math.abs(m.gross_down) / m.group_change).toFixed(2)} euro of decline to be covered
            first, which a target set from the net figure alone would understate.
          </p>
          <DataTable
            scroll={false}
            columns={[
              { key: "year", label: "Year", sortValue: (r) => r.year },
              { key: "active", label: "Active customers", format: NUM },
              { key: "net_sales", label: "Net sales", format: EUR },
              { key: "per_customer", label: "Per customer", format: EUR },
            ]}
            rows={c.counts.map((r) => ({ ...r, name: String(r.year) }))}
            initialSort={{ key: "year", dir: "asc" }}
          />
        </Card>

        <Card
          title="Revenue concentration"
          note="cumulative share of net sales against share of customers; the dashed diagonal is an even spread"
          className="col-7"
        >
          <ConcentrationCurve
            series={c.concentration.map((r) => ({ label: String(r.year), points: r.curve }))}
            colors={YEAR_COLOURS}
            labels={c.concentration.map((r) => String(r.year))}
          />
          <p className="note" style={{ marginTop: 8 }}>
            The three curves nearly coincide, which is the result: the shape of the book changed
            little across the three quarters. The movement that did occur is in the table below.
          </p>
          <DataTable
            scroll={false}
            columns={[
              { key: "year", label: "Year", sortValue: (r) => r.year },
              { key: "customers", label: "Customers", format: NUM },
              { key: "top10_pct", label: "Top 10", format: (v) => PCT(v) },
              { key: "top50_pct", label: "Top 50", format: (v) => PCT(v) },
              { key: "customers_to_80pct", label: "to reach 80%", format: NUM },
              { key: "hhi", label: "HHI", format: NUM },
            ]}
            rows={c.concentration.map((r) => ({ ...r, name: String(r.year) }))}
            initialSort={{ key: "year", dir: "asc" }}
            caption="Shares use the combined net sales of positive-net customers as the denominator. HHI is on a 10,000 scale; a lower figure is a less concentrated book."
          />
        </Card>

        <Card title="Largest account movements, 2025 to 2026" note="twelve each way" className="col-6">
          <DataTable
            columns={[
              { key: "customer", label: "Customer", sortValue: (r) => r.customer },
              { key: "y2025", label: "2025", format: EUR },
              { key: "y2026", label: "2026", format: EUR },
              { key: "change", label: "Change", format: SEUR },
            ]}
            rows={[...c.top_gains, ...c.top_losses].map((r) => ({ ...r, name: r.customer }))}
            initialSort={{ key: "change", dir: "desc" }}
          />
        </Card>

        <Card
          title="Accounts not observed in 2026"
          note={`${NUM(m.lapsed_customers)} accounts carrying ${EUR(m.lapsed_value)} of 2025 sales; the twelve largest are listed`}
          className="col-6"
        >
          <DataTable
            columns={[
              { key: "customer", label: "Customer", sortValue: (r) => r.customer },
              { key: "y2025", label: "2025 net sales", format: EUR },
            ]}
            rows={c.lapsed_top.map((r) => ({ ...r, name: r.customer }))}
            initialSort={{ key: "y2025", dir: "desc" }}
            caption={`A further ${NUM(c.halved.customers)} accounts stayed active but at least halved, together ${EUR(Math.abs(c.halved.change))} lower than in 2025. These appear in no lapsed report, so a review based only on accounts that disappeared would miss them.`}
          />
        </Card>
      </div>
    </>
  );
}
