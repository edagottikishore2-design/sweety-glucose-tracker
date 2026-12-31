import React, { useState } from "react";
import { api } from "../../services/api";
import { logo } from "../../components/layouts/Brand";
import ErrorText from "../../components/common/ErrorText";
export default function Auth({ onLogin }) {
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
