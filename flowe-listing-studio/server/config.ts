import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getSetting, setSetting } from "./db.ts";
import type { MarketplacesFile } from "../shared/types.ts";

const CONFIG_PATH = resolve(process.cwd(), "config/marketplaces.json");

export function readDefaultMarketplaces(): MarketplacesFile {
  return JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as MarketplacesFile;
}

export function readMarketplaces(): MarketplacesFile {
  const override = getSetting("marketplaces");
  if (override) {
    try {
      return JSON.parse(override) as MarketplacesFile;
    } catch {
      return readDefaultMarketplaces();
    }
  }
  return readDefaultMarketplaces();
}

export function writeMarketplaces(next: MarketplacesFile): MarketplacesFile {
  setSetting("marketplaces", JSON.stringify(next));
  return readMarketplaces();
}

export function resetMarketplaces(): MarketplacesFile {
  setSetting("marketplaces", JSON.stringify(readDefaultMarketplaces()));
  return readMarketplaces();
}
