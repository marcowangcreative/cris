import { describe, expect, it } from "vitest";
import {
  median,
  netAfterFee,
  percentile,
  platformFee,
  suggestPrices,
} from "../shared/pricing.ts";

describe("pricing math", () => {
  it("computes median and 25th percentile", () => {
    const prices = [22, 24, 28, 32];
    expect(median(prices)).toBe(26);
    expect(percentile(prices, 0.25)).toBe(23.5);
  });

  it("suggests a quick-sale and max-profit price from comps", () => {
    const suggestion = suggestPrices([22, 24, 28, 32]);
    expect(suggestion.sampleSize).toBe(4);
    expect(suggestion.quickSale).toBe(23.5);
    expect(suggestion.maxProfit).toBe(29);
    expect(suggestion.median).toBe(26);
    expect(suggestion.p25).toBe(23.5);
  });

  it("uses median for max-profit when there are fewer than 4 comps", () => {
    const suggestion = suggestPrices([20, 30, 40]);
    expect(suggestion.median).toBe(30);
    expect(suggestion.maxProfit).toBe(30);
    expect(suggestion.quickSale).toBe(25);
  });

  it("calculates platform fees and net proceeds", () => {
    expect(platformFee(40, { type: "none" })).toBe(0);
    expect(netAfterFee(40, { type: "none" })).toBe(40);

    expect(platformFee(50, { type: "percent_plus_fixed", percent: 3.3, fixed: 0.45 })).toBe(2.1);
    expect(netAfterFee(50, { type: "percent_plus_fixed", percent: 3.3, fixed: 0.45 })).toBe(47.9);

    const posh = { type: "poshmark" as const, flatUnder: 15, flatFee: 2.95, percentAtOrAbove: 20 };
    expect(platformFee(12, posh)).toBe(2.95);
    expect(platformFee(15, posh)).toBe(3);
    expect(netAfterFee(50, posh)).toBe(40);

    const ebay = {
      type: "ebay" as const,
      percent: 13.6,
      perOrderOver10: 0.4,
      perOrderAtOrUnder10: 0.3,
      threshold: 10,
    };
    expect(platformFee(10, ebay)).toBe(1.66);
    expect(platformFee(50, ebay)).toBe(7.2);
    expect(netAfterFee(50, ebay)).toBe(42.8);
  });

  it("returns empty suggestions when no comps exist", () => {
    const suggestion = suggestPrices([]);
    expect(suggestion.median).toBeNull();
    expect(suggestion.quickSale).toBeNull();
    expect(suggestion.maxProfit).toBeNull();
  });
});
