import { describe, expect, it } from "vitest";
import { sanitizeField } from "../shared/provenance.ts";

describe("provenance rules", () => {
  it("never keeps an estimated brand, fabric, MSRP, or product name", () => {
    expect(sanitizeField("brand", { value: "Guessed", provenance: "ESTIMATE" })).toEqual({
      value: "",
      provenance: "UNKNOWN",
      source: undefined,
    });
    expect(sanitizeField("fabricComposition", { value: "maybe wool", provenance: "ESTIMATE" }).provenance).toBe(
      "UNKNOWN",
    );
    expect(sanitizeField("msrp", { value: "$90", provenance: "ESTIMATE" }).value).toBe("");
    expect(sanitizeField("originalProductName", { value: "The One", provenance: "ESTIMATE" }).value).toBe("");
  });

  it("keeps a verified brand from a label or a teammate", () => {
    expect(sanitizeField("brand", { value: "Flowe Sample", provenance: "VERIFIED", source: "label" })).toEqual({
      value: "Flowe Sample",
      provenance: "VERIFIED",
      source: "label",
    });
  });
});
