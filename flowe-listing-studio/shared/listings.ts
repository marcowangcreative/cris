import { isEstimate, usableValue, verifiedValue } from "./provenance.ts";
import type {
  GarmentFields,
  MarketplaceConfig,
  MarketplaceListing,
  MarketplacesFile,
} from "./types.ts";

export function clipToLimit(text: string, max: number): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (max <= 0) return "";
  if (trimmed.length <= max) return trimmed;
  const sliced = trimmed.slice(0, max);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace >= Math.floor(max * 0.6)) {
    return sliced.slice(0, lastSpace).trim();
  }
  return sliced.trim();
}

export function clipMultiline(text: string, max: number): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (normalized.length <= max) return normalized;
  const sliced = normalized.slice(0, max);
  const lastBreak = Math.max(sliced.lastIndexOf("\n"), sliced.lastIndexOf(" "));
  if (lastBreak >= Math.floor(max * 0.7)) {
    return sliced.slice(0, lastBreak).trim();
  }
  return sliced.trim();
}

function joinParts(parts: Array<string | undefined | null>, sep = " "): string {
  return parts
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(sep);
}

function uniqueTags(tags: string[], maxCount: number, maxLen: number, hash: boolean): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const cleaned = raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, hash ? "" : " ")
      .trim();
    if (!cleaned) continue;
    const clipped = cleaned.slice(0, maxLen);
    const tag = hash ? `#${clipped}` : clipped;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= maxCount) break;
  }
  return out;
}

