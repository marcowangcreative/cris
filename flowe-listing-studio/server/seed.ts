import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { addComp, addPhoto, createGarment, getGarment, uploadsDir } from "./db.ts";
import { emptyFields, type GarmentFields } from "../shared/types.ts";

export const EXAMPLE_ID = "example-olive-shirt";

function verified(value: string): GarmentFields[keyof GarmentFields] {
  return { value, provenance: "VERIFIED", source: "seed" };
}

function estimate(value: string): GarmentFields[keyof GarmentFields] {
  return { value, provenance: "ESTIMATE", source: "seed" };
}

function unknown(): GarmentFields[keyof GarmentFields] {
  return { value: "", provenance: "UNKNOWN", source: "seed" };
}

export function exampleFields(): GarmentFields {
  return {
    ...emptyFields(),
    category: estimate("shirt"),
    brand: verified("Flowe Sample"),
    size: verified("M"),
    fabricComposition: verified("100% cotton"),
    colors: estimate("olive green"),
    pattern: estimate("solid"),
    silhouette: estimate("relaxed"),
    neckline: estimate("collar"),
    sleeve: estimate("long sleeve"),
    fit: estimate("relaxed"),
    conditionNotes: estimate("Light wear at the cuffs. No stains visible on the placeholder photos."),
    aestheticKeywords: estimate("workwear, utility, olive"),
    originalProductName: unknown(),
    msrp: unknown(),
    department: estimate("women"),
    measurements: unknown(),
  };
}

function copyExamplePhoto(slot: string, sourceName: string, filename: string): void {
  mkdirSync(uploadsDir(), { recursive: true });
  const from = resolve(process.cwd(), "public/example", sourceName);
  const to = join(uploadsDir(), filename);
  if (!existsSync(to) && existsSync(from)) {
    copyFileSync(from, to);
  }
}

export function ensureExampleGarment(): string {
  const existing = getGarment(EXAMPLE_ID);
  if (existing) return existing.id;

  createGarment({
    id: EXAMPLE_ID,
    titleHint: "Example olive work shirt",
    status: "draft",
    isExample: true,
    fields: exampleFields(),
  });

  const photos = [
    { slot: "front" as const, source: "front.svg", filename: "example-front.svg" },
    { slot: "back" as const, source: "back.svg", filename: "example-back.svg" },
    { slot: "label" as const, source: "label.svg", filename: "example-label.svg" },
    { slot: "detail" as const, source: "detail.svg", filename: "example-detail.svg" },
  ];

  for (const photo of photos) {
    copyExamplePhoto(photo.slot, photo.source, photo.filename);
    addPhoto(EXAMPLE_ID, {
      id: `example-${photo.slot}`,
      slot: photo.slot,
      filename: photo.filename,
      originalName: photo.source,
      mimeType: "image/svg+xml",
    });
  }

  addComp(EXAMPLE_ID, {
    platform: "eBay",
    price: 28,
    condition: "Excellent used",
    link: "https://www.ebay.com/",
    notes: "Sample comp for the demo garment. Replace with a real sold listing.",
  });
  addComp(EXAMPLE_ID, {
    platform: "Poshmark",
    price: 32,
    condition: "Good used",
    link: "https://poshmark.com/",
    notes: "Sample comp. Not a live market scrape.",
  });
  addComp(EXAMPLE_ID, {
    platform: "Depop",
    price: 24,
    condition: "Excellent used",
    link: "https://www.depop.com/",
    notes: "Sample comp entered by hand.",
  });
  addComp(EXAMPLE_ID, {
    platform: "Vinted US",
    price: 22,
    condition: "Good used",
    link: "https://www.vinted.com/",
    notes: "Sample comp entered by hand.",
  });

  return EXAMPLE_ID;
}
