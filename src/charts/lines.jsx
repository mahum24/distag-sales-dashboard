// Line forms: the monthly series for each observed year, and the cumulative
// concentration curve.  Both carry a crosshair and a tooltip listing every series
// at the hovered position, which is the default interaction for a line chart.

import { useState } from "react";
import { GridY, Legend, Tooltip, axisFor, useTooltip, useWidth } from "./primitives.jsx";

/**
 * One line per year over the three observed months.  The years are an ordered
 * series, so they take the single-hue ramp; each line is also direct-labelled at
 * its last point, so identity never rests on colour alone.
 */
export function MonthLines({ series, colors, labels, xLabels, formatAxis, formatValue, height = 272 }) {
  const [ref, width] = useWidth();
  const { tip, show, hide } = useTooltip();
  const [hover, setHover] = useState(null);

  const pad = { top: 14, right: 54, bottom: 30, left: 62 };
  const w = Math.max(width, 280);
  const innerW = w - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const values = series.flatMap((s) => s.points.map((p) => p.value));
  const { ticks, top } = axisFor(Math.max(0, ...values), 4);
  const n = series[0]?.points.length || 1;
  const x = (i) => pad.left + (n === 1 ? innerW / 2 : (innerW * i) / (n - 1));
  const y = (v) => pad.top + innerH - (v / top) * innerH;

  const onMove = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const rel = ((event.clientX - box.left) / box.width) * w;
    const i = Math.max(0, Math.min(n - 1, Math.round(((rel - pad.left) / innerW) * (n - 1))));
    setHover(i);
    show(event, (
      <>
        <div className="th">{xLabels[i]}</div>
        {series.map((s, j) => (
          <div className="tr" key={s.year}>
            <i style={{ background: colors[j] }} />
            <span>{labels[j]}</span>
            <b>{formatValue(s.points[i].value)}</b>
          </div>
        ))}
      </>
    ));
  };

  return (
    <div ref={ref}>
      <svg
        className="chart"
        viewBox={`0 0 ${w} ${height}`}
        height={height}
        role="img"
        onMouseMove={onMove}
        onMouseLeave={() => { setHover(null); hide(); }}
      >
        <GridY ticks={ticks} scale={y} x0={pad.left} x1={w - pad.right} format={formatAxis} />
        <line className="axis-line" x1={pad.left} x2={w - pad.right} y1={y(0)} y2={y(0)} />
        {hover != null ? (
          <line className="axis-line" x1={x(hover)} x2={x(hover)} y1={pad.top} y2={y(0)} />
        ) : null}
        {series.map((s, j) => (
          <g key={s.year}>
            <path
              d={s.points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join("")}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{ stroke: colors[j] }}
            />
            {s.points.map((p, i) => (
              <circle
                key={p.month}
                cx={x(i)}
                cy={y(p.value)}
                r={hover === i ? 5 : 4}
                strokeWidth="2"
                style={{ fill: colors[j], stroke: "var(--surface)" }}
              />
            ))}
            <text
              className="label"
              x={x(n - 1) + 9}
              y={y(s.points[n - 1].value)}
              dominantBaseline="middle"
              style={{ fill: colors[j] }}
            >
              {labels[j]}
            </text>
          </g>
        ))}
        {xLabels.map((label, i) => (
          <text key={label} x={x(i)} y={height - 10} textAnchor="middle">
            {label}
          </text>
        ))}
      </svg>
      <Legend items={series.map((s, j) => ({ label: labels[j], color: colors[j] }))} />
      <Tooltip tip={tip} />
    </div>
  );
}

/**
 * Cumulative share of net sales against the share of customers.  The diagonal is
 * the even-spread reference, so the gap between curve and diagonal is the
 * concentration itself.
 */
export function ConcentrationCurve({ series, colors, labels, height = 270 }) {
  const [ref, width] = useWidth();
  const { tip, show, hide } = useTooltip();
  const [hover, setHover] = useState(null);

  const pad = { top: 14, right: 14, bottom: 34, left: 48 };
  const w = Math.max(width, 280);
  const innerW = w - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const n = series[0]?.points.length || 1;
  const x = (i) => pad.left + (innerW * (i + 1)) / n;
  const y = (v) => pad.top + innerH - (v / 100) * innerH;
  const ticks = [0, 25, 50, 75, 100];

  const onMove = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const rel = ((event.clientX - box.left) / box.width) * w;
    const i = Math.max(0, Math.min(n - 1, Math.round(((rel - pad.left) / innerW) * n - 1)));
    setHover(i);
    show(event, (
      <>
        <div className="th">Top {((i + 1) / n) * 100}% of customers</div>
        {series.map((s, j) => (
          <div className="tr" key={s.label}>
            <i style={{ background: colors[j] }} />
            <span>{labels[j]}</span>
            <b>{s.points[i].toFixed(1)}% of sales</b>
          </div>
        ))}
      </>
    ));
  };

  return (
    <div ref={ref}>
      <svg
        className="chart"
        viewBox={`0 0 ${w} ${height}`}
        height={height}
        role="img"
        onMouseMove={onMove}
        onMouseLeave={() => { setHover(null); hide(); }}
      >
        <GridY ticks={ticks} scale={y} x0={pad.left} x1={w - pad.right} format={(v) => `${v}%`} />
        <line
          className="grid-line"
          x1={pad.left}
          y1={y(0)}
          x2={w - pad.right}
          y2={y(100)}
          strokeDasharray="3 3"
        />
        {hover != null ? (
          <line className="axis-line" x1={x(hover)} x2={x(hover)} y1={pad.top} y2={y(0)} />
        ) : null}
        {series.map((s, j) => (
          <path
            key={s.label}
            d={s.points.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("")}
            fill="none"
            strokeWidth="2"
            strokeLinejoin="round"
            style={{ stroke: colors[j] }}
          />
        ))}
        <text x={pad.left} y={height - 10}>share of customers →</text>
        <text x={w - pad.right} y={height - 10} textAnchor="end">100%</text>
      </svg>
      <Legend items={series.map((s, j) => ({ label: labels[j], color: colors[j] }))} />
      <Tooltip tip={tip} />
    </div>
  );
}
