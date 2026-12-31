import React, { useState, useEffect } from "react";
import {
  LogOut,
  Sunrise,
  Sun,
  Coffee,
  Moon,
  Pencil,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { slots, today } from "../../../../shared/readings.js";
import { shift } from "../../lib/date";
import { api } from "../../services/api";
import { logo } from "../../components/layouts/Brand";
import ErrorText from "../../components/common/ErrorText";
import Editor from "../../components/readings/Editor";
import Report from "../../components/reports/Report";
import Trend from "../../components/reports/Trend";
export default function Dashboard({ user, logout }) {
  const [day, setDay] = useState(today),
    [version, reload] = useState(0),
    [result, setResult] = useState(),
    [edit, setEdit] = useState(),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    setError("");
    api("reports?day=" + day, "GET", {}, controller.signal)
      .then((data) => {
        if (active) setResult({ day, version, data });
      })
      .catch(() => {
        if (active) setResult({ day, version, failed: true });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [day, version]);

  // A save can invalidate a report even if the selected day stays the same.
  const current =
    result?.day === day && result.version === version ? result : null;
  const data = current?.data;
  const rows = data?.readings ?? [];
  const free = slots.findIndex((_, i) => !rows.some((r) => r.slot === i));
  return (
    <>
      <header>
        <div className="wrap row">
          {logo}
          <div className="profile">
            <i>{user.name[0].toUpperCase()}</i>
            <span>{user.name}</span>
            <button
              aria-label="Sign out"
              title="Sign out"
              onClick={() =>
                api("logout", "POST")
                  .then(logout)
                  .catch((e) => setError(e.message))
              }
            >
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row intro">
          <div>
            <h1>Glucose overview</h1>
            <p>Track your readings and review your progress.</p>
          </div>
          <div className="controls">
            <div className="date">
              <button
                aria-label="Previous day"
                onClick={() => setDay(shift(day, -1))}
              >
                <ChevronLeft />
              </button>
              <input
                aria-label="Selected date"
                type="date"
                value={day}
                max={today()}
                onChange={(e) => {
                  if (e.target.value && e.target.validity.valid)
                    setDay(e.target.value);
                }}
              />
              <button
                aria-label="Next day"
                disabled={day >= today()}
                onClick={() => setDay(shift(day, 1))}
              >
                <ChevronRight />
              </button>
            </div>
            <button
              className="primary"
              disabled={!data}
              onClick={() =>
                free === -1
                  ? setError("You can add only 4 readings per day.")
                  : setEdit({ day, slot: free })
              }
            >
              <Plus />
              Add reading
            </button>
          </div>
        </div>
        <ErrorText text={error} />
        {data ? (
          <>
            <Report day={day} data={data} />
            <div className="grid">
              <section className="card">
                <div className="row">
                  <h2>Daily readings</h2>
                  <strong className="count">{rows.length} of 4</strong>
                </div>
                {slots.map((s, i) => {
                  const Icon = [Sunrise, Coffee, Sun, Moon][i],
                    r = rows.find((x) => x.slot === i);
                  return (
                    <div className="slot" key={s}>
                      <i>
                        <Icon />
                      </i>
                      <strong>{s}</strong>
                      {r ? (
                        <>
                          <b>
                            {r.value} <small>mg/dl</small>
                          </b>
                          <button
                            aria-label={"Edit " + s}
                            onClick={() => setEdit(r)}
                          >
                            <Pencil />
                          </button>
                          <button
                            aria-label={"Delete " + s}
                            onClick={() => setEdit({ ...r, remove: true })}
                          >
                            <Trash2 />
                          </button>
                        </>
                      ) : (
                        <button onClick={() => setEdit({ day, slot: i })}>
                          <Plus />
                          Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
              <Trend day={day} points={data.trend} />
            </div>
          </>
        ) : current?.failed ? (
          <section className="card">
            <ErrorText text="Could not load your report. Check your connection and try again." />
            <button className="primary" onClick={() => reload((n) => n + 1)}>
              Retry report
            </button>
          </section>
        ) : (
          <p role="status">Loading report…</p>
        )}
        {edit && (
          <Editor
            initial={edit}
            close={() => setEdit(null)}
            refresh={(d) => {
              setEdit(null);
              setDay(d);
              reload((n) => n + 1);
            }}
          />
        )}
      </main>
    </>
  );
}
