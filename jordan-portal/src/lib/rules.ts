/**
 * Deposit is half the booked tier, unless a future rule switches the mode.
 * A 6–7 hour price and whether a cancelled deposit is forfeited or transferred
 * are still open. They stay unset until someone decides.
 */
export type DepositRule =
  | { readonly mode: "percent"; readonly percent: number }
  | { readonly mode: "flat"; readonly cents: number };

export type DepositDisposition = "forfeit" | "transfer" | "undecided";

/**
 * Every published and pending rate lives here. Deposits are not typed a second
 * time: they are this percent of the tier. A null price is not shown.
 * One client per day. 6h and 7h, and any hourly overage, are unset.
 */
export const PRICING = {
  deposit: { mode: "percent", percent: 50 } as DepositRule,
  /** Extra hours past the longest published tier. Null until a rate is chosen. */
  hourlyOverageCents: null as number | null,
  dayTiers: [
    { id: "three", lengthHours: 3, label: "Up to 3 hours", cents: 70_000 as number | null },
    { id: "five", lengthHours: 5, label: "Up to 5 hours", cents: 110_000 as number | null },
    { id: "six", lengthHours: 6, label: "6 hours", cents: null },
    { id: "seven", lengthHours: 7, label: "7 hours", cents: null },
    { id: "eight", lengthHours: 8, label: "8 hours and longer", cents: 225_000 as number | null },
  ],
  weddings: [
    { name: "The Wedding Preparation", cents: 225_000 },
    { name: "The FLOWE Bride", cents: 340_000 },
  ],
  extensions: {
    kTipsFromCents: 120_000,
    fullHeadCents: 340_000,
    consultDepositCents: 20_000,
  },
} as const;

/** Confirmed studio rules. Environment variables cannot lower the minimum. */
export const RULES = {
  timezone: "America/Chicago",
  /** Same number as the first priced day tier. Do not set a second minimum here. */
  transformationMinimumCents: PRICING.dayTiers[0].cents ?? 0,
  deposit: PRICING.deposit,
  extensionConsultDepositCents: PRICING.extensions.consultDepositCents,
  responseHours: 24,
  offerExpiryHours: 24,
  slotsOfferedMin: 2,
  slotsOfferedMax: 3,
  cancellationNoticeWeeks: 6,
  acceptingNote: "Currently accepting appointments for February",
  studioAddress: "1207 W 34th St #400, Houston, TX 77018",
  neighborhood: "Oak Forest",
  publicStartHour: 10,
  publicStartMinute: 0,
  weekdaysPerWeek: 3,
  consultationFeeCents: 0,
  defaultConsultationMinutes: 30,
  /** Possible quote levels inside a proposal. Never a public package. */
  quoteLevelCents: [240_000, 360_000] as const,
  externalDepositType: "stripe_reservation_deposit" as const,
  externalDepositLabel: "Stripe reservation deposit",
} as const;

/** Null while either the 6h or 7h tier in PRICING.dayTiers has no price. */
export function sixToSevenHourCents(): number | null {
  const six = PRICING.dayTiers.find((tier) => tier.lengthHours === 6)?.cents ?? null;
  const seven = PRICING.dayTiers.find((tier) => tier.lengthHours === 7)?.cents ?? null;
  if (six == null || seven == null) return null;
  return six;
}

export function depositOnCancel(): DepositDisposition {
  const raw = process.env.DEPOSIT_ON_CANCEL;
  if (raw === "forfeit" || raw === "transfer") return raw;
  return "undecided";
}

/** A paid extension consult is credited toward the booking deposit. */
export function bookingDepositAfterConsult(
  bookingDepositCents: number,
  consultPaidCents = 0,
): number {
  return Math.max(0, bookingDepositCents - consultPaidCents);
}

export function depositForTotal(
  totalCents: number,
  rule: DepositRule = PRICING.deposit,
): number {
  if (!Number.isInteger(totalCents) || totalCents < 0) {
    throw new Error("A deposit needs a whole-cent total.");
  }
  if (rule.mode === "flat") return rule.cents;
  return Math.round((totalCents * rule.percent) / 100);
}

function priced<T extends { cents: number | null }>(
  tier: T,
): tier is T & { cents: number } {
  return tier.cents != null;
}

/** Day lengths with a price. 6h and 7h stay off this list while their cents are null. */
export const DAY_TIERS = PRICING.dayTiers.filter(priced).map((tier) => ({
  id: tier.id,
  lengthHours: tier.lengthHours,
  hours: tier.label,
  cents: tier.cents,
  depositCents: depositForTotal(tier.cents),
}));

export const WEDDING_PACKAGES = PRICING.weddings.map((item) => ({
  name: item.name,
  cents: item.cents,
  depositCents: depositForTotal(item.cents),
}));

export const EXTENSIONS = PRICING.extensions;

export const HOURLY_OVERAGE_CENTS = PRICING.hourlyOverageCents;

/** Extra hours after the longest published day, once an overage rate exists. */
export function overageCents(extraHours: number): number | null {
  if (HOURLY_OVERAGE_CENTS == null || extraHours <= 0) return null;
  return HOURLY_OVERAGE_CENTS * extraHours;
}

/** Deposit on the published minimum, used when a total is not agreed yet. */
export function minimumDepositCents(): number {
  return depositForTotal(RULES.transformationMinimumCents);
}

export type AppConfig = {
  demoMode: boolean;
  calendlyTransformationUrl: string;
  consultationDurationMinutes: number;
  releaseDayOfMonth: number;
  releaseLeadMonths: number;
  releaseLocalTime: string;
  webhookSecret: string;
  sessionSecret: string;
  timezone: typeof RULES.timezone;
};

function intEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isInteger(value) ? value : fallback;
}

export function getConfig(): AppConfig {
  const minutes = intEnv(
    "CONSULTATION_DURATION_MINUTES",
    RULES.defaultConsultationMinutes,
  );
  const localTime = process.env.RELEASE_LOCAL_TIME ?? "09:00";
  return {
    demoMode: process.env.DEMO_MODE !== "false",
    calendlyTransformationUrl:
      process.env.NEXT_PUBLIC_CALENDLY_TRANSFORMATION_URL ||
      "https://calendly.com/example/private-transformation",
    consultationDurationMinutes:
      minutes >= 15 && minutes <= 180
        ? minutes
        : RULES.defaultConsultationMinutes,
    releaseDayOfMonth: Math.min(
      28,
      Math.max(1, intEnv("RELEASE_DAY_OF_MONTH", 1)),
    ),
    releaseLeadMonths: Math.max(1, intEnv("RELEASE_LEAD_MONTHS", 2)),
    releaseLocalTime: /^\d{2}:\d{2}$/.test(localTime) ? localTime : "09:00",
    webhookSecret:
      process.env.CALENDLY_WEBHOOK_SIGNING_SECRET ||
      "whsec_demo_only_not_a_real_secret",
    sessionSecret:
      process.env.DEMO_SESSION_SECRET || "demo-session-secret-change-me",
    timezone: RULES.timezone,
  };
}
