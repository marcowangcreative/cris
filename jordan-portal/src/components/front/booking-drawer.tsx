"use client";

import { frontCopy } from "@/components/front/copy";
import { submitApplication } from "@/server/application-actions";
import { formatUsd } from "@/lib/format";
import { DAY_TIERS, EXTENSIONS, RULES, WEDDING_PACKAGES } from "@/lib/rules";

const services = [
  ["transformational_cut", "Transformational cut"],
  ["dimensional_color", "Dimensional color"],
  ["blonding", "Blonding"],
  ["extensions", "Extensions"],
  ["color_correction", "Color correction"],
  ["wedding", "Wedding"],
  ["advice", "Jordan's advice"],
] as const;

const steps = ["You", "Your hair", "Timing"] as const;
const dayServices = new Set([
  "transformational_cut",
  "dimensional_color",
  "blonding",
  "color_correction",
  "advice",
]);

export function BookingDrawer({
  open,
  step,
  picked,
  error,
  onClose,
  onBack,
  onNext,
  onToggle,
}: {
  open: boolean;
  step: number;
  picked: string[];
  error: string;
  onClose: () => void;
  onBack: () => void;
  onNext: () => void;
  onToggle: (value: string) => void;
}) {
  return (
    <form action={submitApplication} className={`front-drawer ${open ? "is-open" : ""}`}>
      <p>
        {step + 1} / {steps.length}
      </p>
      <h2>{steps[step]}</h2>
      {error ? <p className="front-error">{error}</p> : null}
      <div hidden={step !== 0}>
        <label>
          Name
          <input name="fullName" required={step === 0} autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" required={step === 0} autoComplete="email" />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" required={step === 0} autoComplete="tel" />
        </label>
      </div>
      <div hidden={step !== 1}>
        <fieldset>
          {services.map(([value, label]) => (
            <label className="front-choice" key={value}>
              <input
                type="checkbox"
                name="services"
                value={value}
                checked={picked.includes(value)}
                onChange={() => onToggle(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>
        {picked.includes("transformational_cut") ? (
          <>
            <label>
              Length
              <input name="cutLength" required={step === 1} />
            </label>
            <label>
              Shape
              <input name="cutShape" required={step === 1} />
            </label>
            <label>
              How you style it
              <input name="cutStyling" required={step === 1} />
            </label>
          </>
        ) : null}
        <label>
          Current hair
          <textarea name="currentHair" required={step === 1} rows={3} />
        </label>
        <label>
          Hair photos
          <input name="hairPhoto" type="file" accept="image/*" />
        </label>
        <label>
          Inspiration photos, if you have them
          <input name="inspirationPhoto" type="file" accept="image/*" />
        </label>
      </div>
      <div hidden={step !== 2}>
        <label>
          Availability
          <textarea name="availability" required={step === 2} rows={3} />
        </label>
        <div>
          {picked.some((item) => dayServices.has(item))
            ? DAY_TIERS.map((tier) => (
                <p key={tier.id}>
                  {formatUsd(tier.cents)} {tier.hours.toLowerCase()}. Confirm & pay{" "}
                  {formatUsd(tier.depositCents)}.
                </p>
              ))
            : null}
          {picked.includes("extensions") ? (
            <p>
              K-tips from {formatUsd(EXTENSIONS.kTipsFromCents)}. Full head{" "}
              {formatUsd(EXTENSIONS.fullHeadCents)}. Consult deposit{" "}
              {formatUsd(EXTENSIONS.consultDepositCents)}, credited toward the booking deposit.
            </p>
          ) : null}
          {picked.includes("wedding")
            ? WEDDING_PACKAGES.map((item) => (
                <p key={item.name}>
                  {item.name}. Confirm & pay {formatUsd(item.depositCents)}.
                </p>
              ))
            : null}
          <p>Give {RULES.cancellationNoticeWeeks} weeks&apos; notice to change the day.</p>
        </div>
      </div>
      <div className="front-steps">
        {step > 0 ? (
          <button type="button" onClick={onBack}>
            Back
          </button>
        ) : (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
        {step < steps.length - 1 ? (
          <button type="button" onClick={onNext}>
            Next
          </button>
        ) : (
          <button type="submit">Send</button>
        )}
      </div>
      <p>{frontCopy.demo}</p>
    </form>
  );
}
