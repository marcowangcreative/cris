import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateAllListings, generateMarketplaceListing } from "../shared/listings.ts";
import { emptyFields, type GarmentFields, type MarketplacesFile } from "../shared/types.ts";

const config = JSON.parse(
  readFileSync(resolve(process.cwd(), "config/marketplaces.json"), "utf8"),
) as MarketplacesFile;

function sampleFields(): GarmentFields {
  return {
    ...emptyFields(),
    category: { value: "shirt", provenance: "ESTIMATE" },
    brand: { value: "Flowe Sample", provenance: "VERIFIED" },
    size: { value: "M", provenance: "VERIFIED" },
    fabricComposition: { value: "100% cotton", provenance: "VERIFIED" },
    colors: { value: "olive green", provenance: "ESTIMATE" },
    pattern: { value: "solid", provenance: "ESTIMATE" },
    silhouette: { value: "relaxed", provenance: "ESTIMATE" },
    neckline: { value: "collar", provenance: "ESTIMATE" },
    sleeve: { value: "long sleeve", provenance: "ESTIMATE" },
    fit: { value: "relaxed", provenance: "ESTIMATE" },
    conditionNotes: { value: "Light cuff wear.", provenance: "ESTIMATE" },
    aestheticKeywords: { value: "workwear, utility", provenance: "ESTIMATE" },
    originalProductName: { value: "", provenance: "UNKNOWN" },
    msrp: { value: "", provenance: "UNKNOWN" },
    department: { value: "women", provenance: "ESTIMATE" },
    measurements: { value: "", provenance: "UNKNOWN" },
  };
}

describe("listing generator", () => {
  it("keeps every marketplace title and description inside configured limits", () => {
    const listings = generateAllListings(sampleFields(), config);
    expect(listings).toHaveLength(4);
    for (const listing of listings) {
      expect(listing.title.length).toBeLessThanOrEqual(listing.titleMax);
      expect(listing.description.length).toBeLessThanOrEqual(listing.descriptionMax);
      expect(listing.tags.length).toBeLessThanOrEqual(listing.tagsMax);
    }
  });

  it("clips an oversized title to the marketplace max", () => {
    const fields = sampleFields();
    fields.category = {
      value: "super long category name that would overflow every marketplace title field if left unchecked",
      provenance: "ESTIMATE",
    };
    fields.colors = {
      value: "washed olive green with contrast stitching and extra adjectives",
      provenance: "ESTIMATE",
    };
    const ebay = generateMarketplaceListing(fields, config.marketplaces.ebay);
    expect(ebay.title.length).toBeLessThanOrEqual(80);
    const vinted = generateMarketplaceListing(fields, config.marketplaces.vinted_us);
    expect(vinted.title.length).toBeLessThanOrEqual(100);
  });

  it("carries provenance by omitting unverified brand, fabric, MSRP, and product name", () => {
    const fields = sampleFields();
    fields.brand = { value: "Guessed Label", provenance: "ESTIMATE" };
    fields.fabricComposition = { value: "maybe silk", provenance: "ESTIMATE" };
    fields.originalProductName = { value: "Invented Style Name", provenance: "ESTIMATE" };
    fields.msrp = { value: "$128", provenance: "ESTIMATE" };

    const listings = generateAllListings(fields, config);
    for (const listing of listings) {
      const blob = `${listing.title}\n${listing.description}\n${listing.tags.join(" ")}`.toLowerCase();
      expect(blob).not.toContain("guessed label");
      expect(blob).not.toContain("maybe silk");
      expect(blob).not.toContain("invented style name");
      expect(blob).not.toContain("$128");
      expect(listing.omittedUnverifiedFields).toEqual(
        expect.arrayContaining(["brand", "fabric composition", "original product name", "MSRP"]),
      );
    }
  });

  it("includes verified brand and fabric, and flags estimated color", () => {
    const listing = generateMarketplaceListing(sampleFields(), config.marketplaces.poshmark);
    expect(listing.title).toContain("Flowe Sample");
    expect(listing.description).toContain("100% cotton");
    expect(listing.usedEstimatedFields).toEqual(expect.arrayContaining(["colors"]));
  });

  it("gives Depop five or fewer hashtags and uses the first line as the title", () => {
    const listing = generateMarketplaceListing(sampleFields(), config.marketplaces.depop);
    expect(listing.tags.length).toBeLessThanOrEqual(5);
    expect(listing.description.startsWith(listing.title)).toBe(true);
    expect(listing.tags.every((tag) => tag.startsWith("#"))).toBe(true);
  });
});
