import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplet,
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
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  ListChecks,
  Check,
  ChartNoAxesCombined,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { slots, today, validate } from "./shared";

async function api(path, method = "GET", data = {}) {
  const r = await fetch("/" + path, {
    method,
    ...(method === "GET"
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
  });
  if (r.status === 204) return;
  const body = await r.json();
  if (!r.ok) {
    if (r.status === 401 && !["me", "login"].includes(path)) location.reload();
    throw Error(body.message);
  }
  return body;
}
const logo = (
  <strong className="brand">
    <i>
      <Droplet fill="white" />
    </i>
    Sweety
  </strong>
);
function Auth({ onLogin }) {
  const [register, setRegister] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      onLogin(
        await api(
          register ? "register" : "login",
          "POST",
          Object.fromEntries(new FormData(e.target)),
        ),
      );
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <form className="card" onSubmit={submit}>
        {logo}
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <p>
          {register
            ? "Start your personal glucose log."
            : "Sign in to see your glucose readings."}
        </p>
        {register && (
          <label>
            Full name
            <input name="name" required maxLength="80" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength="8"
            required
            placeholder="At least 8 characters"
          />
        </label>
        <ErrorText text={error} />
        <button className="primary" disabled={busy}>
          {register ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={() => {
            setRegister(!register);
            setError("");
          }}
        >
          {register
            ? "Already registered? Sign in"
            : "New to Sweety? Create account"}
        </button>
      </form>
    </main>
  );
}
function ErrorText({ text }) {
  return text ? <p role="alert">{text}</p> : null;
}
function Editor({ initial, close, refresh }) {
  const ref = useRef();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const { id, remove } = initial;
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const data = {
      day: form.get("day"),
      slot: Number(form.get("slot")),
      value: form.get("value") === "" ? null : Number(form.get("value")),
    };
    const msg = !remove && validate(data);
    if (msg) return setError(msg);
    setBusy(true);
    try {
      await api(
        id ? "readings/" + id : "readings",
        remove ? "DELETE" : id ? "PUT" : "POST",
        data,
      );
      refresh(remove ? initial.day : data.day);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="heading">
      <form onSubmit={submit} noValidate>
        <h2 id="heading">
          {remove ? "Delete reading?" : id ? "Edit reading" : "Add reading"}
        </h2>
        {remove ? (
          <p>
            Remove {initial.value} mg/dl for {slots[initial.slot]} on{" "}
            {initial.day}?
          </p>
        ) : (
          <>
            <label>
              Date
              <input
                name="day"
                type="date"
                defaultValue={initial.day}
                max={today()}
              />
            </label>
            <label>
              Time slot
              <select name="slot" defaultValue={initial.slot}>
                {slots.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Glucose value (mg/dl)
              <input
                name="value"
                type="number"
                inputMode="numeric"
                defaultValue={initial.value}
                placeholder="40–600"
              />
            </label>
          </>
        )}
        <ErrorText text={error} />
        <footer>
          <button type="button" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button disabled={busy} className={remove ? "danger" : "primary"}>
            {remove ? "Delete" : id ? "Save changes" : "Save reading"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
function shift(day, n) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
function pretty(day) {
  return new Date(day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
function Report({ day, data }) {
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
function Trend({ points, day }) {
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
function Dashboard({ user, logout }) {
  const [day, setDay] = useState(today),
    [version, reload] = useState(0),
    [data, setData] = useState(),
    [edit, setEdit] = useState(),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setError("");
    api("reports?day=" + day)
      .then((r) => {
        if (active) setData({ ...r, day });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [day, version]);
  const rows = data?.day === day ? data.readings : [];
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
        {data?.day === day ? (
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
        ) : (
          !error && <p>Loading…</p>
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
function App() {
  const [user, setUser] = useState();
  useEffect(() => {
    api("me")
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  if (user === undefined) return null;
  return user ? (
    <Dashboard user={user} logout={() => setUser(null)} />
  ) : (
    <Auth onLogin={setUser} />
  );
}
createRoot(document.getElementById("root")).render(<App />);