function splitKeywords(value: string): string[] {
  return value
    .split(/[,;/|]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

interface ListingFacts {
  brandVerified: string;
  category: string;
  size: string;
  sizeVerified: string;
  fabricVerified: string;
  colors: string;
  pattern: string;
  silhouette: string;
  neckline: string;
  sleeve: string;
  fit: string;
  condition: string;
  aesthetics: string[];
  department: string;
  measurements: string;
  originalNameVerified: string;
  estimatedUsed: string[];
  omitted: string[];
}

function collectFacts(fields: GarmentFields): ListingFacts {
  const estimatedUsed: string[] = [];
  const omitted: string[] = [];

  const track = (key: keyof GarmentFields, label: string) => {
    if (isEstimate(fields[key])) estimatedUsed.push(label);
  };

  track("category", "category");
  track("size", "size");
  track("colors", "colors");
  track("pattern", "pattern");
  track("silhouette", "silhouette");
  track("neckline", "neckline");
  track("sleeve", "sleeve");
  track("fit", "fit");
  track("conditionNotes", "condition");
  track("aestheticKeywords", "aesthetic keywords");
  track("department", "department");

  if (fields.brand.provenance !== "VERIFIED") omitted.push("brand");
  if (fields.fabricComposition.provenance !== "VERIFIED") omitted.push("fabric composition");
  if (fields.originalProductName.provenance !== "VERIFIED") omitted.push("original product name");
  if (fields.msrp.provenance !== "VERIFIED") omitted.push("MSRP");
  if (fields.size.provenance !== "VERIFIED" && usableValue(fields.size)) {
    estimatedUsed.push("size");
  }

  return {
    brandVerified: verifiedValue(fields.brand),
    category: usableValue(fields.category) || "garment",
    size: usableValue(fields.size),
    sizeVerified: verifiedValue(fields.size),
    fabricVerified: verifiedValue(fields.fabricComposition),
    colors: usableValue(fields.colors),
    pattern: usableValue(fields.pattern),
    silhouette: usableValue(fields.silhouette),
    neckline: usableValue(fields.neckline),
    sleeve: usableValue(fields.sleeve),
    fit: usableValue(fields.fit),
    condition: usableValue(fields.conditionNotes),
    aesthetics: splitKeywords(usableValue(fields.aestheticKeywords)),
    department: usableValue(fields.department),
    measurements: usableValue(fields.measurements),
    originalNameVerified: verifiedValue(fields.originalProductName),
    estimatedUsed: [...new Set(estimatedUsed)],
    omitted,
  };
}

function titleFor(marketplace: MarketplaceConfig, facts: ListingFacts): string {
  const sizeBit = facts.size ? `Size ${facts.size}` : "";
  let parts: string[];
  switch (marketplace.id) {
    case "ebay":
      parts = [
        facts.brandVerified,
        facts.department,
        facts.category,
        facts.sizeVerified || facts.size,
        facts.colors,
        facts.fabricVerified,
        facts.fit,
        facts.pattern,
      ];
      break;
    case "poshmark":
      parts = [
        facts.brandVerified,
        facts.originalNameVerified,
        facts.category,
        facts.colors,
        sizeBit,
      ];
      break;
    case "depop":
      parts = [
        facts.brandVerified,
        facts.category,
        facts.silhouette,
        facts.colors,
        facts.size,
      ];
      break;
    default:
      parts = [
        facts.brandVerified,
        facts.colors,
        facts.category,
        facts.pattern,
        sizeBit,
      ];
  }
  const title = clipToLimit(joinParts(parts), marketplace.titleMax);
  if (title.length >= marketplace.titleMin) return title;
  return clipToLimit(joinParts([facts.category, facts.colors, sizeBit, "pre-owned"]), marketplace.titleMax);
}

function descriptionBody(facts: ListingFacts, marketplace: MarketplaceConfig): string {
  const lines: string[] = [];
  const headline = joinParts([
    facts.brandVerified,
    facts.originalNameVerified,
    facts.colors,
    facts.category,
  ]);
  lines.push(headline || facts.category);

  const detailBits = [
    facts.silhouette && `Silhouette: ${facts.silhouette}`,
    facts.neckline && `Neckline: ${facts.neckline}`,
    facts.sleeve && `Sleeves: ${facts.sleeve}`,
    facts.fit && `Fit: ${facts.fit}`,
    facts.pattern && `Pattern: ${facts.pattern}`,
    facts.department && `Department: ${facts.department}`,
  ].filter(Boolean) as string[];
  if (detailBits.length) lines.push(detailBits.join(". ") + ".");

  if (facts.sizeVerified) {
    lines.push(`Size on tag: ${facts.sizeVerified}.`);
  } else if (facts.size) {
    lines.push(`Size: ${facts.size} (please confirm with measurements).`);
  } else {
    lines.push("Size: not confirmed from a tag photo. Please check measurements.");
  }

  if (facts.measurements) {
    lines.push(`Measurements: ${facts.measurements}.`);
  }

  if (facts.fabricVerified) {
    lines.push(`Fabric from label: ${facts.fabricVerified}.`);
  } else {
    lines.push("Fabric composition: not confirmed from a readable label.");
  }

  if (facts.brandVerified) {
    lines.push(`Brand from label: ${facts.brandVerified}.`);
  } else {
    lines.push("Brand: not confirmed from a readable label.");
  }

  if (facts.condition) {
    lines.push(`Condition: ${facts.condition}`);
  } else {
    lines.push("Condition: please review photos for wear.");
  }

  if (facts.aesthetics.length) {
    lines.push(`Style notes: ${facts.aesthetics.join(", ")}.`);
  }

  if (marketplace.id === "depop") {
    lines.push("Ships from the US. Bundle to save on postage.");
  } else if (marketplace.id === "vinted_us") {
    lines.push("Happy to answer questions about fit or condition.");
  } else if (marketplace.id === "poshmark") {
    lines.push("Open to offers. See photos for fabric, tags, and any wear.");
  } else {
    lines.push("Please review all photos. Ask if you need extra measurements.");
  }

  return lines.join("\n\n");
}

function tagsFor(marketplace: MarketplaceConfig, facts: ListingFacts): string[] {
  if (marketplace.tagsMax <= 0) return [];
  const pool = [
    facts.brandVerified,
    facts.category,
    facts.colors,
    facts.pattern,
    facts.silhouette,
    facts.fit,
    facts.department,
    ...facts.aesthetics,
    facts.fabricVerified,
  ];
  return uniqueTags(
    pool,
    marketplace.tagsMax,
    marketplace.tagMaxLength || 24,
    Boolean(marketplace.hashtagPrefix),
  );
}

export function generateMarketplaceListing(
  fields: GarmentFields,
  marketplace: MarketplaceConfig,
): MarketplaceListing {
  const facts = collectFacts(fields);
  const title = titleFor(marketplace, facts);
  let description = descriptionBody(facts, marketplace);
  const tags = tagsFor(marketplace, facts);

  if (marketplace.titleIsFirstLine) {
    const rest = description;
    description = `${title}\n\n${rest}`;
    if (tags.length) {
      description = `${description}\n\n${tags.join(" ")}`;
    }
  }

  description = clipMultiline(description, marketplace.descriptionMax);

  return {
    marketplaceId: marketplace.id,
    marketplaceName: marketplace.name,
    title,
    description,
    tags,
    titleMax: marketplace.titleMax,
    descriptionMax: marketplace.descriptionMax,
    tagsMax: marketplace.tagsMax,
    titleLimitNote: marketplace.titleLimitNote,
    usedEstimatedFields: facts.estimatedUsed,
    omittedUnverifiedFields: facts.omitted,
  };
}

export function generateAllListings(
  fields: GarmentFields,
  config: MarketplacesFile,
): MarketplaceListing[] {
  return Object.values(config.marketplaces).map((marketplace) =>
    generateMarketplaceListing(fields, marketplace),
  );
}

