import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import type { SessionInfo } from "../App";
import {
  FIELD_KEYS,
  FIELD_LABELS,
  NEVER_ESTIMATE,
  type CompRecord,
  type FieldKey,
  type GarmentFields,
  type GarmentRecord,
  type GarmentStatus,
  type MarketplaceListing,
  type PhotoSlot,
} from "../../shared/types";
import type { MarketplaceNet, PriceSuggestion } from "../../shared/pricing";

const SLOTS: Array<{ slot: PhotoSlot; label: string; hint: string }> = [
  { slot: "front", label: "Front", hint: "Full garment, front" },
  { slot: "back", label: "Back", hint: "Full garment, back" },
  { slot: "label", label: "Label / tag", hint: "Brand, size, fabric" },
  { slot: "detail", label: "Detail", hint: "Flaws, hardware, extra tags" },
];

export default function GarmentEditorPage({ session }: { session: SessionInfo }) {
  const { id } = useParams();
  const [garment, setGarment] = useState<GarmentRecord | null>(null);
  const [tab, setTab] = useState<"photos" | "facts" | "listings" | "pricing">("photos");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [pricing, setPricing] = useState<{
    suggestion: PriceSuggestion;
    nets: MarketplaceNet[];
    feeDisclaimer: string;
  } | null>(null);

  async function load() {
    if (!id) return;
    const data = await api<{ garment: GarmentRecord }>(`/api/garments/${id}`);
    setGarment(data.garment);
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : "Could not load garment."));
  }, [id]);

  useEffect(() => {
    if (!id || tab !== "listings") return;
    api<{ listings: MarketplaceListing[] }>(`/api/garments/${id}/listings`)
      .then((data) => setListings(data.listings))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not generate listings."));
  }, [id, tab, garment?.updatedAt]);

  useEffect(() => {
    if (!id || tab !== "pricing") return;
    api<{ suggestion: PriceSuggestion; nets: MarketplaceNet[]; feeDisclaimer: string }>(
      `/api/garments/${id}/pricing`,
    )
      .then(setPricing)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load pricing."));
  }, [id, tab, garment?.comps.length, garment?.updatedAt]);

  const factsSummary = useMemo(() => {
    if (!garment) return { verified: 0, estimate: 0, unknown: 0 };
    return FIELD_KEYS.reduce(
      (acc, key) => {
        acc[garment.fields[key].provenance.toLowerCase() as "verified" | "estimate" | "unknown"] += 1;
        return acc;
      },
      { verified: 0, estimate: 0, unknown: 0 },
    );
  }, [garment]);

  if (!garment) {
    return <p>{error || "Loading garment…"}</p>;
  }

  async function save(patch: Partial<{ titleHint: string; status: GarmentStatus; fields: GarmentFields }>) {
    if (!id) return;
    const data = await api<{ garment: GarmentRecord }>(`/api/garments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setGarment(data.garment);
  }

  async function upload(slot: PhotoSlot, files: FileList | null) {
    if (!id || !files?.length) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("slot", slot);
      Array.from(files).forEach((file) => body.append("photos", file));
      const data = await api<{ garment: GarmentRecord }>(`/api/garments/${id}/photos`, {
        method: "POST",
        body,
      });
      setGarment(data.garment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function runVision() {
    if (!id) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await api<{ garment: GarmentRecord }>(`/api/garments/${id}/vision`, { method: "POST" });
      setGarment(data.garment);
      setNotice("Vision draft saved. Check every ESTIMATE, and keep brand or fabric UNKNOWN unless the label is readable.");
      setTab("facts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vision failed. Enter fields by hand.");
      setTab("facts");
    } finally {
      setBusy(false);
    }
  }

  function updateField(key: FieldKey, value: string) {
    if (!garment) return;
    const provenance = value.trim() ? "VERIFIED" : "UNKNOWN";
    const fields = {
      ...garment.fields,
      [key]: { value, provenance, source: "user" as const },
    };
    setGarment({ ...garment, fields });
  }

  async function persistFields() {
    if (!garment) return;
    setBusy(true);
    try {
      await save({ fields: garment.fields, titleHint: garment.titleHint });
      setNotice("Facts saved for the team.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);
    setNotice("Copied to clipboard.");
  }

  return (
    <div className="stack">
      <p>
        <Link to="/">← All garments</Link>
      </p>
      <section className="hero">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h1>{garment.titleHint || "Garment draft"}</h1>
            <p className="muted">
              {factsSummary.verified} verified · {factsSummary.estimate} estimates · {factsSummary.unknown} unknown
            </p>
          </div>
          <label>
            Status
            <select
              value={garment.status}
              onChange={(event) => save({ status: event.target.value as GarmentStatus })}
            >
              <option value="draft">draft</option>
              <option value="ready">ready</option>
              <option value="listed">listed</option>
            </select>
          </label>
        </div>
        <label>
          Internal name
          <input
            value={garment.titleHint}
            onChange={(event) => setGarment({ ...garment, titleHint: event.target.value })}
            onBlur={() => save({ titleHint: garment.titleHint })}
          />
        </label>
      </section>

      {error && <p className="banner error">{error}</p>}
      {notice && <p className="banner ok">{notice}</p>}

      <div className="tabs">
        {(["photos", "facts", "listings", "pricing"] as const).map((name) => (
          <button
            key={name}
            className={tab === name ? "primary" : "ghost"}
            onClick={() => {
              setTab(name);
              setError("");
              setNotice("");
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === "photos" && (
        <section className="panel stack">
          <h2>Photos</h2>
          <p className="muted">Use the phone camera. Front, back, and a readable label give the cleanest draft.</p>
          <div className="photo-grid">
            {SLOTS.map((slot) => {
              const photos = garment.photos.filter((photo) => photo.slot === slot.slot);
              return (
                <div className="photo-slot" key={slot.slot}>
                  <strong>{slot.label}</strong>
                  <span className="muted">{slot.hint}</span>
                  {photos[0] ? (
                    <img src={`/api/photos/${photos[0].id}/file`} alt={`${slot.label} photo`} />
                  ) : (
                    <div className="thumb" style={{ width: "100%", height: 140 }} />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple={slot.slot === "detail"}
                    onChange={(event) => upload(slot.slot, event.target.files)}
                  />
                  {photos.map((photo) => (
                    <button
                      key={photo.id}
                      className="danger"
                      onClick={async () => {
                        const data = await api<{ garment: GarmentRecord }>(`/api/photos/${photo.id}`, {
                          method: "DELETE",
                        });
                        setGarment(data.garment);
                      }}
                    >
                      Remove {photo.originalName}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          {garment.photos.filter((photo) => photo.slot === "detail").length > 1 && (
            <div className="photo-grid">
              {garment.photos
                .filter((photo) => photo.slot === "detail")
                .slice(1)
                .map((photo) => (
                  <img key={photo.id} src={`/api/photos/${photo.id}/file`} alt="Detail" />
                ))}
            </div>
          )}
          <div className="row">
            <button className="primary" onClick={runVision} disabled={busy}>
              {session.vision.available ? "Draft facts from photos" : "Vision unavailable — enter facts by hand"}
            </button>
            <button className="ghost" onClick={() => setTab("facts")}>
              Skip to manual entry
            </button>
          </div>
        </section>
      )}

      {tab === "facts" && (
        <section className="panel stack">
          <h2>Facts and estimates</h2>
          <p className="banner">
            VERIFIED means a label/tag reading or a teammate typed it. ESTIMATE is a photo inference. UNKNOWN
            stays blank for brand, fabric %, MSRP, and original product name unless verified.
          </p>
          <div className="grid two">
            {FIELD_KEYS.map((key) => {
              const field = garment.fields[key];
              const lockedHint = NEVER_ESTIMATE.includes(key)
                ? "Never guessed. Leave blank unless the label or a person confirms it."
                : "Edit to mark as verified by the team.";
              return (
                <label key={key} className={`field ${field.provenance.toLowerCase()}`}>
                  <span className="row" style={{ justifyContent: "space-between" }}>
                    <span>{FIELD_LABELS[key]}</span>
                    <span className={`badge ${field.provenance.toLowerCase()}`}>{field.provenance}</span>
                  </span>
                  {key === "conditionNotes" || key === "aestheticKeywords" || key === "measurements" ? (
                    <textarea
                      value={field.value}
                      onChange={(event) => updateField(key, event.target.value)}
                    />
                  ) : (
                    <input value={field.value} onChange={(event) => updateField(key, event.target.value)} />
                  )}
                  <span className="muted">{lockedHint}</span>
                </label>
              );
            })}
          </div>
          <button className="primary" onClick={persistFields} disabled={busy}>
            Save facts
          </button>
        </section>
      )}

      {tab === "listings" && (
        <section className="stack">
          <div className="panel">
            <h2>Marketplace listings</h2>
            <p className="muted">
              Titles stay inside the limits in `config/marketplaces.json`. Check those numbers against current
              platform docs before a listing day.
            </p>
          </div>
          {listings.map((listing) => (
            <article className="card listing" key={listing.marketplaceId}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2>{listing.marketplaceName}</h2>
                <span className="muted">
                  {listing.title.length}/{listing.titleMax} title
                </span>
              </div>
              <p className="muted">{listing.titleLimitNote}</p>
              {listing.usedEstimatedFields.length > 0 && (
                <p className="banner">
                  Uses estimates: {listing.usedEstimatedFields.join(", ")}. Review before posting.
                </p>
              )}
              {listing.omittedUnverifiedFields.length > 0 && (
                <p className="muted">Left out unverified: {listing.omittedUnverifiedFields.join(", ")}.</p>
              )}
              <strong>Title</strong>
              <pre className="copy-block">{listing.title}</pre>
              <strong>Description</strong>
              <pre className="copy-block">{listing.description}</pre>
              {listing.tags.length > 0 && (
                <>
                  <strong>Tags</strong>
                  <pre className="copy-block">{listing.tags.join(" ")}</pre>
                </>
              )}
              <div className="row">
                <button className="ghost" onClick={() => copyText(listing.title)}>
                  Copy title
                </button>
                <button className="ghost" onClick={() => copyText(listing.description)}>
                  Copy description
                </button>
                {listing.tags.length > 0 && (
                  <button className="ghost" onClick={() => copyText(listing.tags.join(" "))}>
                    Copy tags
                  </button>
                )}
                <button
                  className="primary"
                  onClick={() =>
                    copyText(
                      [listing.title, "", listing.description, listing.tags.length ? listing.tags.join(" ") : ""]
                        .filter(Boolean)
                        .join("\n"),
                    )
                  }
                >
                  Copy all
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "pricing" && (
        <PricingPanel
          garment={garment}
          pricing={pricing}
          onChange={setGarment}
          onError={setError}
        />
      )}
    </div>
  );
}

function PricingPanel({
  garment,
  pricing,
  onChange,
  onError,
}: {
  garment: GarmentRecord;
  pricing: {
    suggestion: PriceSuggestion;
    nets: MarketplaceNet[];
    feeDisclaimer: string;
  } | null;
  onChange: (garment: GarmentRecord) => void;
  onError: (message: string) => void;
}) {
  async function addComp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    try {
      const data = await api<{ garment: GarmentRecord }>(`/api/garments/${garment.id}/comps`, {
        method: "POST",
        body: JSON.stringify({
          platform: form.get("platform"),
          price: Number(form.get("price")),
          condition: form.get("condition"),
          link: form.get("link"),
          notes: form.get("notes"),
        }),
      });
      onChange(data.garment);
      formEl.reset();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not save comp.");
    }
  }

  return (
    <section className="stack">
      <div className="panel stack">
        <h2>Sold comps</h2>
        <p className="muted">Enter sold listings by hand. This studio does not scrape marketplaces.</p>
        <form className="grid two" onSubmit={addComp}>
          <label>
            Platform
            <input name="platform" placeholder="eBay, Depop…" required />
          </label>
          <label>
            Sold price
            <input name="price" type="number" min="0" step="0.01" required />
          </label>
          <label>
            Condition
            <input name="condition" placeholder="EUC, GUC…" />
          </label>
          <label>
            Link
            <input name="link" type="url" placeholder="https://" />
          </label>
          <label>
            Notes
            <input name="notes" />
          </label>
          <button className="primary">Add comp</button>
        </form>
        {garment.comps.map((comp: CompRecord) => (
          <div className="comp" key={comp.id}>
            <strong>
              {comp.platform} · ${comp.price.toFixed(2)}
            </strong>
            <span className="muted">
              {comp.condition || "Condition not noted"} {comp.link ? `· ${comp.link}` : ""}
            </span>
            {comp.notes && <span>{comp.notes}</span>}
            <button
              className="danger"
              onClick={async () => {
                await api(`/api/comps/${comp.id}`, { method: "DELETE" });
                const data = await api<{ garment: GarmentRecord }>(`/api/garments/${garment.id}`);
                onChange(data.garment);
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {pricing && (
        <div className="panel stack">
          <h2>Suggested prices</h2>
          <p className="muted">{pricing.suggestion.methodNote}</p>
          <div className="price-grid">
            <div className="stat">
              Median
              <strong>{money(pricing.suggestion.median)}</strong>
            </div>
            <div className="stat">
              25th percentile
              <strong>{money(pricing.suggestion.p25)}</strong>
            </div>
            <div className="stat">
              Quick-sale
              <strong>{money(pricing.suggestion.quickSale)}</strong>
            </div>
            <div className="stat">
              Max-profit
              <strong>{money(pricing.suggestion.maxProfit)}</strong>
            </div>
          </div>
          <p className="banner">{pricing.feeDisclaimer}</p>
          {pricing.nets.map((net) => (
            <div className="stat" key={net.marketplaceId}>
              <strong>{net.marketplaceName}</strong>
              <p className="muted">{net.feeNote}</p>
              <p>
                Quick-sale net {money(net.quickSaleNet)} after {money(net.quickSaleFee)} fee. Max-profit net{" "}
                {money(net.maxProfitNet)} after {money(net.maxProfitFee)} fee.
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function money(value: number | null): string {
  return value == null ? "—" : `$${value.toFixed(2)}`;
}
