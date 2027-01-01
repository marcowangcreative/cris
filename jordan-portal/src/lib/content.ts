import { formatUsd } from "@/lib/format";
import { minimumDepositCents, RULES, WEDDING_PACKAGES, WEDDINGS_CONFIRMED } from "@/lib/rules";

export const WEDDING_INTRO =
  "Three packages. Half is due at booking and half when the work is finished. The inquiry is on the wedding page.";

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
    "Half is due at booking and half when the work is finished.",
    WEDDINGS_CONFIRMED
      ? "These three packages are the wedding offer."
      : "These tiers are not confirmed.",
    "Attendants and mothers are priced per person. Final quotes depend on party size, timing, and location.",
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
