"use client";

import { useState } from "react";

// Two small hand-rolled SVG charts (no chart library): a multi-line chart for
// the breaking-point sweep, and a scatter for the experiment log. Both share
// one 0-1 y-axis, use thin marks, a legend, and a hover tooltip.

export interface Series {
  key: string;
  label: string;
  color: string;
  dash?: string;
  values: (number | null)[];
}

const W = 720;
const H = 320;
const M = { l: 48, r: 20, t: 16, b: 40 };
const iw = W - M.l - M.r;
const ih = H - M.t - M.b;

function Legend({ items }: { items: { label: string; color: string; dash?: string }[] }) {
  return (
    <div className="mb-2 flex flex-wrap gap-4 text-xs text-ink-2">
      {items.map((s) => (
        <span key={s.label} className="inline-flex items-center gap-1.5">
          <svg width="18" height="8" aria-hidden>
            <line x1="0" y1="4" x2="18" y2="4" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} />
          </svg>
          {s.label}
        </span>
      ))}
    </div>
  );
}

function YGrid({ threshold }: { threshold?: number }) {
  return (
    <g>
      {[0, 0.25, 0.5, 0.75, 1].map((v) => {
        const y = M.t + ih - v * ih;
        return (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y} y2={y} stroke="#ecebe6" />
            <text x={M.l - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#8a8a8a">
              {Math.round(v * 100)}%
            </text>
          </g>
        );
      })}
      {threshold != null && (
        <g>
          <line
            x1={M.l}
            x2={W - M.r}
            y1={M.t + ih - threshold * ih}
            y2={M.t + ih - threshold * ih}
            stroke="#191919"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text x={W - M.r} y={M.t + ih - threshold * ih - 5} textAnchor="end" fontSize="11" fill="#555">
            detector threshold
          </text>
        </g>
      )}
    </g>
  );
}

export function LineChart({
  x,
  xLabel,
  series,
  threshold,
  format = (v: number) => `${Math.round(v * 100)}%`,
}: {
  x: number[];
  xLabel: string;
  series: Series[];
  threshold?: number;
  format?: (v: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const xmin = Math.min(...x);
  const xmax = Math.max(...x);
  const sx = (v: number) => M.l + ((v - xmin) / (xmax - xmin || 1)) * iw;
  const sy = (v: number) => M.t + ih - Math.max(0, Math.min(1, v)) * ih;

  return (
    <div>
      <Legend items={series} />
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label="Line chart"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            let best = 0;
            x.forEach((v, i) => {
              if (Math.abs(sx(v) - px) < Math.abs(sx(x[best]) - px)) best = i;
            });
            setHover(best);
          }}
        >
          <YGrid threshold={threshold} />
          {x.map((v, i) => (
            <text key={i} x={sx(v)} y={H - M.b + 18} textAnchor="middle" fontSize="11" fill="#8a8a8a">
              {v}
            </text>
          ))}
          <text x={M.l + iw / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="#555">
            {xLabel}
          </text>
          {series.map((s) => {
            const pts = s.values
              .map((v, i) => (v == null ? null : `${sx(x[i])},${sy(v)}`))
              .filter(Boolean)
              .join(" ");
            return (
              <g key={s.key}>
                <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} />
                {s.values.map((v, i) =>
                  v == null ? null : (
                    <circle key={i} cx={sx(x[i])} cy={sy(v)} r={hover === i ? 5 : 3.5} fill={s.color} stroke="#fff" strokeWidth="2" />
                  ),
                )}
              </g>
            );
          })}
          {hover != null && <line x1={sx(x[hover])} x2={sx(x[hover])} y1={M.t} y2={M.t + ih} stroke="#bbb" />}
        </svg>
        {hover != null && (
          <div
            className="pointer-events-none absolute top-2 rounded-md border border-line bg-white px-3 py-2 text-xs shadow"
            style={{ left: `${(sx(x[hover]) / W) * 100}%`, transform: sx(x[hover]) > W / 2 ? "translateX(-110%)" : "translateX(10%)" }}
          >
            <div className="mb-1 font-medium">
              {xLabel}: {x[hover]}
            </div>
            {series.map((s) => (
              <div key={s.key} className="flex justify-between gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="tabular-nums">{s.values[hover] == null ? "–" : format(s.values[hover]!)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export interface Point {
  x: number;
  y: number;
  group: string;
  label: string;
}

export function ScatterChart({
  points,
  groups,
  xLabel,
  yLabel,
  threshold,
}: {
  points: Point[];
  groups: { key: string; label: string; color: string }[];
  xLabel: string;
  yLabel: string;
  threshold?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const sx = (v: number) => M.l + Math.max(0, Math.min(1, v)) * iw;
  const sy = (v: number) => M.t + ih - Math.max(0, Math.min(1, v)) * ih;
  const color = (g: string) => groups.find((x) => x.key === g)?.color ?? "#888";
  return (
    <div>
      <Legend items={groups} />
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Scatter chart">
          <YGrid threshold={threshold} />
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <text key={v} x={sx(v)} y={H - M.b + 18} textAnchor="middle" fontSize="11" fill="#8a8a8a">
              {Math.round(v * 100)}%
            </text>
          ))}
          <text x={M.l + iw / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="#555">
            {xLabel}
          </text>
          <text transform={`translate(12 ${M.t + ih / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#555">
            {yLabel}
          </text>
          <text x={M.l + 6} y={M.t + ih - 6} fontSize="11" fill="#0a7d1c">
            ↙ evaded, meaning lost
          </text>
          <text x={W - M.r - 6} y={M.t + ih - 6} fontSize="11" fill="#0a7d1c" textAnchor="end">
            evaded, meaning kept ↘
          </text>
          {points.map((p, i) => (
            <circle
              key={i}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={hover === i ? 7 : 5}
              fill={color(p.group)}
              stroke="#fff"
              strokeWidth="2"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: "default" }}
            />
          ))}
        </svg>
        {hover != null && (
          <div
            className="pointer-events-none absolute rounded-md border border-line bg-white px-3 py-2 text-xs shadow"
            style={{ left: `${(sx(points[hover].x) / W) * 100}%`, top: `${(sy(points[hover].y) / H) * 100}%`, transform: "translate(-50%, -120%)" }}
          >
            <div className="font-medium">{points[hover].label}</div>
            <div className="tabular-nums text-ink-2">
              {xLabel}: {Math.round(points[hover].x * 100)}% · {yLabel}: {Math.round(points[hover].y * 100)}%
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
