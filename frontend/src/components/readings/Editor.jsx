import React, { useState, useEffect, useRef } from "react";
import { slots, today, validate } from "../../../../shared/readings.js";
import { api } from "../../services/api";

export default function Editor({ initial, close, refresh }) {
  const ref = useRef();
  const [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  useEffect(() => {
    if (error?.field)
      ref.current.querySelector('[name="' + error.field + '"]')?.focus();
  }, [error]);
  function feedback(name) {
    return error?.field === name
      ? { "aria-invalid": true, "aria-describedby": "reading-error" }
      : {};
  }
  const { id, remove } = initial;
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const data = {
      day: form.get("day"),
      slot: Number(form.get("slot")),
      value: form.get("value") === "" ? null : Number(form.get("value")),
    };
    const issue = !remove && validate(data);
    if (issue) return setError(issue);
    setError(null);
    setBusy(true);
    try {
      await api(
        id ? "readings/" + id : "readings",
        remove ? "DELETE" : id ? "PUT" : "POST",
        data,
      );
      refresh(remove ? initial.day : data.day);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="heading">
      <form onSubmit={submit} onChange={() => setError(null)} noValidate>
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
                {...feedback("day")}
                required
                type="date"
                defaultValue={initial.day}
                max={today()}
              />
            </label>
            <label>
              Time slot
              <select
                name="slot"
                {...feedback("slot")}
                required
                defaultValue={initial.slot}
              >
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
                {...feedback("value")}
                required
                type="number"
                inputMode="numeric"
                defaultValue={initial.value}
                placeholder="40–600"
              />
            </label>
          </>
        )}
        {error && (
          <p id="reading-error" role="alert">
            {error.message}
          </p>
        )}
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
