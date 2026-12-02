// Task 2: the March 2026 forecast, how the method was chosen, and how accurate it
// turned out to be.
//
// Every figure here is read from the Task 2 result tables, so the dashboard cannot
// disagree with the notebook or the technical report.

import { useState } from "react";
import { EUR, EUR2, EURc, PCT, SEUR, SPCT } from "../lib/format.mjs";
import { BarsH } from "../charts/bars.jsx";
import { ActualVsForecast, DivergingBars } from "../charts/compare.jsx";
import { Callout, Card, DataTable, Segmented, Tile } from "../components/ui.jsx";

// The design matrix uses short machine names; the dashboard reads them out.
const FEATURE_LABEL = {
  log_lag_year_sales: "Cell size a year earlier",
  log_weekday_ratio: "Trading-day ratio",
  year_index: "Position in the three-year window",
  Month_2: "February",
  Month_3: "March",
};

const featureName = (raw) =>
  FEATURE_LABEL[raw] ||
  (raw.startsWith("Tier1_") ? `Product tier ${raw.slice(6)}` : null) ||
  (raw.startsWith("BusinessUnit_") ? `Unit ${raw.slice(13)}` : null) ||
  raw;

const LEVEL_LABEL = {
  cell: "Business unit × product tier",
  BusinessUnit: "Business unit",
  Tier1: "Product tier",
  company: "Company",
};

