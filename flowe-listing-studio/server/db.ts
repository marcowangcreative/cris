import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dataDir } from "./env.ts";
import {
  emptyFields,
  type CompRecord,
  type GarmentFields,
  type GarmentRecord,
  type GarmentStatus,
  type PhotoRecord,
} from "../shared/types.ts";
import { sanitizeFields } from "../shared/provenance.ts";

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (db) return db;
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(dir, "uploads"), { recursive: true });
  db = new DatabaseSync(join(dir, "studio.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS garments (
      id TEXT PRIMARY KEY,
      title_hint TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      is_example INTEGER NOT NULL DEFAULT 0,
      fields_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      garment_id TEXT NOT NULL,
      slot TEXT NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (garment_id) REFERENCES garments(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS comps (
      id TEXT PRIMARY KEY,
      garment_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      price REAL NOT NULL,
      condition TEXT NOT NULL DEFAULT '',
      link TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (garment_id) REFERENCES garments(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  return db;
}

function nowIso(): string {
  return new Date().toISOString();
}

function parseFields(json: string): GarmentFields {
  try {
    return sanitizeFields({ ...emptyFields(), ...JSON.parse(json) });
  } catch {
    return emptyFields();
  }
}

function photosFor(garmentId: string): PhotoRecord[] {
  const rows = getDb()
    .prepare(
      `SELECT id, slot, filename, original_name, mime_type, created_at
       FROM photos WHERE garment_id = ? ORDER BY created_at ASC`,
    )
    .all(garmentId) as Array<{
    id: string;
    slot: PhotoRecord["slot"];
    filename: string;
    original_name: string;
    mime_type: string;
    created_at: string;
  }>;
  return rows.map((row) => ({
    id: row.id,
    slot: row.slot,
    filename: row.filename,
    originalName: row.original_name,
    mimeType: row.mime_type,
    createdAt: row.created_at,
  }));
}

function compsFor(garmentId: string): CompRecord[] {
  const rows = getDb()
    .prepare(
      `SELECT id, platform, price, condition, link, notes, created_at
       FROM comps WHERE garment_id = ? ORDER BY created_at ASC`,
    )
    .all(garmentId) as Array<{
    id: string;
    platform: string;
    price: number;
    condition: string;
    link: string;
    notes: string;
    created_at: string;
  }>;
  return rows.map((row) => ({
    id: row.id,
    platform: row.platform,
    price: row.price,
    condition: row.condition,
    link: row.link,
    notes: row.notes,
    createdAt: row.created_at,
  }));
}

function hydrate(row: {
  id: string;
  title_hint: string;
  status: GarmentStatus;
  is_example: number;
  fields_json: string;
  created_at: string;
  updated_at: string;
}): GarmentRecord {
  return {
    id: row.id,
    titleHint: row.title_hint,
    status: row.status,
    isExample: Boolean(row.is_example),
    fields: parseFields(row.fields_json),
    photos: photosFor(row.id),
    comps: compsFor(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listGarments(): GarmentRecord[] {
  const rows = getDb()
    .prepare(
      `SELECT id, title_hint, status, is_example, fields_json, created_at, updated_at
       FROM garments ORDER BY updated_at DESC`,
    )
    .all() as Array<{
    id: string;
    title_hint: string;
    status: GarmentStatus;
    is_example: number;
    fields_json: string;
    created_at: string;
    updated_at: string;
  }>;
  return rows.map(hydrate);
}

export function getGarment(id: string): GarmentRecord | null {
  const row = getDb()
    .prepare(
      `SELECT id, title_hint, status, is_example, fields_json, created_at, updated_at
       FROM garments WHERE id = ?`,
    )
    .get(id) as
    | {
        id: string;
        title_hint: string;
        status: GarmentStatus;
        is_example: number;
        fields_json: string;
        created_at: string;
        updated_at: string;
      }
    | undefined;
  return row ? hydrate(row) : null;
}

export function createGarment(partial?: {
  id?: string;
  titleHint?: string;
  status?: GarmentStatus;
  isExample?: boolean;
  fields?: GarmentFields;
}): GarmentRecord {
  const id = partial?.id || crypto.randomUUID();
  const created = nowIso();
  const fields = sanitizeFields(partial?.fields || emptyFields());
  getDb()
    .prepare(
      `INSERT INTO garments (id, title_hint, status, is_example, fields_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      partial?.titleHint || "",
      partial?.status || "draft",
      partial?.isExample ? 1 : 0,
      JSON.stringify(fields),
      created,
      created,
    );
  return getGarment(id)!;
}

export function updateGarment(
  id: string,
  patch: {
    titleHint?: string;
    status?: GarmentStatus;
    fields?: GarmentFields;
  },
): GarmentRecord | null {
  const current = getGarment(id);
  if (!current) return null;
  const fields = patch.fields ? sanitizeFields(patch.fields) : current.fields;
  const status = patch.status || current.status;
  const titleHint = patch.titleHint ?? current.titleHint;
  getDb()
    .prepare(
      `UPDATE garments SET title_hint = ?, status = ?, fields_json = ?, updated_at = ? WHERE id = ?`,
    )
    .run(titleHint, status, JSON.stringify(fields), nowIso(), id);
  return getGarment(id);
}

export function deleteGarment(id: string): boolean {
  const result = getDb().prepare(`DELETE FROM garments WHERE id = ?`).run(id);
  return Number(result.changes) > 0;
}

export function addPhoto(garmentId: string, photo: Omit<PhotoRecord, "createdAt">): PhotoRecord {
  const createdAt = nowIso();
  getDb()
    .prepare(
      `INSERT INTO photos (id, garment_id, slot, filename, original_name, mime_type, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      photo.id,
      garmentId,
      photo.slot,
      photo.filename,
      photo.originalName,
      photo.mimeType,
      createdAt,
    );
  getDb().prepare(`UPDATE garments SET updated_at = ? WHERE id = ?`).run(createdAt, garmentId);
  return { ...photo, createdAt };
}

export function getPhoto(photoId: string): (PhotoRecord & { garmentId: string }) | null {
  const row = getDb()
    .prepare(
      `SELECT id, garment_id, slot, filename, original_name, mime_type, created_at
       FROM photos WHERE id = ?`,
    )
    .get(photoId) as
    | {
        id: string;
        garment_id: string;
        slot: PhotoRecord["slot"];
        filename: string;
        original_name: string;
        mime_type: string;
        created_at: string;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    garmentId: row.garment_id,
    slot: row.slot,
    filename: row.filename,
    originalName: row.original_name,
    mimeType: row.mime_type,
    createdAt: row.created_at,
  };
}

export function deletePhoto(photoId: string): PhotoRecord | null {
  const photo = getPhoto(photoId);
  if (!photo) return null;
  getDb().prepare(`DELETE FROM photos WHERE id = ?`).run(photoId);
  return photo;
}

export function addComp(
  garmentId: string,
  comp: Omit<CompRecord, "id" | "createdAt">,
): CompRecord {
  const id = crypto.randomUUID();
  const createdAt = nowIso();
  getDb()
    .prepare(
      `INSERT INTO comps (id, garment_id, platform, price, condition, link, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, garmentId, comp.platform, comp.price, comp.condition, comp.link, comp.notes, createdAt);
  getDb().prepare(`UPDATE garments SET updated_at = ? WHERE id = ?`).run(createdAt, garmentId);
  return { id, createdAt, ...comp };
}

export function deleteComp(compId: string): boolean {
  const result = getDb().prepare(`DELETE FROM comps WHERE id = ?`).run(compId);
  return Number(result.changes) > 0;
}

export function getSetting(key: string): string | null {
  const row = getDb().prepare(`SELECT value FROM settings WHERE key = ?`).get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  getDb()
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(key, value);
}

export function uploadsDir(): string {
  return join(dataDir(), "uploads");
}
