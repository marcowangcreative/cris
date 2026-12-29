import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import type { GarmentRecord, GarmentStatus } from "../../shared/types";

export default function GarmentListPage() {
  const navigate = useNavigate();
  const [garments, setGarments] = useState<GarmentRecord[]>([]);
  const [filter, setFilter] = useState<"all" | GarmentStatus>("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await api<{ garments: GarmentRecord[] }>("/api/garments");
    setGarments(data.garments);
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : "Could not load garments."));
  }, []);

  const visible = useMemo(
    () => garments.filter((garment) => filter === "all" || garment.status === filter),
    [garments, filter],
  );

  async function createGarment() {
    setBusy(true);
    try {
      const data = await api<{ garment: GarmentRecord }>("/api/garments", {
        method: "POST",
        body: JSON.stringify({ titleHint: "New garment" }),
      });
      navigate(`/garments/${data.garment.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a garment.");
    } finally {
      setBusy(false);
    }
  }

  async function openExample() {
    setBusy(true);
    try {
      const data = await api<{ garment: GarmentRecord }>("/api/example", { method: "POST" });
      navigate(`/garments/${data.garment.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the example.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>Garment drafts</h1>
        <p className="muted">
          Photograph the front, back, and label. Keep verified facts separate from estimates, then copy a
          marketplace listing.
        </p>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="primary" onClick={createGarment} disabled={busy}>
            New garment
          </button>
          <button className="ghost" onClick={openExample} disabled={busy}>
            Try an example
          </button>
        </div>
      </section>
      <div className="row">
        {(["all", "draft", "ready", "listed"] as const).map((status) => (
          <button
            key={status}
            className={filter === status ? "primary" : "ghost"}
            onClick={() => setFilter(status)}
          >
            {status}
          </button>
        ))}
      </div>
      {error && <p className="banner error">{error}</p>}
      <div className="grid cards">
        {visible.map((garment) => {
          const front = garment.photos.find((photo) => photo.slot === "front") || garment.photos[0];
          const title =
            garment.titleHint ||
            [garment.fields.brand.value, garment.fields.colors.value, garment.fields.category.value]
              .filter(Boolean)
              .join(" ") ||
            "Untitled garment";
          return (
            <Link key={garment.id} to={`/garments/${garment.id}`} className="card garment-card">
              {front ? (
                <img className="thumb" src={`/api/photos/${front.id}/file`} alt="" />
              ) : (
                <div className="thumb" />
              )}
              <div>
                <div className="row">
                  <strong>{title}</strong>
                  <span className={`status ${garment.status}`}>{garment.status}</span>
                  {garment.isExample && <span className="badge estimate">example</span>}
                </div>
                <p className="muted">
                  {garment.fields.brand.provenance === "VERIFIED" && garment.fields.brand.value
                    ? `Brand verified: ${garment.fields.brand.value}`
                    : "Brand unknown until a label is read"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
      {!visible.length && <p className="muted">No garments in this filter yet.</p>}
    </div>
  );
}
