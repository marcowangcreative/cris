import { createReadStream, existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import multer from "multer";
import { loadEnvFile, visionStatus } from "./env.ts";
import {
  checkPassword,
  clearSession,
  isAuthenticated,
  issueSession,
  passwordConfigured,
  requireAuth,
} from "./auth.ts";
import {
  addComp,
  addPhoto,
  createGarment,
  deleteComp,
  deleteGarment,
  deletePhoto,
  getDb,
  getGarment,
  getPhoto,
  listGarments,
  updateGarment,
  uploadsDir,
} from "./db.ts";
import { readMarketplaces, resetMarketplaces, writeMarketplaces } from "./config.ts";
import { searchTerminology, readTerminology } from "./terminology.ts";
import { draftFromPhotos, mergeVisionDraft } from "./vision.ts";
import { ensureExampleGarment, EXAMPLE_ID } from "./seed.ts";
import { generateAllListings } from "../shared/listings.ts";
import { netsForSuggestions, suggestPrices } from "../shared/pricing.ts";
import type { GarmentFields, GarmentStatus, MarketplacesFile, PhotoSlot } from "../shared/types.ts";

loadEnvFile();
getDb();
ensureExampleGarment();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 8 },
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    passwordConfigured: passwordConfigured(),
    vision: visionStatus(),
  });
});

app.get("/api/session", (req, res) => {
  res.json({
    authenticated: isAuthenticated(req),
    passwordConfigured: passwordConfigured(),
    vision: visionStatus(),
  });
});

app.post("/api/login", (req, res) => {
  if (!passwordConfigured()) {
    res.status(503).json({
      error: "STUDIO_PASSWORD is not set. Copy .env.example to .env and restart.",
    });
    return;
  }
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!checkPassword(password)) {
    res.status(401).json({ error: "That password did not match." });
    return;
  }
  issueSession(res);
  res.json({ ok: true });
});

