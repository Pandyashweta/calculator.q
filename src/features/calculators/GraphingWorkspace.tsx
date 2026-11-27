import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { evaluateFunctionAt } from '../../engines/mathEngine';
import { formatNumber } from '../../utils/format';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { Button } from '../../components/ui/Primitives';

interface GraphSeries {
  id: string;
  expr: string;
  color: string;
  visible: boolean;
}

const SERIES_COLORS = ['#E54826', '#2563EB', '#059669', '#7C3AED'];

export function GraphingWorkspace() {
  const { setActiveOutput } = useWorkspaceStore();
  const [series, setSeries] = useState<GraphSeries[]>([
    { id: 'f1', expr: 'sin(x) * 2', color: SERIES_COLORS[0], visible: true },
    { id: 'f2', expr: '0.2 * x^2 - 2', color: SERIES_COLORS[1], visible: true },
  ]);
  const [xRange, setXRange] = useState(10); // [-xRange, +xRange]
  const [hoverX, setHoverX] = useState<number | null>(null);

  const width = 760;
  const height = 420;
  const yRange = (xRange * height) / width;

  const toSvgX = (x: number) => ((x + xRange) / (2 * xRange)) * width;
  const toSvgY = (y: number) => ((yRange - y) / (2 * yRange)) * height;

  const paths = useMemo(() => {
    const samples = 420;
    return series.map((s) => {
      if (!s.visible || !s.expr.trim()) return { ...s, d: '' };
      let d = '';
      let penDown = false;
      for (let i = 0; i <= samples; i++) {
        const x = -xRange + (i / samples) * (2 * xRange);
        const y = evaluateFunctionAt(s.expr, x);
        if (y === null || Math.abs(y) > yRange * 5) {
          penDown = false;
          continue;
        }
        const sx = toSvgX(x);
        const sy = toSvgY(y);
        d += `${penDown ? 'L' : 'M'}${sx.toFixed(1)},${sy.toFixed(1)} `;
        penDown = true;
      }
      return { ...s, d };
    });
  }, [series, xRange, yRange]);

  const samplePoints = useMemo(() => {
    const xs = [-4, -2, -1, 0, 1, 2, 4];
    return xs.map((x) => ({
      x,
      vals: series.map((s) => evaluateFunctionAt(s.expr, x)),
    }));
  }, [series]);

  useEffect(() => {
    const active = series.filter((s) => s.visible && s.expr.trim());
    const xProbe = hoverX ?? 0;
    setActiveOutput({
      calculatorId: 'graphing-calculator',
      calculatorName: '2D Function Graphing',
      output: {
        primaryLabel: `Cursor Probe at x = ${formatNumber(xProbe, 3)}`,
        primaryValue: active[0]
          ? `y = ${formatNumber(evaluateFunctionAt(active[0].expr, xProbe) ?? NaN, 4)}`
          : '—',
        formulaUsed: active.map((a, i) => `f${i + 1}(x) = ${a.expr}`).join(' · '),
        breakdown: active.map((a, i) => {
          const val = evaluateFunctionAt(a.expr, xProbe);
          return {
            label: `f${i + 1}(${formatNumber(xProbe, 2)})`,
            value: val !== null ? formatNumber(val, 4) : 'Undefined',
          };
        }),
      },
    });
  }, [series, hoverX, setActiveOutput]);

  const gridStep = xRange <= 5 ? 1 : xRange <= 12 ? 2 : xRange <= 25 ? 5 : 10;
  const xTicks: number[] = [];
  for (let x = -Math.floor(xRange / gridStep) * gridStep; x <= xRange; x += gridStep) xTicks.push(x);
  const yTicks: number[] = [];
  for (let y = -Math.floor(yRange / gridStep) * gridStep; y <= yRange; y += gridStep) yTicks.push(y);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const mathX = (px / width) * (2 * xRange) - xRange;
    setHoverX(mathX);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            2D Function Graphing Calculator
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Plot up to 4 simultaneous functions f(x). Hover the coordinate plane to inspect exact intersections and values.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => setXRange((r) => Math.max(2, r * 0.7))}>
            <ZoomIn className="w-3.5 h-3.5" />
            <span>Zoom In</span>
          </Button>
          <Button size="xs" variant="secondary" onClick={() => setXRange((r) => Math.min(50, r * 1.4))}>
            <ZoomOut className="w-3.5 h-3.5" />
            <span>Zoom Out</span>
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setXRange(10)}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset View</span>
          </Button>
        </div>
      </div>

      {/* Function Equations Editor */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] p-3 space-y-2">
        {series.map((s, idx) => (
          <div key={s.id} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-[3px] shrink-0" style={{ backgroundColor: s.color }} />
            <span className="font-mono text-xs text-neutral-500 shrink-0">f{idx + 1}(x) =</span>
            <input
              type="text"
              value={s.expr}
              onChange={(e) =>
                setSeries((prev) => prev.map((item) => (item.id === s.id ? { ...item, expr: e.target.value } : item)))
              }
              placeholder="e.g. sin(x), x^2 - 4, exp(-x^2)"
              className="flex-1 h-8 px-2.5 rounded-md bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-neutral-800 font-mono text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-neutral-400"
            />
            {series.length > 1 && (
              <button
                type="button"
                onClick={() => setSeries((prev) => prev.filter((item) => item.id !== s.id))}
                aria-label="Remove equation"
                className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
        {series.length < 4 && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() =>
              setSeries((prev) => [
                ...prev,
                { id: `f${Date.now()}`, expr: 'cos(x)', color: SERIES_COLORS[prev.length % SERIES_COLORS.length], visible: true },
              ])
            }
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Function</span>
          </Button>
        )}
      </div>

      {/* Interactive SVG Coordinate Plane */}
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverX(null)}
        >
          {/* Grid lines */}
          {xTicks.map((x) => {
            const sx = toSvgX(x);
            return (
              <g key={`gx-${x}`}>
                <line
                  x1={sx}
                  y1={0}
                  x2={sx}
                  y2={height}
                  stroke={x === 0 ? 'currentColor' : 'rgba(128,128,128,0.16)'}
                  strokeWidth={x === 0 ? 1.25 : 1}
                  className={x === 0 ? 'text-neutral-400 dark:text-neutral-600' : ''}
                />
                {x !== 0 && (
                  <text
                    x={sx + 3}
                    y={toSvgY(0) + 12}
                    fontSize="10"
                    className="fill-neutral-400 font-mono"
                  >
                    {x}
                  </text>
                )}
              </g>
            );
          })}

          {yTicks.map((y) => {
            const sy = toSvgY(y);
            return (
              <g key={`gy-${y}`}>
                <line
                  x1={0}
                  y1={sy}
                  x2={width}
                  y2={sy}
                  stroke={y === 0 ? 'currentColor' : 'rgba(128,128,128,0.16)'}
                  strokeWidth={y === 0 ? 1.25 : 1}
                  className={y === 0 ? 'text-neutral-400 dark:text-neutral-600' : ''}
                />
                {y !== 0 && (
                  <text
                    x={toSvgX(0) + 5}
                    y={sy - 3}
                    fontSize="10"
                    className="fill-neutral-400 font-mono"
                  >
                    {y}
                  </text>
                )}
              </g>
            );
          })}

          {/* Plotted Curves */}
          {paths.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill="none"
              stroke={p.color}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}

          {/* Interactive Hover Crosshair */}
          {hoverX !== null && (
            <g>
              <line
                x1={toSvgX(hoverX)}
                y1={0}
                x2={toSvgX(hoverX)}
                y2={height}
                stroke="#E54826"
                strokeOpacity="0.45"
                strokeDasharray="3 3"
              />
              {series.map((s) => {
                const y = evaluateFunctionAt(s.expr, hoverX);
                if (y === null || Math.abs(y) > yRange * 2) return null;
                return (
                  <circle
                    key={`pt-${s.id}`}
                    cx={toSvgX(hoverX)}
                    cy={toSvgY(y)}
                    r="4"
                    fill={s.color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                );
              })}
            </g>
          )}
        </svg>

        {/* Readout Bar */}
        <div className="px-4 py-2 border-t border-neutral-200/80 dark:border-neutral-800 bg-[#FAFAFA] dark:bg-[#151515] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-neutral-500">
            Domain: [{formatNumber(-xRange, 1)}, {formatNumber(xRange, 1)}]
          </span>
          <span className="text-neutral-800 dark:text-neutral-200 tabular-nums">
            {hoverX !== null
              ? `x = ${formatNumber(hoverX, 3)}  |  ` +
                series
                  .map((s, i) => {
                    const y = evaluateFunctionAt(s.expr, hoverX);
                    return `f${i + 1} = ${y !== null ? formatNumber(y, 3) : 'undef'}`;
                  })
                  .join('  ·  ')
              : 'Hover graph to trace exact coordinates'}
          </span>
        </div>
      </div>

      {/* Key Values Table */}
      <div className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 overflow-x-auto">
        <table className="w-full text-xs font-mono tabular-nums">
          <thead className="bg-[#FAFAFA] dark:bg-[#161616] border-b border-neutral-200/80 dark:border-neutral-800 text-neutral-500">
            <tr>
              <th className="text-left px-3.5 py-2 font-medium">x</th>
              {series.map((s, i) => (
                <th key={s.id} className="text-right px-3.5 py-2 font-medium" style={{ color: s.color }}>
                  f{i + 1}(x)
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {samplePoints.map((row) => (
              <tr key={row.x} className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
                <td className="px-3.5 py-1.5 text-neutral-600 dark:text-neutral-400">{row.x}</td>
                {row.vals.map((v, i) => (
                  <td key={i} className="px-3.5 py-1.5 text-right text-neutral-900 dark:text-neutral-100">
                    {v !== null ? formatNumber(v, 4) : '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
