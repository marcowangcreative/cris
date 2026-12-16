/**
 * Deposit is half the booked tier, unless a future rule switches the mode.
 * A 6–7 hour price and whether a cancelled deposit is forfeited or transferred
 * are still open. They stay unset until someone decides.
 */
export type DepositRule =
  | { readonly mode: "percent"; readonly percent: number }
  | { readonly mode: "flat"; readonly cents: number };

export type DepositDisposition = "forfeit" | "transfer" | "undecided";

/** Published day tiers. Nothing under $700. */
export const DAY_TIERS = [
  { id: "three", hours: "Up to 3 hours", cents: 70_000, depositCents: 35_000 },
  { id: "five", hours: "Up to 5 hours", cents: 110_000, depositCents: 55_000 },
  { id: "eight", hours: "8 hours and longer", cents: 225_000, depositCents: 112_500 },
] as const;

export const WEDDING_PACKAGES = [
  { name: "The Wedding Preparation", cents: 225_000, depositCents: 112_500 },
  { name: "The FLOWE Bride", cents: 340_000, depositCents: 170_000 },
] as const;

export const EXTENSIONS = {
  kTipsFromCents: 120_000,
  fullHeadCents: 340_000,
  consultDepositCents: 20_000,
} as const;

/** Confirmed studio rules. Environment variables cannot lower the minimum. */
export const RULES = {
  timezone: "America/Chicago",
  transformationMinimumCents: 70_000,
  deposit: { mode: "percent", percent: 50 } as DepositRule,
  extensionConsultDepositCents: EXTENSIONS.consultDepositCents,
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

/** 6–7 hour appointments have no published price until this is set to a whole-cent amount at or above $700. */
export function sixToSevenHourCents(): number | null {
  const raw = process.env.SIX_SEVEN_HOUR_CENTS;
  if (!raw) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < RULES.transformationMinimumCents) return null;
  return value;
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
  rule: DepositRule = RULES.deposit,
): number {
  if (!Number.isInteger(totalCents) || totalCents < 0) {
    throw new Error("A deposit needs a whole-cent total.");
  }
  if (rule.mode === "flat") return rule.cents;
  return Math.round((totalCents * rule.percent) / 100);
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
