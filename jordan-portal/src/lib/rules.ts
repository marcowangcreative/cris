/**
 * Deposit is this percent of the session Jordan offers.
 * Whether a cancelled deposit is forfeited or transferred is still open.
 * Wedding tiers are proposed and not confirmed. They live here so a change is one edit.
 */
export type DepositRule =
  | { readonly mode: "percent"; readonly percent: number }
  | { readonly mode: "flat"; readonly cents: number };

export type DepositDisposition = "forfeit" | "transfer" | "undecided";

/**
 * Every published and internal rate lives here. Deposits are this percent of
 * the price. Public pages use `SESSIONS` and `WEDDING_PACKAGES` only.
 * `internalHours` and `internalPackLimit` are not shown.
 * One guest a day. Wedding tiers stay proposed until `weddingsConfirmed` is true.
 */
export const PRICING = {
  deposit: { mode: "percent", percent: 50 } as DepositRule,
  /** Extra time past a session. Null, and not shown, until a rate is chosen. */
  hourlyOverageCents: null as number | null,
  weddingsConfirmed: false,
  /** No public add-ons. An empty list stays off the weddings page. */
  weddingAddons: [] as readonly string[],
  sessions: [
    {
      id: "edit",
      name: "The Edit",
      startingCents: 70_000,
      note: "Subtle density work is included.",
      internalHours: 3 as number | null,
      internalPackLimit: "Subtle density only",
    },
    {
      id: "dimension",
      name: "The Dimension",
      startingCents: 140_000,
      note: "",
      internalHours: 5 as number | null,
      internalPackLimit: "Not published",
    },
    {
      id: "correction",
      name: "The Correction",
      startingCents: 230_000,
      note: "",
      internalHours: null as number | null,
      internalPackLimit: "Not published",
    },
    {
      id: "full-day",
      name: "The Full Day",
      startingCents: 340_000,
      note: "",
      internalHours: 8 as number | null,
      internalPackLimit: "Full installation, not published",
    },
  ],
  weddings: [
    {
      id: "preparation",
      name: "The Wedding Preparation",
      cents: 225_000,
      forWhom: "For a bride who brings her own stylist on the day.",
      includes: [
        "Bridal hair plan",
        "Color",
        "Shaping",
        "Extensions",
        "Treatments",
        "Brows",
        "Skincare",
        "Bridal preview",
      ],
    },
    {
      id: "flowe-bride",
      name: "The FLOWE Bride",
      cents: 340_000,
      forWhom: "One bride. No bridal party. No add-ons.",
      includes: ["Jordan styling the bride on the wedding day"],
    },
  ],
  /** Kept for a credited consult. Not printed on the public menu. */
  extensions: {
    kTipsFromCents: 120_000,
    fullHeadCents: 340_000,
    consultDepositCents: 20_000,
  },
} as const;

/** Confirmed studio rules. Environment variables cannot lower the minimum. */
export const RULES = {
  timezone: "America/Chicago",
  /** Same number as the first session. Do not set a second minimum here. */
  transformationMinimumCents: PRICING.sessions[0].startingCents,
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

/** Null unless a session is explicitly capped at both 6 and 7 hours. Those caps are not published. */
export function sixToSevenHourCents(): number | null {
  const six = PRICING.sessions.find((session) => session.internalHours === 6);
  const seven = PRICING.sessions.find((session) => session.internalHours === 7);
  if (!six || !seven) return null;
  return six.startingCents;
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

/** Public sessions. Hours and pack limits are left off on purpose. */
export const SESSIONS = PRICING.sessions.map((session) => ({
  id: session.id,
  name: session.name,
  cents: session.startingCents,
  note: session.note,
  depositCents: depositForTotal(session.startingCents),
}));

const preparation = PRICING.weddings[0];

/** Public wedding options. The FLOWE Bride includes everything in the preparation, plus its own lines. */
export const WEDDING_PACKAGES = PRICING.weddings.map((item) => ({
  id: item.id,
  name: item.name,
  cents: item.cents,
  forWhom: item.forWhom,
  includes:
    item.id === "flowe-bride"
      ? [...preparation.includes, ...item.includes]
      : [...item.includes],
  depositCents: depositForTotal(item.cents),
}));

export const WEDDINGS_CONFIRMED = PRICING.weddingsConfirmed;

export const WEDDING_ADDONS = PRICING.weddingAddons;

export const EXTENSIONS = PRICING.extensions;

export const HOURLY_OVERAGE_CENTS = PRICING.hourlyOverageCents;

/** Extra hours after the longest published day, once an overage rate exists. */
export function overageCents(extraHours: number): number | null {
  if (HOURLY_OVERAGE_CENTS == null || extraHours <= 0) return null;
  return HOURLY_OVERAGE_CENTS * extraHours;
}

/** Spoken deposit line. Follows the percent in PRICING. */
export function depositVoice(): string {
  if (PRICING.deposit.mode === "flat") {
    return "A set deposit holds the day. The rest is due when we are finished.";
  }
  const share =
    PRICING.deposit.percent === 50 ? "half" : `${PRICING.deposit.percent}% of`;
  return `The deposit is ${share} the session I offer. It holds the day. The rest is due when we are finished.`;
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
