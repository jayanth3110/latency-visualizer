import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  YAxis,
  XAxis,
} from "recharts";
import { stats } from "../utils/metrics";
export type Point = { time: number; ms: number | null };
export const clock = (time: number) =>
  new Date(time).toISOString().slice(11, 19) + " UTC";
export default function Trend({
  points,
  title,
}: {
  points: Point[];
  title: string;
}) {
  const { failures, ...metrics } = stats(points.map((p) => p.ms));
  const last = points.at(-1);
  return (
    <section className="trend">
      <div className="row">
        <h2>{title}</h2>
        <strong>
          {last?.ms == null ? (
            "—"
          ) : (
            <>
              {last.ms} <small>ms</small>
            </>
          )}
        </strong>
      </div>
      <small>
        {points.length} samples · {failures} failed{" "}
        {last && "· " + clock(last.time)}
      </small>
      <div className="numbers">
        {Object.entries(metrics).map(([k, v]) => (
          <div key={k}>
            <small>{k.toUpperCase()}</small>
            <b>{v ?? "—"}</b>
          </div>
        ))}
      </div>
      <div style={{ height: 116 }}>
        <ResponsiveContainer
          initialDimension={{ width: 260, height: 116 }}
          width="100%"
          height="100%"
        >
          <AreaChart data={points} margin={{ right: 12, top: 8 }}>
            <CartesianGrid vertical={false} stroke="#8294ae33" />
            <YAxis
              domain={["dataMin - 5", "dataMax + 5"]}
              width={35}
              tick={{ fontSize: 10, fill: "var(--muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <XAxis
              dataKey="time"
              tickFormatter={(t) => new Date(t).toISOString().slice(11, 19)}
              tick={{ fontSize: 10, fill: "var(--muted)" }}
              tickLine={false}
              axisLine={false}
              minTickGap={30}
              interval="preserveStartEnd"
            />
            <Tooltip
              labelFormatter={(t) => clock(Number(t))}
              contentStyle={{
                background: "#102237",
                color: "white",
                border: 0,
              }}
            />
            <Area
              dataKey="ms"
              stroke="var(--hot)"
              fill="var(--hot)"
              strokeWidth={2}
              fillOpacity={0.08}
              dot={points.length === 1}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {last && (last.ms === null || last.ms > 150) && (
        <p className="critical" role="alert">
          {last.ms === null ? "HTTP probe failed" : "High latency above 150 ms"}{" "}
          · {clock(last.time)}
        </p>
      )}
    </section>
  );
}
