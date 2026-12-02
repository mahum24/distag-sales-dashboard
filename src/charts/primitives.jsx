// Shared chart machinery: measurement, scales, ticks, the tooltip layer and the
// rounded-end bar geometry.  Charts are plain SVG, so the dashboard carries no
// charting library and every mark is styled by the design tokens.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Width of the container, so an SVG chart can be responsive without a library. */
export function useWidth(initial = 640) {
  const ref = useRef(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** A floating tooltip pinned to the pointer.  One instance per chart. */
export function useTooltip() {
  const [tip, setTip] = useState(null);
  const show = useCallback((event, content) => {
    setTip({ x: event.clientX, y: event.clientY, content });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  return { tip, show, hide };
}

export function Tooltip({ tip }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useEffect(() => {
    if (!tip || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const pad = 12;
    let left = tip.x + pad;
    let top = tip.y + pad;
    if (left + box.width > window.innerWidth - 8) left = tip.x - box.width - pad;
    if (top + box.height > window.innerHeight - 8) top = tip.y - box.height - pad;
    setPos({ left, top });
  }, [tip]);
  if (!tip) return null;
  return (
    <div className="tip" ref={ref} style={pos} role="tooltip">
      {tip.content}
    </div>
  );
}

export function TipRow({ color, label, value }) {
  return (
    <div className="tr">
      {color ? <i style={{ background: color }} /> : null}
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

/**
 * Round numbers for an axis, ending on a 1 / 2 / 2.5 / 5 step.
 *
 * The last tick is always at or above `max`, because the charts scale their marks
 * against it: a top tick below the largest value would draw that mark outside the
 * plotting area.
 */
export function axisFor(max, count = 4) {
  // The plotted range ends just above the largest value, and gridlines are drawn
  // only at round numbers inside it. Scaling to the next round number instead would
  // leave a third of the panel empty on a chart whose maximum falls just past a step.
  if (!(max > 0)) return { ticks: [0], top: 1 };
  const top = max * 1.04;
  return { ticks: niceTicks(max, count).filter((t) => t <= max * 1.02), top };
}

export function niceTicks(max, count = 4, min = 0) {
  if (max === min) return [min];
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  const ticks = [];
  const last = Math.ceil(max / step) * step;
  for (let v = Math.ceil(min / step) * step; v <= last + step * 0.001; v += step) {
    ticks.push(Math.round(v * 1e6) / 1e6);
  }
  return ticks;
}

/**
 * A bar with its data end rounded and its baseline end square, so the mark stays
 * anchored to the axis.  `side` is the end that carries the value.
 */
export function barPath(x, y, w, h, r = 4, side = "top") {
  const rad = Math.max(0, Math.min(r, side === "top" || side === "bottom" ? h : w, side === "top" || side === "bottom" ? w / 2 : h / 2));
  if (w <= 0 || h <= 0) return "";
  if (side === "top") {
    return `M${x},${y + h}V${y + rad}Q${x},${y} ${x + rad},${y}H${x + w - rad}Q${x + w},${y} ${x + w},${y + rad}V${y + h}Z`;
  }
  if (side === "bottom") {
    return `M${x},${y}V${y + h - rad}Q${x},${y + h} ${x + rad},${y + h}H${x + w - rad}Q${x + w},${y + h} ${x + w},${y + h - rad}V${y}Z`;
  }
  if (side === "right") {
    return `M${x},${y}H${x + w - rad}Q${x + w},${y} ${x + w},${y + rad}V${y + h - rad}Q${x + w},${y + h} ${x + w - rad},${y + h}H${x}Z`;
  }
  return `M${x + w},${y}H${x + rad}Q${x},${y} ${x},${y + rad}V${y + h - rad}Q${x},${y + h} ${x + rad},${y + h}H${x + w}Z`;
}

/** Recessive horizontal gridlines plus the baseline. */
export function GridY({ ticks, scale, x0, x1, format }) {
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid-line" x1={x0} x2={x1} y1={scale(t)} y2={scale(t)} />
          <text className="tick" x={x0 - 8} y={scale(t)} textAnchor="end" dominantBaseline="middle">
            {format(t)}
          </text>
        </g>
      ))}
    </g>
  );
}

export function Legend({ items }) {
  if (!items || items.length < 2) return null;
  return (
    <div className="legend">
      {items.map((it) => (
        <span key={it.label}>
          <i style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
