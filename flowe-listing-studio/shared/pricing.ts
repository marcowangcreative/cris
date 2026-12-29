import type { FeeConfig, MarketplaceConfig } from "./types.ts";

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function sortedPrices(prices: number[]): number[] {
  return prices.filter((price) => Number.isFinite(price) && price >= 0).slice().sort((a, b) => a - b);
}

/** Linear interpolation percentile on a pre-sorted or unsorted list. p in 0..1. */
export function percentile(prices: number[], p: number): number | null {
  const sorted = sortedPrices(prices);
  if (!sorted.length) return null;
  if (sorted.length === 1) return roundMoney(sorted[0]);
  const clamped = Math.min(1, Math.max(0, p));
  const idx = (sorted.length - 1) * clamped;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return roundMoney(sorted[lo]);
  const weight = idx - lo;
  return roundMoney(sorted[lo] * (1 - weight) + sorted[hi] * weight);
}

export function median(prices: number[]): number | null {
  return percentile(prices, 0.5);
}

export function platformFee(price: number, fee: FeeConfig): number {
  if (!Number.isFinite(price) || price < 0) return 0;
  switch (fee.type) {
    case "none":
      return 0;
    case "percent_plus_fixed":
      return roundMoney(price * (fee.percent / 100) + fee.fixed);
    case "poshmark":
      if (price < fee.flatUnder) return roundMoney(fee.flatFee);
      return roundMoney(price * (fee.percentAtOrAbove / 100));
    case "ebay": {
      const perOrder = price <= fee.threshold ? fee.perOrderAtOrUnder10 : fee.perOrderOver10;
      return roundMoney(price * (fee.percent / 100) + perOrder);
    }
    default:
      return 0;
  }
}

export function netAfterFee(price: number, fee: FeeConfig): number {
  return roundMoney(price - platformFee(price, fee));
}

export interface PriceSuggestion {
  sampleSize: number;
  median: number | null;
  p25: number | null;
  p75: number | null;
  quickSale: number | null;
  maxProfit: number | null;
  methodNote: string;
}

export function suggestPrices(prices: number[]): PriceSuggestion {
  const sorted = sortedPrices(prices);
  const sampleSize = sorted.length;
  if (!sampleSize) {
    return {
      sampleSize: 0,
      median: null,
      p25: null,
      p75: null,
      quickSale: null,
      maxProfit: null,
      methodNote: "Add sold comps to calculate a median, 25th percentile, and suggested prices.",
    };
  }

  const med = median(sorted);
  const p25 = percentile(sorted, 0.25);
  const p75 = percentile(sorted, 0.75);

  let quickSale = p25;
  let maxProfit = med;
  let methodNote =
    "Quick-sale uses the 25th percentile of recorded sold prices. Max-profit uses the median.";

  if (sampleSize < 4) {
    quickSale = p25 ?? med;
    maxProfit = med;
    methodNote =
      "Fewer than 4 comps: 25th percentile and median are still shown, but treat suggestions as rough. Quick-sale follows the 25th percentile; max-profit follows the median.";
  } else {
    maxProfit = p75 ?? med;
    methodNote =
      "With 4 or more comps, quick-sale uses the 25th percentile and max-profit uses the 75th percentile. Median is shown for reference.";
  }

  return {
    sampleSize,
    median: med,
    p25,
    p75,
    quickSale: quickSale == null ? null : roundMoney(quickSale),
    maxProfit: maxProfit == null ? null : roundMoney(maxProfit),
    methodNote,
  };
}

export interface MarketplaceNet {
  marketplaceId: string;
  marketplaceName: string;
  feeNote: string;
  quickSaleFee: number | null;
  quickSaleNet: number | null;
  maxProfitFee: number | null;
  maxProfitNet: number | null;
}

export function netsForSuggestions(
  suggestion: PriceSuggestion,
  marketplaces: MarketplaceConfig[],
): MarketplaceNet[] {
  return marketplaces.map((marketplace) => {
    const quick = suggestion.quickSale;
    const max = suggestion.maxProfit;
    return {
      marketplaceId: marketplace.id,
      marketplaceName: marketplace.name,
      feeNote: marketplace.feeNote,
      quickSaleFee: quick == null ? null : platformFee(quick, marketplace.fee),
      quickSaleNet: quick == null ? null : netAfterFee(quick, marketplace.fee),
      maxProfitFee: max == null ? null : platformFee(max, marketplace.fee),
      maxProfitNet: max == null ? null : netAfterFee(max, marketplace.fee),
    };
  });
}
