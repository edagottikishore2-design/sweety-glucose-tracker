import React, { useState, useEffect, useRef } from "react";
import { slots, today, validate } from "../../../../shared/readings.js";
import { api } from "../../services/api";
import ErrorText from "../common/ErrorText";
export default function Editor({ initial, close, refresh }) {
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
