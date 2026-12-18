import { formatUsd } from "@/lib/format";
import { minimumDepositCents, RULES, WEDDING_PACKAGES, WEDDINGS_CONFIRMED } from "@/lib/rules";

export const WEDDING_INTRO =
  "Two packages. There is no bridal party price. Half is due at booking and half when the work is finished. An inquiry does not reserve a date, and nothing is due to inquire.";

export const publicCopy = {
  minimum: formatUsd(RULES.transformationMinimumCents),
  deposit:
    RULES.deposit.mode === "percent"
      ? `${RULES.deposit.percent}%`
      : formatUsd(RULES.deposit.cents),
  depositOnMinimum: formatUsd(minimumDepositCents()),
  weddingIntro: WEDDING_INTRO,
  bookingTerms:
    "Placeholder. Cancellation, rescheduling, and refund terms are an open owner decision. They are not stated on this page, and this demo does not invent them.",
  prep: "Placeholder. Prep instructions are not published yet. They will replace this note after the owner approves the wording.",
  aftercare:
    "Placeholder. Aftercare is not published yet. Nothing here is a care plan.",
  unsuitableConsult:
    "Placeholder. What happens when a consultation shows the service is not a fit is an open owner decision.",
  bridalPricing: [
    WEDDING_PACKAGES.map((item) => `${item.name} is ${formatUsd(item.cents)}`).join(". "),
    "Half is due at booking and half when the work is finished. There is no bridal party price.",
    WEDDINGS_CONFIRMED
      ? "These two packages are the wedding offer."
      : "These tiers are not confirmed.",
    "What each package includes is a placeholder until Jordan's Weddings at FLOWE copy.",
  ].join(" "),
};

export const WEEKDAY_LABELS = [
  "",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
