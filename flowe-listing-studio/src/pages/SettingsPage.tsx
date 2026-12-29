import { useEffect, useState } from "react";
import { api } from "../api";
import type { MarketplaceConfig, MarketplacesFile } from "../../shared/types";

export default function SettingsPage() {
  const [config, setConfig] = useState<MarketplacesFile | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api<MarketplacesFile>("/api/marketplaces")
      .then(setConfig)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load config."));
  }, []);

  if (!config) return <p>{error || "Loading settings…"}</p>;

  function updateMarketplace(id: string, patch: Partial<MarketplaceConfig>) {
    setConfig((current) => {
      if (!current) return current;
      return {
        ...current,
        marketplaces: {
          ...current.marketplaces,
          [id]: { ...current.marketplaces[id], ...patch },
        },
      };
    });
  }

  return (
    <div className="stack">
      <section className="hero">
        <h1>Fees and limits</h1>
        <p className="banner">{config.note}</p>
        <p className="muted">Last studio check: {config.checkedOn}. Edit numbers here after you verify them.</p>
      </section>
      {error && <p className="banner error">{error}</p>}
      {notice && <p className="banner ok">{notice}</p>}
      {Object.values(config.marketplaces).map((marketplace) => (
        <section className="panel stack" key={marketplace.id}>
          <h2>{marketplace.name}</h2>
          <p className="muted">{marketplace.titleLimitNote}</p>
          <div className="grid two">
            <label>
              Title max
              <input
                type="number"
                value={marketplace.titleMax}
                onChange={(event) =>
                  updateMarketplace(marketplace.id, { titleMax: Number(event.target.value) })
                }
              />
            </label>
            <label>
              Description max
              <input
                type="number"
                value={marketplace.descriptionMax}
                onChange={(event) =>
                  updateMarketplace(marketplace.id, { descriptionMax: Number(event.target.value) })
                }
              />
            </label>
          </div>
          <p className="banner">{marketplace.feeNote}</p>
          <FeeEditor
            marketplace={marketplace}
            onChange={(fee) => updateMarketplace(marketplace.id, { fee })}
          />
        </section>
      ))}
      <div className="row">
        <button
          className="primary"
          onClick={async () => {
            try {
              const next = await api<MarketplacesFile>("/api/marketplaces", {
                method: "PUT",
                body: JSON.stringify(config),
              });
              setConfig(next);
              setNotice("Saved. New listings and net prices will use these numbers.");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not save.");
            }
          }}
        >
          Save settings
        </button>
        <button
          className="ghost"
          onClick={async () => {
            const next = await api<MarketplacesFile>("/api/marketplaces/reset", { method: "POST" });
            setConfig(next);
            setNotice("Restored the defaults from config/marketplaces.json.");
          }}
        >
          Reset to file defaults
        </button>
      </div>
    </div>
  );
}

function FeeEditor({
  marketplace,
  onChange,
}: {
  marketplace: MarketplaceConfig;
  onChange: (fee: MarketplaceConfig["fee"]) => void;
}) {
  const fee = marketplace.fee;
  if (fee.type === "none") {
    return <p>Seller fee: none in the current default.</p>;
  }
  if (fee.type === "percent_plus_fixed") {
    return (
      <div className="grid two">
        <label>
          Percent
          <input
            type="number"
            step="0.1"
            value={fee.percent}
            onChange={(event) => onChange({ ...fee, percent: Number(event.target.value) })}
          />
        </label>
        <label>
          Fixed fee
          <input
            type="number"
            step="0.01"
            value={fee.fixed}
            onChange={(event) => onChange({ ...fee, fixed: Number(event.target.value) })}
          />
        </label>
      </div>
    );
  }
  if (fee.type === "poshmark") {
    return (
      <div className="grid two">
        <label>
          Flat fee under
          <input
            type="number"
            value={fee.flatUnder}
            onChange={(event) => onChange({ ...fee, flatUnder: Number(event.target.value) })}
          />
        </label>
        <label>
          Flat fee
          <input
            type="number"
            step="0.01"
            value={fee.flatFee}
            onChange={(event) => onChange({ ...fee, flatFee: Number(event.target.value) })}
          />
        </label>
        <label>
          Percent at or above threshold
          <input
            type="number"
            value={fee.percentAtOrAbove}
            onChange={(event) => onChange({ ...fee, percentAtOrAbove: Number(event.target.value) })}
          />
        </label>
      </div>
    );
  }
  return (
    <div className="grid two">
      <label>
        Percent
        <input
          type="number"
          step="0.1"
          value={fee.percent}
          onChange={(event) => onChange({ ...fee, percent: Number(event.target.value) })}
        />
      </label>
      <label>
        Per-order fee over $10
        <input
          type="number"
          step="0.01"
          value={fee.perOrderOver10}
          onChange={(event) => onChange({ ...fee, perOrderOver10: Number(event.target.value) })}
        />
      </label>
    </div>
  );
}
