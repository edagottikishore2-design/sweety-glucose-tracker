import React from "react";
import { ChartNoAxesCombined } from "lucide-react";
export default function Trend({ points, day }) {
  const values = points.map((p) => p.average);
  const min = Math.floor((Math.min(...values) - 5) / 10) * 10;
  const step = Math.max(5, Math.ceil((Math.max(...values) + 5 - min) / 20) * 5);
  const last = +day.slice(-2);
  const x = (d) => 42 + ((d - 1) * 418) / Math.max(last - 1, 1);
  const coords = points.map((p) => [
    x(+p.day.slice(-2)),
    190 - (40 * (p.average - min)) / step,
  ]);
  const line = coords.map((p) => p.join(",")).join(" ");
  return (
    <section className="card">
      <div className="row">
        <h2>Monthly trend</h2>
        <ChartNoAxesCombined color="teal" />
      </div>
      <p>
        Daily average in mg/dl ·{" "}
        {new Date(day).toLocaleString("en", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
      </p>
      {!points.length ? (
        <p>No readings yet this month.</p>
      ) : (
        <svg
          className="chart"
          viewBox="0 0 480 225"
          role="img"
          aria-label="Daily glucose averages this month"
        >
          <defs>
            <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#48c8ac" stopOpacity=".35" />
              <stop offset="1" stopColor="#48c8ac" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <text x="0" y={195 - i * 40}>
                {min + i * step}
              </text>
              <path
                d={"M42 " + (190 - i * 40) + "h418"}
                stroke="#dae5e4"
                strokeDasharray="4 4"
              />
            </g>
          ))}
          {Array.from(
            { length: Math.min(last, 7) },
            (_, i) =>
              1 +
              Math.round((i * (last - 1)) / Math.max(1, Math.min(last, 7) - 1)),
          ).map((n) => (
            <text key={n} x={x(n)} y="217" textAnchor="middle">
              {n}
            </text>
          ))}
          <polygon
            points={
              coords[0][0] + ",190 " + line + " " + coords.at(-1)[0] + ",190"
            }
            fill="url(#fade)"
          />
          <polyline
            points={line}
            stroke="#008578"
            strokeWidth="3"
            strokeLinejoin="round"
            fill="none"
          />
          {coords.map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="3.5"
              fill="white"
              stroke="#008578"
              strokeWidth="2"
            >
              <title>{points[i].day + " · " + values[i] + " mg/dl"}</title>
            </circle>
          ))}
        </svg>
      )}
    </section>
  );
}
