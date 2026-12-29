import { readFileSync } from "node:fs";
import { join } from "node:path";
import { visionStatus } from "./env.ts";
import { uploadsDir } from "./db.ts";
import { terminologyPromptList } from "./terminology.ts";
import { sanitizeFields } from "../shared/provenance.ts";
import {
  emptyFields,
  type GarmentFields,
  type PhotoRecord,
  type ProvenancedField,
} from "../shared/types.ts";

interface VisionDraft {
  fields: GarmentFields;
  rawNotes: string;
  provider: string;
  model: string;
}

function field(value: unknown, provenance: ProvenancedField["provenance"], source: ProvenancedField["source"]): ProvenancedField {
  return {
    value: typeof value === "string" ? value : "",
    provenance,
    source,
  };
}

function buildPrompt(hasLabel: boolean): string {
  return `You are helping a secondhand clothing reseller draft garment facts from photos.

Return ONLY a JSON object with these keys:
category, brand, size, fabricComposition, colors, pattern, silhouette, neckline, sleeve, fit, conditionNotes, aestheticKeywords, originalProductName, msrp, department, measurements,
and for each key a sibling key ending in Provenance whose value is VERIFIED, ESTIMATE, or UNKNOWN.

Rules you must follow:
- VERIFIED means you can read it directly on a label or tag photo.
- ESTIMATE means you inferred it from the garment photos.
- UNKNOWN means you cannot tell.
- brand, fabricComposition, originalProductName, and msrp MUST be UNKNOWN unless they are readable on a label/tag photo. Never guess a brand from a lookalike. Never invent fiber percentages, MSRP, or a product name.
- If there is no label photo, or the label is unreadable, brand/fabric/size from the label must be UNKNOWN.
- Size may be VERIFIED only if readable on a tag. Do not estimate a size from the photo.
- Use fashion terms from this library when they fit:
${terminologyPromptList()}
- colors, pattern, silhouette, neckline, sleeve, fit, category, conditionNotes, aestheticKeywords, and department may be ESTIMATE from the garment photos.
- measurements should be UNKNOWN unless a tape is visible with readable numbers.
- conditionNotes should mention visible wear, stains, pilling, or missing parts. If photos are too unclear, use UNKNOWN.
- aestheticKeywords should be a short comma-separated list.
- Label photo present: ${hasLabel ? "yes" : "no"}.
- Keep values short and factual. Do not write listing copy.`;
}

function applyModelJson(parsed: Record<string, unknown>, hasLabel: boolean): GarmentFields {
  const fields = emptyFields();
  const keys = Object.keys(fields) as Array<keyof GarmentFields>;
  for (const key of keys) {
    const provenanceKey = `${key}Provenance`;
    const rawProv = parsed[provenanceKey];
    const provenance =
      rawProv === "VERIFIED" || rawProv === "ESTIMATE" || rawProv === "UNKNOWN"
        ? rawProv
        : "UNKNOWN";
    fields[key] = field(parsed[key], provenance, provenance === "VERIFIED" ? "label" : "vision");
  }

  if (!hasLabel) {
    fields.brand = field("", "UNKNOWN", "vision");
    fields.fabricComposition = field("", "UNKNOWN", "vision");
    fields.originalProductName = field("", "UNKNOWN", "vision");
    fields.msrp = field("", "UNKNOWN", "vision");
    if (fields.size.provenance !== "UNKNOWN") {
      fields.size = field("", "UNKNOWN", "vision");
    }
  }

  // Hard stops even if the model disobeys.
  if (fields.brand.provenance !== "VERIFIED") fields.brand = field("", "UNKNOWN", "vision");
  if (fields.fabricComposition.provenance !== "VERIFIED") {
    fields.fabricComposition = field("", "UNKNOWN", "vision");
  }
  if (fields.originalProductName.provenance !== "VERIFIED") {
    fields.originalProductName = field("", "UNKNOWN", "vision");
  }
  if (fields.msrp.provenance !== "VERIFIED") fields.msrp = field("", "UNKNOWN", "vision");
  if (fields.size.provenance === "ESTIMATE") fields.size = field("", "UNKNOWN", "vision");

  return sanitizeFields(fields);
}

function extractJson(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("Vision model did not return JSON.");
  }
  return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
}

function photoPayload(photo: PhotoRecord): { mimeType: string; base64: string } {
  const buf = readFileSync(join(uploadsDir(), photo.filename));
  return { mimeType: photo.mimeType || "image/jpeg", base64: buf.toString("base64") };
}

async function runOpenAI(photos: PhotoRecord[], hasLabel: boolean, model: string): Promise<string> {
  const content: Array<Record<string, unknown>> = [{ type: "text", text: buildPrompt(hasLabel) }];
  for (const photo of photos) {
    const payload = photoPayload(photo);
    content.push({
      type: "text",
      text: `Photo slot: ${photo.slot}`,
    });
    content.push({
      type: "image_url",
      image_url: { url: `data:${payload.mimeType};base64,${payload.base64}` },
    });
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content }],
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI vision failed (${response.status}): ${err.slice(0, 400)}`);
  }
  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content || "";
}

async function runAnthropic(photos: PhotoRecord[], hasLabel: boolean, model: string): Promise<string> {
  const content: Array<Record<string, unknown>> = [{ type: "text", text: buildPrompt(hasLabel) }];
  for (const photo of photos) {
    const payload = photoPayload(photo);
    const mediaType = payload.mimeType === "image/jpg" ? "image/jpeg" : payload.mimeType;
    content.push({ type: "text", text: `Photo slot: ${photo.slot}` });
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: mediaType,
        data: payload.base64,
      },
    });
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY || "",
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      temperature: 0.1,
      messages: [{ role: "user", content }],
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Anthropic vision failed (${response.status}): ${err.slice(0, 400)}`);
  }
  const json = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  return json.content?.find((block) => block.type === "text")?.text || "";
}

export async function draftFromPhotos(photos: PhotoRecord[]): Promise<VisionDraft> {
  const status = visionStatus();
  if (!status.available || !status.provider || !status.model) {
    throw new Error(status.reason);
  }
  if (!photos.length) {
    throw new Error("Upload at least a front photo before running vision.");
  }

  const usable = photos.filter((photo) =>
    ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"].includes(photo.mimeType),
  );
  if (!usable.length) {
    throw new Error(
      "Vision needs JPEG, PNG, WEBP, or GIF photos. SVG placeholders and other files can stay on the garment, but fields must be entered by hand.",
    );
  }

  const hasLabel = usable.some((photo) => photo.slot === "label");
  const text =
    status.provider === "anthropic"
      ? await runAnthropic(usable, hasLabel, status.model)
      : await runOpenAI(usable, hasLabel, status.model);

  return {
    fields: applyModelJson(extractJson(text), hasLabel),
    rawNotes: text,
    provider: status.provider,
    model: status.model,
  };
}

export function mergeVisionDraft(current: GarmentFields, draft: GarmentFields): GarmentFields {
  const next = { ...current };
  (Object.keys(next) as Array<keyof GarmentFields>).forEach((key) => {
    if (current[key].provenance === "VERIFIED" && current[key].value) {
      return;
    }
    if (draft[key].value) {
      next[key] = draft[key];
    }
  });
  return sanitizeFields(next);
}
