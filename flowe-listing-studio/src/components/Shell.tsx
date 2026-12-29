import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { api } from "../api";
import type { SessionInfo } from "../App";

export default function Shell({
  session,
  onLogout,
  children,
}: {
  session: SessionInfo;
  onLogout: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <strong>Flow.etc Listing Studio</strong>
          <span>Internal resale desk</span>
        </NavLink>
        <nav className="nav">
          <NavLink to="/" end>
            Garments
          </NavLink>
          <NavLink to="/library">Library</NavLink>
          <NavLink to="/settings">Fees & limits</NavLink>
          <button
            className="ghost"
            onClick={async () => {
              await api("/api/logout", { method: "POST" });
              await onLogout();
            }}
          >
            Sign out
          </button>
        </nav>
      </header>
      {!session.vision.available && (
        <div className="page" style={{ marginBottom: 0 }}>
          <p className="banner">{session.vision.reason}</p>
        </div>
      )}
      <main className="page">{children}</main>
    </div>
  );
}
