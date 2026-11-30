import React from 'react';
import { MonthlySummary } from '../types/apna';
import { formatRs } from '../utils/calculations';

interface MonthlyBarChartProps {
  data: MonthlySummary[];
}

export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({ data }) => {
  const maxValue = Math.max(1, ...data.map((d) => d.totalAmount));

  return (
    <div className="w-full">
      <div className="grid h-52 grid-cols-6 items-end gap-2 border-b border-orange-100 pb-2 pt-6 sm:gap-4">
        {data.map((item) => {
          const heightPct =
            item.totalAmount <= 0
              ? 6
              : Math.max(12, Math.round((item.totalAmount / maxValue) * 100));
          return (
            <div key={item.monthKey} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="tabular-nums max-w-full truncate text-[11px] font-semibold text-zinc-700">
                {item.totalAmount > 0 ? formatRs(item.totalAmount) : '0'}
              </span>
              <div className="relative flex w-full max-w-[44px] flex-1 items-end justify-center">
                <div
                  className={`w-full rounded-t-xl transition-all duration-300 ${
                    item.totalAmount > 0
                      ? 'bg-gradient-to-t from-[#F97316] to-[#FF8C42]'
                      : 'bg-orange-100'
                  }`}
                  style={{ height: `${heightPct}%` }}
                  title={`${item.monthLabel}: ${formatRs(item.totalAmount)}`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2.5 grid grid-cols-6 gap-2 text-center sm:gap-4">
        {data.map((item) => (
          <span key={item.monthKey} className="truncate text-xs font-medium text-zinc-500">
            {item.monthLabel}
          </span>
        ))}
      </div>
    </div>
  );
};

export interface SavingLinePoint {
  label: string;
  value: number;
}

interface SimpleSavingLineChartProps {
  points: SavingLinePoint[];
}

export const SimpleSavingLineChart: React.FC<SimpleSavingLineChartProps> = ({ points }) => {
  const safePoints: SavingLinePoint[] =
    points.length >= 2
      ? points
      : points.length === 1
        ? [{ label: 'Start', value: 0 }, points[0]]
        : [
            { label: 'Start', value: 0 },
            { label: 'Today', value: 0 },
          ];

  const firstVal = safePoints[0].value;
  const lastVal = safePoints[safePoints.length - 1].value;
  const prevVal = safePoints[safePoints.length - 2].value;

  const isDecreasing = lastVal < prevVal || (lastVal === prevVal && lastVal < firstVal) || lastVal < 0;
  const isNeutral = !isDecreasing && lastVal === 0 && firstVal === 0;

  const lineColor = isDecreasing ? '#DC2626' : '#2563EB';
  const fillId = isDecreasing ? 'savingLineRedGrad' : 'savingLineBlueGrad';

  const values = safePoints.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = Math.max(1, rawMax - rawMin);
  const padY = span * 0.12;
  const minBound = rawMin - padY;
  const maxBound = rawMax + padY;
  const range = Math.max(1, maxBound - minBound);

  const width = 360;
  const height = 180;
  const padLeft = 18;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = safePoints.map((p, idx) => {
    const x =
      safePoints.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (safePoints.length - 1)) * plotW;
    const normY = (p.value - minBound) / range;
    const y = padTop + (1 - normY) * plotH;
    return { x, y, ...p };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPoints = `${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} ${polylinePoints} ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)}`;

  const formatSignedRs = (val: number) =>
    val < 0 ? `-Rs. ${Math.abs(Math.round(val)).toLocaleString('en-US')}` : formatRs(val);

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-zinc-950">
            Bachat Graph · Savings Line
          </h3>
          <p className="text-[11px] font-medium text-zinc-500">
            بچت بڑھنے پر نیلی لکیر اوپر · کم ہونے پر سرخ لکیر نیچے
          </p>
        </div>

        <span
          className={`inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-extrabold ${
            isDecreasing
              ? 'bg-red-50 text-[#DC2626]'
              : 'bg-blue-50 text-[#2563EB]'
          }`}
        >
          {isNeutral
            ? 'Bachat Shuru Karein · Start Saving'
            : isDecreasing
              ? 'Kam Ho Rahi Hai · Decreasing ↓'
              : 'Barh Rahi Hai · Increasing ↑'}
        </span>
      </div>

      <div className="w-full overflow-hidden rounded-2xl border border-zinc-100 bg-[#FFF8F0]/40 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full"
          role="img"
          aria-label={isDecreasing ? 'Savings decreasing line chart' : 'Savings increasing line chart'}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal guide lines */}
          {[0, 0.5, 1].map((t) => {
            const gy = padTop + t * plotH;
            return (
              <line
                key={t}
                x1={padLeft}
                y1={gy}
                x2={width - padRight}
                y2={gy}
                stroke="#E4E4E7"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            );
          })}

          {/* Area fill under the line */}
          <polygon points={areaPoints} fill={`url(#${fillId})`} />

          {/* Main trend line */}
          <polyline
            fill="none"
            stroke={lineColor}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />

          {/* Data point circles */}
          {coords.map((c, idx) => (
            <g key={`${c.label}-${idx}`}>
              <circle
                cx={c.x}
                cy={c.y}
                r={idx === coords.length - 1 ? 5.5 : 3.5}
                fill={lineColor}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          ))}
        </svg>

        <div dir="ltr" className="mt-1 flex items-center justify-between px-1 text-xs font-bold">
          <span className="text-zinc-500">
            {coords[0].label}: {formatSignedRs(coords[0].value)}
          </span>
          <span className={isDecreasing ? 'text-[#DC2626]' : 'text-[#2563EB]'}>
            {coords[coords.length - 1].label}: {formatSignedRs(coords[coords.length - 1].value)}
          </span>
        </div>
      </div>
    </div>
  );
};

export interface IncomeExpensePoint {
  dateIso: string;
  label: string;
  income: number;
  expense: number;
  dayIncome: number;
  dayExpense: number;
}

interface IncomeVsExpenseGraphProps {
  points: IncomeExpensePoint[];
  totalIncome: number;
  totalExpense: number;
}

function formatCompactRsAxis(val: number): string {
  const abs = Math.abs(Math.round(val));
  if (abs >= 1_000_000) {
    return `Rs. ${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 100_000) {
    return `Rs. ${Math.round(abs / 1_000)}k`;
  }
  return `Rs. ${abs.toLocaleString('en-US')}`;
}

function formatSignedRsAmount(val: number): string {
  if (!Number.isFinite(val)) return 'Rs. 0';
  const rounded = Math.round(val);
  if (rounded < 0) {
    return `-Rs. ${Math.abs(rounded).toLocaleString('en-US')}`;
  }
  return `Rs. ${rounded.toLocaleString('en-US')}`;
}

export const IncomeVsExpenseGraph: React.FC<IncomeVsExpenseGraphProps> = ({
  points,
  totalIncome,
  totalExpense,
}) => {
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const [touchedIndex, setTouchedIndex] = React.useState<number | null>(null);

  const safePoints: IncomeExpensePoint[] =
    points.length >= 2
      ? points
      : points.length === 1
        ? [
            {
              dateIso: points[0].dateIso,
              label: 'Start',
              income: 0,
              expense: 0,
              dayIncome: 0,
              dayExpense: 0,
            },
            points[0],
          ]
        : [
            {
              dateIso: '',
              label: 'Start',
              income: 0,
              expense: 0,
              dayIncome: 0,
              dayExpense: 0,
            },
            {
              dateIso: '',
              label: 'Today',
              income: totalIncome,
              expense: totalExpense,
              dayIncome: totalIncome,
              dayExpense: totalExpense,
            },
          ];

  const isProfit = totalIncome > totalExpense;
  const isLoss = totalExpense > totalIncome;

  const rawMax = Math.max(
    100,
    ...safePoints.map((p) => Math.max(p.income, p.expense))
  );
  const yMax = Math.ceil((rawMax * 1.12) / 10) * 10;

  const width = 380;
  const height = 210;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = safePoints.map((p, idx) => {
    const x =
      safePoints.length <= 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (safePoints.length - 1)) * plotW;
    const yIncome = padTop + (1 - p.income / yMax) * plotH;
    const yExpense = padTop + (1 - p.expense / yMax) * plotH;
    return { ...p, x, yIncome, yExpense };
  });

  const incomePolyline = coords
    .map((c) => `${c.x.toFixed(1)},${c.yIncome.toFixed(1)}`)
    .join(' ');
  const expensePolyline = coords
    .map((c) => `${c.x.toFixed(1)},${c.yExpense.toFixed(1)}`)
    .join(' ');

  const selectedIdx =
    touchedIndex !== null && touchedIndex >= 0 && touchedIndex < coords.length
      ? touchedIndex
      : null;
  const activePoint = selectedIdx !== null ? coords[selectedIdx] : null;

  const selectNearestByClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || coords.length === 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * width;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - svgX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setTouchedIndex(bestIdx);
  };

  // Pick up to 4 readable date tick indices along bottom axis
  const xTickIndices = (() => {
    if (coords.length <= 4) return coords.map((_, idx) => idx);
    const step = (coords.length - 1) / 3;
    return Array.from(
      new Set([0, Math.round(step), Math.round(step * 2), coords.length - 1])
    );
  })();

  const yTicks = [
    { value: yMax, y: padTop },
    { value: yMax / 2, y: padTop + plotH / 2 },
    { value: 0, y: padTop + plotH },
  ];

  return (
    <div className="w-full space-y-3">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-extrabold text-zinc-950">
          Income vs Expense Graph
        </h3>

        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#2563EB]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            <span>Income</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#DC2626]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            <span>Expense</span>
          </span>
        </div>
      </div>

      {/* Interactive Touch Amount Readout */}
      <div
        dir="ltr"
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#FFF8F0]/60 px-3 py-2 text-xs"
      >
        {activePoint ? (
          <>
            <span className="font-extrabold text-zinc-700">
              {activePoint.label}
            </span>
            <div className="flex flex-wrap items-center gap-3 font-extrabold tabular-nums">
              <span className="text-[#2563EB]">
                Income: {formatSignedRsAmount(activePoint.income)}
              </span>
              <span className="text-[#DC2626]">
                Expense: {formatSignedRsAmount(activePoint.expense)}
              </span>
            </div>
          </>
        ) : (
          <span className="font-semibold text-zinc-500">
            Touch the graph line to see Rs. amount ({isProfit ? 'Profit ↗' : isLoss ? 'Loss ↙' : 'Balanced'})
          </span>
        )}
      </div>

      {/* Graph Canvas (Always LTR so Rs. amount stays on the left side) */}
      <div
        dir="ltr"
        className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white p-2.5"
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full touch-none select-none"
          role="img"
          aria-label="Income vs Expense Graph"
          onPointerDown={(e) => selectNearestByClientX(e.clientX)}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'mouse') {
              selectNearestByClientX(e.clientX);
            }
          }}
          onTouchStart={(e) => {
            if (e.touches[0]) selectNearestByClientX(e.touches[0].clientX);
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) selectNearestByClientX(e.touches[0].clientX);
          }}
        >
          <defs>
            <linearGradient id="incomeBlueArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="expenseRedArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DC2626" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#DC2626" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines + Left Side Rs. Amounts */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke={idx === yTicks.length - 1 ? '#D4D4D8' : '#E4E4E7'}
                strokeDasharray={idx === yTicks.length - 1 ? undefined : '4 4'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={tick.y + 3.5}
                textAnchor="end"
                fontSize="10"
                fontWeight="700"
                fill="#52525B"
              >
                {formatCompactRsAxis(tick.value)}
              </text>
            </g>
          ))}

          {/* Left Y-Axis vertical border */}
          <line
            x1={padLeft}
            y1={padTop}
            x2={padLeft}
            y2={padTop + plotH}
            stroke="#D4D4D8"
            strokeWidth="1.2"
          />

          {/* Area fills */}
          <polygon
            points={`${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} ${incomePolyline} ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)}`}
            fill="url(#incomeBlueArea)"
          />
          <polygon
            points={`${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} ${expensePolyline} ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)}`}
            fill="url(#expenseRedArea)"
          />

          {/* Expense Red Line */}
          <polyline
            fill="none"
            stroke="#DC2626"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={expensePolyline}
          />

          {/* Income Blue Line */}
          <polyline
            fill="none"
            stroke="#2563EB"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={incomePolyline}
          />

          {/* Active vertical hairline when touched */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padTop}
              x2={activePoint.x}
              y2={padTop + plotH}
              stroke="#71717A"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
          )}

          {/* Data Point Circles */}
          {coords.map((c, idx) => {
            const isSelected = selectedIdx === idx;
            return (
              <g key={`${c.label}-${idx}`}>
                <circle
                  cx={c.x}
                  cy={c.yExpense}
                  r={isSelected ? 6 : 3.5}
                  fill="#DC2626"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <circle
                  cx={c.x}
                  cy={c.yIncome}
                  r={isSelected ? 6.5 : 4}
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            );
          })}

          {/* Direction Arrow Cue (UP-RIGHT on Profit, DOWN-LEFT on Loss) */}
          {coords.length >= 2 && isProfit && (
            <text
              x={width - padRight - 2}
              y={Math.max(padTop + 12, coords[coords.length - 1].yIncome - 8)}
              textAnchor="end"
              fontSize="12"
              fontWeight="800"
              fill="#2563EB"
            >
              ↗
            </text>
          )}
          {coords.length >= 2 && isLoss && (
            <text
              x={padLeft + 8}
              y={padTop + plotH - 8}
              textAnchor="start"
              fontSize="12"
              fontWeight="800"
              fill="#DC2626"
            >
              ↙
            </text>
          )}

          {/* Bottom Dates along X-Axis */}
          {xTickIndices.map((idx) => {
            const c = coords[idx];
            const anchor =
              idx === 0
                ? 'start'
                : idx === coords.length - 1
                  ? 'end'
                  : 'middle';
            return (
              <text
                key={`x-${idx}`}
                x={c.x}
                y={height - 10}
                textAnchor={anchor}
                fontSize="10"
                fontWeight="700"
                fill="#52525B"
              >
                {c.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
