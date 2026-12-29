import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export function loadEnvFile(cwd = process.cwd()): void {
  const path = resolve(cwd, ".env");
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null || process.env[key] === "") {
      process.env[key] = value;
    }
  }
}

export function dataDir(): string {
  return resolve(process.cwd(), process.env.DATA_DIR || "data");
}

export function studioPassword(): string {
  return process.env.STUDIO_PASSWORD || "";
}

export function sessionSecret(): string {
  return process.env.SESSION_SECRET || `flowe-listing-studio:${studioPassword()}`;
}

export function visionStatus(): {
  available: boolean;
  provider: "openai" | "anthropic" | null;
  model: string | null;
  reason: string;
} {
  const preferred = (process.env.VISION_PROVIDER || "").toLowerCase();
  const openai = Boolean(process.env.OPENAI_API_KEY);
  const anthropic = Boolean(process.env.ANTHROPIC_API_KEY);

  if (preferred === "anthropic" && anthropic) {
    return {
      available: true,
      provider: "anthropic",
      model: process.env.ANTHROPIC_VISION_MODEL || "claude-3-5-sonnet-latest",
      reason: "Anthropic vision is configured.",
    };
  }
  if (preferred === "openai" && openai) {
    return {
      available: true,
      provider: "openai",
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      reason: "OpenAI vision is configured.",
    };
  }
  if (openai) {
    return {
      available: true,
      provider: "openai",
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      reason: "OpenAI vision is configured.",
    };
  }
  if (anthropic) {
    return {
      available: true,
      provider: "anthropic",
      model: process.env.ANTHROPIC_VISION_MODEL || "claude-3-5-sonnet-latest",
      reason: "Anthropic vision is configured.",
    };
  }
  return {
    available: false,
    provider: null,
    model: null,
    reason:
      "No OPENAI_API_KEY or ANTHROPIC_API_KEY is set. Enter garment fields by hand. Brand, fabric, MSRP, and original product name stay UNKNOWN unless you verify them.",
  };
}
