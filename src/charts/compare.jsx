// Comparison forms used by the forecast section: actual against forecast as a
// connected pair, and signed error around a zero line.

import { Legend, Tooltip, barPath, useTooltip, useWidth } from "./primitives.jsx";

/**
 * One row per cell, with actual and forecast as two markers joined by the gap
 * between them.  The pair reads as "how far off, and in which direction" without
 * needing two bars or a second axis.
 */
export function ActualVsForecast({ rows, format, colors, labels, rowHeight = 28 }) {
  const [ref, width] = useWidth();
  const { tip, show, hide } = useTooltip();
  if (!rows.length) return <div className="empty">No cells under the current filter.</div>;

  const labelW = Math.min(190, Math.max(96, ...rows.map((r) => r.name.length * 6.6)));
  const pad = { right: 16 };
  const w = Math.max(width, 300);
  const trackW = Math.max(60, w - labelW - pad.right - 8);
  const max = Math.max(1, ...rows.flatMap((r) => [r.actual, r.forecast]));
  const x = (v) => labelW + (v / max) * trackW;

  return (
    <div ref={ref}>
      <svg className="chart" viewBox={`0 0 ${w} ${rows.length * rowHeight + 6}`} height={rows.length * rowHeight + 6} role="img">
        {rows.map((row, i) => {
          const cy = i * rowHeight + rowHeight / 2;
          const a = x(row.actual);
          const f = x(row.forecast);
          return (
            <g
              key={row.name}
              onMouseMove={(e) =>
                show(e, (
                  <>
                    <div className="th">{row.name}</div>
                    <div className="tr"><i style={{ background: colors[0] }} /><span>{labels[0]}</span><b>{format(row.actual)}</b></div>
                    <div className="tr"><i style={{ background: colors[1] }} /><span>{labels[1]}</span><b>{format(row.forecast)}</b></div>
                    <div className="tn">{row.note}</div>
                  </>
                ))
              }
              onMouseLeave={hide}
            >
              <rect className="hit" x={0} y={i * rowHeight} width={w} height={rowHeight} />
              <text x={0} y={cy} dominantBaseline="middle">{row.name}</text>
              <line x1={Math.min(a, f)} x2={Math.max(a, f)} y1={cy} y2={cy} strokeWidth="2" style={{ stroke: "var(--axis)" }} />
              <circle cx={f} cy={cy} r="5" strokeWidth="2" style={{ fill: colors[1], stroke: "var(--surface)" }} />
              <circle cx={a} cy={cy} r="5" strokeWidth="2" style={{ fill: colors[0], stroke: "var(--surface)" }} />
            </g>
          );
        })}
      </svg>
      <Legend items={[{ label: labels[0], color: colors[0] }, { label: labels[1], color: colors[1] }]} />
      <Tooltip tip={tip} />
    </div>
  );
}

/**
 * Signed values around a zero line.  Over-forecast and under-forecast are opposite
 * states, so this is a diverging encoding: two poles with a neutral centre, never a
 * single ramp.
 */
export function DivergingBars({ rows, format, height, rowHeight = 24, positiveLabel, negativeLabel }) {
  const [ref, width] = useWidth();
  const { tip, show, hide } = useTooltip();
  if (!rows.length) return <div className="empty">No data under the current filter.</div>;

  const labelW = Math.min(190, Math.max(96, ...rows.map((r) => r.name.length * 6.6)));
  const valueW = 72;
  const w = Math.max(width, 300);
  const trackW = Math.max(60, w - labelW - valueW - 16);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  const zero = labelW + trackW / 2;
  const scale = (v) => (v / max) * (trackW / 2);
  const h = height || rows.length * rowHeight + 24;

  return (
    <div ref={ref}>
      <svg className="chart" viewBox={`0 0 ${w} ${h}`} height={h} role="img">
        <line className="axis-line" x1={zero} x2={zero} y1={0} y2={rows.length * rowHeight} />
        {rows.map((row, i) => {
          const y = i * rowHeight;
          const barH = Math.min(13, rowHeight - 8);
          const len = Math.abs(scale(row.value));
          const positive = row.value >= 0;
          return (
            <g
              key={row.name}
              onMouseMove={(e) =>
                show(e, (
                  <>
                    <div className="th">{row.name}</div>
                    <div className="tr">
                      <i style={{ background: positive ? "var(--s1)" : "var(--bad)" }} />
                      <span>{positive ? positiveLabel : negativeLabel}</span>
                      <b>{format(row.value)}</b>
                    </div>
                    {row.note ? <div className="tn">{row.note}</div> : null}
                  </>
                ))
              }
              onMouseLeave={hide}
            >
              <rect className="hit" x={0} y={y} width={w} height={rowHeight} />
              <text x={0} y={y + rowHeight / 2} dominantBaseline="middle">{row.name}</text>
              <path
                d={barPath(positive ? zero + 1 : zero - 1 - len, y + (rowHeight - barH) / 2, len, barH, 4, positive ? "right" : "left")}
                style={{ fill: positive ? "var(--s1)" : "var(--bad)" }}
              />
              <text className="label" x={w - 4} y={y + rowHeight / 2} textAnchor="end" dominantBaseline="middle">
                {format(row.value)}
              </text>
            </g>
          );
        })}
        <text x={zero - 8} y={rows.length * rowHeight + 16} textAnchor="end">← {negativeLabel}</text>
        <text x={zero + 8} y={rows.length * rowHeight + 16}>{positiveLabel} →</text>
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}
