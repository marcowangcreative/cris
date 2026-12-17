"use client";

import { applicationInterests, frontCopy } from "@/components/front/copy";
import { submitApplication } from "@/server/application-actions";
import { RULES, depositVoice } from "@/lib/rules";

const steps = ["You", "Your hair", "Timing"] as const;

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
          <legend>What should I know about?</legend>
          {applicationInterests.map(([value, label]) => (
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
        <p>{frontCopy.consultation}</p>
        <p>{depositVoice()}</p>
        <p>
          {frontCopy.cancellationLead} {RULES.cancellationNoticeWeeks} weeks&apos; notice to
          change it.
        </p>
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
