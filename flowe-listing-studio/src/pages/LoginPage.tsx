import { FormEvent, useState } from "react";
import { api } from "../api";
import type { SessionInfo } from "../App";

export default function LoginPage({
  session,
  onLoggedIn,
}: {
  session: SessionInfo;
  onLoggedIn: () => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/login", { method: "POST", body: JSON.stringify({ password }) });
      await onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card stack" onSubmit={onSubmit}>
        <p className="muted">Flow.etc / flowe.etc</p>
        <h1>Listing Studio</h1>
        <p>Shared drafts for the listing team. One password, every device.</p>
        {!session.passwordConfigured && (
          <p className="banner error">
            STUDIO_PASSWORD is not set. Copy `.env.example` to `.env`, choose a password, and restart.
          </p>
        )}
        <label>
          Team password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p className="banner error">{error}</p>}
        <button className="primary" disabled={busy || !session.passwordConfigured}>
          {busy ? "Signing in…" : "Enter studio"}
        </button>
      </form>
    </div>
  );
}
