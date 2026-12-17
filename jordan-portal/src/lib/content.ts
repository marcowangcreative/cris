import { formatUsd } from "@/lib/format";
import { minimumDepositCents, RULES, WEDDING_PACKAGES, WEDDINGS_CONFIRMED } from "@/lib/rules";

export const WEDDING_INTRO =
  "Two all-inclusive ways to prepare for the wedding day. No add-ons. One bride, no bridal party. An inquiry does not reserve a date.";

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
    WEDDINGS_CONFIRMED
      ? "These tiers are confirmed."
      : "These tiers are proposed and not confirmed.",
    "There are no add-ons.",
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
