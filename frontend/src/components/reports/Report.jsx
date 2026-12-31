import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  ListChecks,
} from "lucide-react";
import { shift, pretty } from "../../lib/date";
export default function Report({ day, data }) {
  const [tab, setTab] = useState(0);
  const start = day.slice(0, 8) + "01",
    end = shift(start, -1);
  const range = [
    pretty(day),
    pretty(start) + " – " + pretty(day),
    pretty(end.slice(0, 8) + "01") + " – " + pretty(end),
  ][tab];
  const report = [data.daily, data.mtd, data.previous][tab];
  return (
    <section className="card report">
      <div className="row">
        <h2>Glucose report</h2>
        <nav>
          {["Daily", "Month to date", "Previous month"].map((t, i) => (
            <button key={t} aria-pressed={tab === i} onClick={() => setTab(i)}>
              {t}
            </button>
          ))}
        </nav>
      </div>
      <small>{range}</small>
      {report.count ? (
        <div className="metrics">
          {[
            ["Average", report.average.toFixed(1), Activity],
            ["Highest", report.high, ArrowUpRight],
            ["Lowest", report.low, ArrowDownRight],
            ["Readings", report.count, ListChecks],
          ].map(([label, value, Icon], i) => (
            <div key={label}>
              <span>
                <Icon />
                {label}
              </span>
              <b>{value}</b> {i !== 3 && <small>mg/dl</small>}
            </div>
          ))}
        </div>
      ) : (
        <p>
          No readings for this period yet. Select another date or add a reading.
        </p>
      )}
    </section>
  );
}
