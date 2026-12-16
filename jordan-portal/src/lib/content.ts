import { formatUsd } from "@/lib/format";
import { minimumDepositCents, RULES } from "@/lib/rules";

export const WEDDING_INTRO =
  "Two ways to prepare for the wedding day. There is no bridal party price. An inquiry does not reserve a date.";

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
  bridalPricing:
    "The Wedding Preparation is $2,250, with a $1,125 deposit. The FLOWE Bride is $3,400, with a $1,700 deposit. There is no bridal party price.",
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