app.post("/api/logout", (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

app.get("/api/terminology", requireAuth, (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const category = typeof req.query.category === "string" ? req.query.category : "all";
  const file = readTerminology();
  res.json({
    note: file.note,
    categories: [...new Set(file.terms.map((term) => term.category))].sort(),
    terms: searchTerminology(q, category),
  });
});

app.get("/api/marketplaces", requireAuth, (_req, res) => {
  res.json(readMarketplaces());
});

app.put("/api/marketplaces", requireAuth, (req, res) => {
  const body = req.body as MarketplacesFile;
  if (!body?.marketplaces) {
    res.status(400).json({ error: "Marketplace config is required." });
    return;
  }
  res.json(writeMarketplaces(body));
});

app.post("/api/marketplaces/reset", requireAuth, (_req, res) => {
  res.json(resetMarketplaces());
});

app.get("/api/garments", requireAuth, (_req, res) => {
  res.json({ garments: listGarments() });
});

app.post("/api/garments", requireAuth, (req, res) => {
  const garment = createGarment({
    titleHint: typeof req.body?.titleHint === "string" ? req.body.titleHint : "",
  });
  res.status(201).json({ garment });
});

app.post("/api/example", requireAuth, (_req, res) => {
  const id = ensureExampleGarment();
  res.json({ garment: getGarment(id) });
});

app.get("/api/garments/:id", requireAuth, (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  res.json({ garment });
});

app.patch("/api/garments/:id", requireAuth, (req, res) => {
  const status = req.body?.status as GarmentStatus | undefined;
  if (status && !["draft", "ready", "listed"].includes(status)) {
    res.status(400).json({ error: "Status must be draft, ready, or listed." });
    return;
  }
  const garment = updateGarment(paramId(req.params.id), {
    titleHint: typeof req.body?.titleHint === "string" ? req.body.titleHint : undefined,
    status,
    fields: req.body?.fields as GarmentFields | undefined,
  });
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  res.json({ garment });
});

app.delete("/api/garments/:id", requireAuth, (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  if (garment.isExample) {
    res.status(400).json({ error: "The example garment stays in the studio. Edit it or create a new one." });
    return;
  }
  for (const photo of garment.photos) {
    const path = join(uploadsDir(), photo.filename);
    if (existsSync(path)) unlinkSync(path);
  }
  deleteGarment(paramId(req.params.id));
  res.json({ ok: true });
});

app.post("/api/garments/:id/photos", requireAuth, upload.array("photos", 8), (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  const slot = (typeof req.body?.slot === "string" ? req.body.slot : "detail") as PhotoSlot;
  if (!["front", "back", "label", "detail"].includes(slot)) {
    res.status(400).json({ error: "Slot must be front, back, label, or detail." });
    return;
  }
  const files = (req.files as Express.Multer.File[] | undefined) || [];
  if (!files.length) {
    res.status(400).json({ error: "Choose at least one photo." });
    return;
  }

  mkdirSync(uploadsDir(), { recursive: true });
  const saved = [];
  for (const file of files) {
    if (!file.mimetype.startsWith("image/")) {
      res.status(400).json({ error: "Only image uploads are accepted." });
      return;
    }
    if (slot !== "detail") {
      for (const existing of garment.photos.filter((photo) => photo.slot === slot)) {
        const path = join(uploadsDir(), existing.filename);
        if (existsSync(path) && !existing.filename.startsWith("example-")) unlinkSync(path);
        deletePhoto(existing.id);
      }
    }
    const id = crypto.randomUUID();
    const ext = extname(file.originalname || "").toLowerCase() || mimeExt(file.mimetype);
    const filename = `${garment.id}-${slot}-${id}${ext}`;
    writeFileSync(join(uploadsDir(), filename), file.buffer);
    saved.push(
      addPhoto(garment.id, {
        id,
        slot,
        filename,
        originalName: file.originalname || filename,
        mimeType: file.mimetype,
      }),
    );
  }
  res.status(201).json({ garment: getGarment(garment.id), photos: saved });
});

app.delete("/api/photos/:id", requireAuth, (req, res) => {
  const photo = getPhoto(paramId(req.params.id));
  if (!photo) {
    res.status(404).json({ error: "Photo not found." });
    return;
  }
  const path = join(uploadsDir(), photo.filename);
  if (existsSync(path) && !photo.filename.startsWith("example-")) unlinkSync(path);
  deletePhoto(photo.id);
  res.json({ garment: getGarment(photo.garmentId) });
});

app.get("/api/photos/:id/file", requireAuth, (req, res) => {
  const photo = getPhoto(paramId(req.params.id));
  if (!photo) {
    res.status(404).json({ error: "Photo not found." });
    return;
  }
  const path = join(uploadsDir(), photo.filename);
  if (!existsSync(path)) {
    res.status(404).json({ error: "Photo file missing." });
    return;
  }
  res.setHeader("Content-Type", photo.mimeType);
  createReadStream(path).pipe(res);
});

app.post("/api/garments/:id/vision", requireAuth, async (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  const status = visionStatus();
  if (!status.available) {
    res.status(409).json({
      error: status.reason,
      fallback: "manual",
      vision: status,
    });
    return;
  }
  try {
    const draft = await draftFromPhotos(garment.photos);
    const fields = mergeVisionDraft(garment.fields, draft.fields);
    const updated = updateGarment(garment.id, { fields });
    res.json({ garment: updated, vision: status, provider: draft.provider, model: draft.model });
  } catch (error) {
    res.status(502).json({
      error: error instanceof Error ? error.message : "Vision step failed.",
      fallback: "manual",
    });
  }
});

app.get("/api/garments/:id/listings", requireAuth, (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  const config = readMarketplaces();
  res.json({
    listings: generateAllListings(garment.fields, config),
    configNote: config.note,
  });
});

app.post("/api/garments/:id/comps", requireAuth, (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  const price = Number(req.body?.price);
  if (!Number.isFinite(price) || price < 0) {
    res.status(400).json({ error: "Enter a sold price." });
    return;
  }
  addComp(garment.id, {
    platform: String(req.body?.platform || "").trim() || "Unknown",
    price,
    condition: String(req.body?.condition || "").trim(),
    link: String(req.body?.link || "").trim(),
    notes: String(req.body?.notes || "").trim(),
  });
  res.status(201).json({ garment: getGarment(garment.id) });
});

app.delete("/api/comps/:id", requireAuth, (req, res) => {
  deleteComp(paramId(req.params.id));
  res.json({ ok: true });
});

app.get("/api/garments/:id/pricing", requireAuth, (req, res) => {
  const garment = getGarment(paramId(req.params.id));
  if (!garment) {
    res.status(404).json({ error: "Garment not found." });
    return;
  }
  const suggestion = suggestPrices(garment.comps.map((comp) => comp.price));
  const config = readMarketplaces();
  res.json({
    suggestion,
    nets: netsForSuggestions(suggestion, Object.values(config.marketplaces)),
    feeDisclaimer:
      "Platform fees are editable defaults and need verification against current seller docs. Net figures use item price only and ignore shipping, tax, and optional ads.",
    comps: garment.comps,
  });
});

function paramId(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function mimeExt(mime: string): string {
  if (mime === "image/png") return ".png";
  if (mime === "image/webp") return ".webp";
  if (mime === "image/gif") return ".gif";
  if (mime === "image/svg+xml") return ".svg";
  return ".jpg";
}

async function attachFrontend(): Promise<void> {
  if (isProd) {
    const dist = resolve(process.cwd(), "dist");
    app.use(express.static(dist));
    app.get("*", (_req, res) => {
      res.sendFile(join(dist, "index.html"));
    });
    return;
  }
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
}

await attachFrontend();

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Flow.etc Listing Studio running at http://127.0.0.1:${PORT}`);
  if (!passwordConfigured()) {
    console.log("STUDIO_PASSWORD is not set. Copy .env.example to .env before signing in.");
  }
  const vision = visionStatus();
  console.log(vision.available ? `Vision: ${vision.provider} / ${vision.model}` : `Vision: manual fallback. ${vision.reason}`);
  console.log(`Example garment id: ${EXAMPLE_ID}`);
});