export default function Forecast({ data }) {
  const f = data.forecast;
  const [stage, setStage] = useState("holdout");
  const [method, setMethod] = useState("chosen");

  const chosen = f.chosen_method;
  const chosenHoldout = f.holdout.find((r) => r.method === chosen);
  const chosenBacktest = f.backtest.find((r) => r.method === chosen);
  const bestHindsight = [...f.holdout].sort((a, b) => a.wape - b.wape)[0];
  const ridge = f.holdout.find((r) => r.method.includes("ridge"));

  const table = stage === "backtest" ? f.backtest : stage === "supplementary" ? f.supplementary : f.holdout;
  const ranked = [...table].sort((a, b) => a.wape - b.wape);

  const cells = [...f.cells].sort((a, b) => b.actual - a.actual);
  const errKey = method === "chosen" ? "chosen_error_pct" : "advanced_error_pct";
  const fcKey = method === "chosen" ? "chosen" : "advanced";

  return (
    <>
      <div className="tiles">
        <Tile
          label="Method selected"
          value={`${PCT(chosenBacktest.wape, 2)} WAPE`}
          deltaText={`${chosen}, chosen on the March 2025 backtest alone`}
        />
        <Tile
          label="Accuracy on the held-out month"
          value={`${PCT(chosenHoldout.wape, 2)} WAPE`}
          deltaText="March 2026, cell level, run once"
        />
        <Tile
          label="Cost of choosing honestly"
          value={`${(chosenHoldout.wape - bestHindsight.wape).toFixed(2)} pp`}
          deltaText={`best in hindsight was ${bestHindsight.method} at ${PCT(bestHindsight.wape, 2)}`}
        />
        <Tile
          label="Company-level forecast"
          value={EUR(f.reconciliation[0].forecast)}
          deltaText={`bias ${SPCT(chosenHoldout.bias_pct, 2)} against actual`}
        />
      </div>

      <Callout>
        The method was chosen <b>programmatically from the strict March 2025 backtest</b>, in which
        nothing dated March 2025 or later was visible to any method. March 2026 was held out and
        scored once. On every out-of-time month that can be tested, the arithmetic baselines beat
        both machine-learning methods: the pooled ridge places sixth of eight on the backtest and
        reaches {PCT(ridge.wape, 2)} on the holdout. <b>At nine monthly observations the advanced
        method adds complexity without demonstrating added accuracy</b> — a result, not an omission.
      </Callout>

      <div className="grid">
        <Card
          title="Method comparison"
          note="WAPE, lower is better; the selected method is highlighted"
          className="col-7"
          tail={
            <Segmented
              ariaLabel="Evaluation"
              value={stage}
              onChange={setStage}
              options={[
                { value: "backtest", label: "Backtest Mar 2025" },
                { value: "supplementary", label: "Supplementary" },
                { value: "holdout", label: "Holdout Mar 2026" },
              ]}
            />
          }
        >
          <BarsH
            rows={ranked.map((r) => ({
              name: r.method,
              value: r.wape,
              color: r.method === chosen ? "var(--s1)" : undefined,
              dim: r.method !== chosen,
              tipLabel: "WAPE",
              tipExtra: `MAE ${EUR(r.mae)} · RMSE ${EUR(r.rmse)} · bias ${SPCT(r.bias_pct, 2)}`,
            }))}
            format={(v) => PCT(v, 2)}
            rowHeight={28}
            labelWidth={262}
          />
          {stage === "supplementary" ? (
            <p className="note" style={{ marginTop: 10 }}>
              This comparison is <b>not like for like</b> and is excluded from the selection. Only
              the pooled models accept the wider training window; the six baselines are arithmetic
              rules over the months preceding the target and cannot use a month that follows it, so
              their scores are unchanged from the backtest.
            </p>
          ) : null}
        </Card>

        <Card
          title="Accuracy at each reporting level"
          note="all levels are sums of the same eighteen cell forecasts, so the hierarchy is consistent by construction"
          className="col-5"
        >
          <DataTable
            scroll={false}
            columns={[
              { key: "name", label: "Level", sortValue: (r) => r.name },
              { key: "wape", label: "WAPE", format: (v) => PCT(v, 2) },
              { key: "bias_pct", label: "Bias", format: (v) => SPCT(v, 2) },
            ]}
            rows={Object.entries(f.levels).map(([level, rowsAtLevel]) => {
              const row = rowsAtLevel.find((r) => r.method === chosen);
              return { name: LEVEL_LABEL[level] || level, wape: row?.wape, bias_pct: row?.bias_pct };
            })}
            initialSort={{ key: "wape", dir: "desc" }}
            caption="Aggregation flatters every method, because errors in opposite directions offset. The cell-level figure is the honest one."
          />
          <DataTable
            scroll={false}
            columns={[
              { key: "level", label: "Reconciliation", sortValue: (r) => r.level },
              { key: "forecast", label: "March 2026 forecast", format: EUR2 },
              { key: "difference", label: "Difference", format: EUR2 },
            ]}
            rows={f.reconciliation.map((r) => ({ ...r, name: r.level }))}
            initialSort={{ key: "level", dir: "asc" }}
          />
        </Card>

        <Card
          title="Actual against forecast, by cell"
          note="eighteen business unit by product tier cells, largest first"
          className="col-7"
          tail={
            <Segmented
              ariaLabel="Method"
              value={method}
              onChange={setMethod}
              options={[
                { value: "chosen", label: "Selected method" },
                { value: "advanced", label: "Pooled ridge" },
              ]}
            />
          }
        >
          <ActualVsForecast
            rows={cells.map((r) => ({
              name: r.cell,
              actual: r.actual,
              forecast: r[fcKey],
              note: `error ${SPCT(r[errKey], 1)}`,
            }))}
            colors={["var(--s1)", "var(--s2)"]}
            labels={["Actual March 2026", method === "chosen" ? "Selected method" : "Pooled ridge"]}
            format={EUR}
          />
        </Card>

        <Card
          title="Forecast error by cell"
          note="over-forecast to the right, under-forecast to the left"
          className="col-5"
        >
          <DivergingBars
            rows={[...cells]
              .sort((a, b) => b[errKey] - a[errKey])
              .map((r) => ({
                name: r.cell,
                value: r[errKey],
                note: `${EUR(r.actual)} actual · ${EUR(r[fcKey])} forecast`,
              }))}
            format={(v) => SPCT(v, 1)}
            positiveLabel="over-forecast"
            negativeLabel="under-forecast"
          />
          <p className="note" style={{ marginTop: 10 }}>
            Accuracy tracks cell size: the nine largest cells carry most of March and are forecast
            far better than the nine smallest. Every method grows last year&rsquo;s figure, so a
            category falling against the group is over-forecast.
          </p>
        </Card>

        <Card title="Business unit and product tier" note="the two levels management reports on" className="col-6">
          <DataTable
            scroll={false}
            columns={[
              { key: "name", label: "Level", sortValue: (r) => r.name },
              { key: "actual", label: "Actual", format: EUR },
              { key: "chosen", label: "Forecast", format: EUR },
              { key: "chosen_error_pct", label: "Error", format: (v) => SPCT(v, 2) },
              { key: "advanced_error_pct", label: "Ridge error", format: (v) => SPCT(v, 2) },
            ]}
            rows={[...f.by_business_unit, ...f.by_tier]}
            initialSort={{ key: "actual", dir: "desc" }}
          />
        </Card>

        <Card
          title="What the pooled model learnt"
          note="ridge coefficients on log year-on-year growth"
          className="col-6"
        >
          <DivergingBars
            rows={f.coefficients.map((r) => ({ name: featureName(r.feature), value: r.value }))}
            format={(v) => v.toFixed(3)}
            positiveLabel="faster growth"
            negativeLabel="slower growth"
            rowHeight={22}
          />
          <p className="note" style={{ marginTop: 10 }}>
            The coefficients agree with the Task 1 findings without having been told to: the largest
            effect is on cell size, the highest unit coefficient belongs to the fastest-growing unit
            and the lowest tier coefficient to the only falling category. The calendar coefficient is
            shrunk almost to nothing, which is why the ridge misses a month carrying an extra
            weekday.
          </p>
        </Card>
      </div>
    </>
  );
}
