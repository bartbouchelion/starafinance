"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from "recharts";
import {
  buildChartData,
  projectionEndpoint,
  formatCompactUSD,
  formatMonthYear,
  formatFullDate,
  formatCurrency,
  TIME_RANGES,
  type Snapshot,
  type TimeRange,
} from "@/lib/networth";

type LabelProps = {
  x?: string | number;
  y?: string | number;
  index?: number;
  value?: number | string | null;
};
type TooltipProps = {
  active?: boolean;
  label?: string;
  payload?: { dataKey?: string | number; value?: number | null }[];
};

function NetWorthTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length || !label) return null;
  const actual = payload.find((p) => p.dataKey === "actual" && p.value != null)?.value;
  const projected = payload.find((p) => p.dataKey === "projected" && p.value != null)?.value;
  return (
    <div className="rounded-[10px] border border-border bg-surface px-3 py-2 text-[12.5px] shadow-chat">
      <div className="mb-1 font-medium text-text">{formatFullDate(label)}</div>
      {actual != null ? (
        <div className="text-[#cdd3dd]">
          Net worth:{" "}
          <span className="num text-gradient-purple font-semibold">{formatCurrency(actual)}</span>
        </div>
      ) : null}
      {projected != null && actual == null ? (
        <div className="text-muted">
          Projected:{" "}
          <span className="num font-semibold text-[#9CA3AF]">{formatCurrency(projected)}</span>
        </div>
      ) : null}
    </div>
  );
}

export function NetWorthChart({ snapshots }: { snapshots: Snapshot[] }) {
  const [range, setRange] = useState<TimeRange>("6M");
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Measure the container ourselves — more reliable than ResponsiveContainer,
  // which intermittently renders nothing until a resize fires.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = useMemo(() => buildChartData(snapshots, range), [snapshots, range]);
  const endpoint = useMemo(() => projectionEndpoint(snapshots), [snapshots]);
  const lastIndex = data.length - 1;
  // Show every month tick when there are few points; thin evenly when there are many.
  const tickInterval = data.length <= 14 ? 0 : Math.floor(data.length / 12);

  // Label only the final projected point with its estimated value.
  function renderEndpoint(props: LabelProps) {
    const { index } = props;
    if (index !== lastIndex || endpoint == null || props.x == null || props.y == null) return null;
    const x = Number(props.x);
    const y = Number(props.y);
    return (
      <text x={x} y={y - 10} fill="url(#strokeGradient)" fontSize={12} fontWeight={600} textAnchor="end">
        {formatCompactUSD(endpoint)}
      </text>
    );
  }

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <div className="inline-flex gap-1 rounded-[10px] border border-border bg-surface-2 p-1 text-[12.5px]">
          {TIME_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-[7px] px-2.5 py-1 font-medium transition-colors ${
                range === r ? "bg-surface text-text" : "text-muted hover:text-text"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="w-full">
        {width > 0 ? (
          <ComposedChart
            width={width}
            height={320}
            data={data}
            margin={{ top: 16, right: 18, left: 4, bottom: 4 }}
          >
            <defs>
              <linearGradient id="strokeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
              <linearGradient id="areaFillGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(167, 139, 250, 0.55)" />
                <stop offset="50%" stopColor="rgba(167, 139, 250, 0.55)" />
                <stop offset="100%" stopColor="rgba(167, 139, 250, 0)" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1c1d21" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatMonthYear}
              tick={{ fill: "#8B95A5", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "#26282C" }}
              interval={tickInterval}
            />
            <YAxis
              tickFormatter={formatCompactUSD}
              tick={{ fill: "#8B95A5", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <Tooltip content={<NetWorthTooltip />} />
            <Area
              type="monotone"
              dataKey="actual"
              stroke="url(#strokeGradient)"
              fill="url(#areaFillGradient)"
              strokeWidth={3}
              dot={{ r: 3.5, fill: "#A78BFA", stroke: "#0b0b0f", strokeWidth: 2 }}
              activeDot={{ r: 5, fill: "#A78BFA", stroke: "#000", strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="projected"
              stroke="#9CA3AF"
              strokeDasharray="5 5"
              strokeWidth={2}
              dot={false}
              connectNulls
              isAnimationActive={false}
            >
              <LabelList dataKey="projected" content={renderEndpoint} />
            </Line>
          </ComposedChart>
        ) : (
          <div className="h-[320px]" />
        )}
      </div>

      <div className="mt-2 flex items-center gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-4 rounded-full"
            style={{ background: "linear-gradient(90deg,#A78BFA,#7C3AED)" }}
          />
          Net worth
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-4 border-t-2 border-dashed border-[#9CA3AF]" />
          Projected (12 mo)
        </span>
      </div>
    </div>
  );
}
