// Bar forms: grouped vertical bars for a dimension across the three years, and
// horizontal bars for a ranked list.  Both carry a per-mark hover tooltip, a 2px
// surface gap between adjacent bars and a rounded data end.

import { GridY, Legend, Tooltip, axisFor, barPath, useTooltip, useWidth } from "./primitives.jsx";

const GAP = 2;

/**
 * One group per dimension value, one bar per year.  Magnitude across an ordered
 * series, so the bars use the single-hue year ramp rather than categorical hues.
 */
export function GroupedBars({ rows, keys, colors, labels, formatAxis, formatValue, height = 260 }) {
  const [ref, width] = useWidth();
  const { tip, show, hide } = useTooltip();
  if (!rows.length) return <div className="empty">No data under the current filter.</div>;

  const pad = { top: 12, right: 8, bottom: 30, left: 62 };
  const w = Math.max(width, 260);
  const innerW = w - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(0, ...rows.flatMap((r) => keys.map((k) => r[k] || 0)));
  const { ticks, top } = axisFor(max, 4);
  const y = (v) => pad.top + innerH - (v / top) * innerH;

  const bandW = innerW / rows.length;
  // Capped, so a single group under a narrow filter does not become a slab.
  const barW = Math.min(46, Math.max(3, (bandW * 0.74) / keys.length - GAP));

  return (
    <div ref={ref}>
      <svg className="chart" viewBox={`0 0 ${w} ${height}`} height={height} role="img">
        <GridY ticks={ticks} scale={y} x0={pad.left} x1={w - pad.right} format={formatAxis} />
        <line className="axis-line" x1={pad.left} x2={w - pad.right} y1={y(0)} y2={y(0)} />
        {rows.map((row, i) => {
          const groupX = pad.left + bandW * i + (bandW - (barW + GAP) * keys.length + GAP) / 2;
          return (
            <g key={row.name}>
              {keys.map((k, j) => {
                const v = row[k] || 0;
                const h = Math.max(0, y(0) - y(v));
                const x = groupX + j * (barW + GAP);
                return (
                  <path
                    key={k}
                    d={barPath(x, y(v), barW, h, 4, "top")}
                    style={{ fill: colors[j] }}
                    onMouseMove={(e) =>
                      show(e, (
                        <>
                          <div className="th">{row.name}</div>
                          {keys.map((kk, jj) => (
                            <div className="tr" key={kk}>
                              <i style={{ background: colors[jj] }} />
                              <span>{labels[jj]}</span>
                              <b>{formatValue(row[kk] || 0)}</b>
                            </div>
                          ))}
                        </>
                      ))
                    }
                    onMouseLeave={hide}
                  />
                );
              })}
              <text x={pad.left + bandW * i + bandW / 2} y={height - 10} textAnchor="middle">
                {row.name}
              </text>
            </g>
          );
        })}
      </svg>
      <Legend items={keys.map((k, j) => ({ label: labels[j], color: colors[j] }))} />
      <Tooltip tip={tip} />
    </div>
  );
}

/**
 * A ranked horizontal list.  Values are direct-labelled at the end of every bar,
 * which is also the relief that lets a sub-3:1 fill carry meaning.
 */
export function BarsH({ rows, format, height, rowHeight = 26, accent = "var(--s1)", tipNote, labelWidth = 170 }) {
  const [ref, width] = useWidth();
  const { tip, show, hide } = useTooltip();
  if (!rows.length) return <div className="empty">No data under the current filter.</div>;

  const labelW = Math.min(labelWidth, Math.max(74, ...rows.map((r) => r.name.length * 6.6)));
  const valueW = 92;
  const h = height || rows.length * rowHeight + 6;
  const w = Math.max(width, 280);
  const trackW = Math.max(40, w - labelW - valueW - 12);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));

  return (
    <div ref={ref}>
      <svg className="chart" viewBox={`0 0 ${w} ${h}`} height={h} role="img">
        {rows.map((row, i) => {
          const y = i * rowHeight + 3;
          const barH = Math.min(14, rowHeight - GAP * 4);
          const len = (Math.abs(row.value) / max) * trackW;
          const fill = row.color || (row.highlight ? accent : "var(--s1)");
          return (
            <g
              key={row.name}
              onMouseMove={(e) =>
                show(e, (
                  <>
                    <div className="th">{row.name}</div>
                    <div className="tr">
                      <i style={{ background: fill }} />
                      <span>{row.tipLabel || "Value"}</span>
                      <b>{format(row.value)}</b>
                    </div>
                    {row.tipExtra ? <div className="tn">{row.tipExtra}</div> : null}
                    {tipNote ? <div className="tn">{tipNote}</div> : null}
                  </>
                ))
              }
              onMouseLeave={hide}
            >
              <rect className="hit" x={0} y={y - 3} width={w} height={rowHeight} />
              <text x={0} y={y + barH / 2} dominantBaseline="middle">
                {row.name}
              </text>
              <path
                d={barPath(labelW, y + (rowHeight - barH) / 2 - 3, len, barH, 4, "right")}
                style={{ fill, opacity: row.dim ? 0.45 : 1 }}
              />
              <text
                className="label"
                x={labelW + len + 7}
                y={y + barH / 2}
                dominantBaseline="middle"
              >
                {format(row.value)}
              </text>
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}
