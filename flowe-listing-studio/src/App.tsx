import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "./api";
import LoginPage from "./pages/LoginPage";
import GarmentListPage from "./pages/GarmentListPage";
import GarmentEditorPage from "./pages/GarmentEditorPage";
import LibraryPage from "./pages/LibraryPage";
import SettingsPage from "./pages/SettingsPage";
import Shell from "./components/Shell";

export interface SessionInfo {
  authenticated: boolean;
  passwordConfigured: boolean;
  vision: {
    available: boolean;
    provider: string | null;
    model: string | null;
    reason: string;
  };
}

export default function App() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [error, setError] = useState("");

  async function refresh() {
    try {
      const next = await api<SessionInfo>("/api/session");
      setSession(next);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach the studio server.");
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  if (error) {
    return (
      <div className="login-wrap">
        <div className="card login-card">
          <h1>Studio unavailable</h1>
          <p className="banner error">{error}</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-wrap">
        <p>Loading Flow.etc Listing Studio…</p>
      </div>
    );
  }

  if (!session.authenticated) {
    return <LoginPage session={session} onLoggedIn={refresh} />;
  }

  return (
    <Shell session={session} onLogout={refresh}>
      <Routes>
        <Route path="/" element={<GarmentListPage />} />
        <Route path="/garments/:id" element={<GarmentEditorPage session={session} />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
