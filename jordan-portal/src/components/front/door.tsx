"use client";

import { useState } from "react";
import { submitApplication } from "@/server/application-actions";
import { RULES } from "@/lib/rules";
import { formatUsd } from "@/lib/format";

const services = [
  ["color", "Color"],
  ["extensions", "Extensions"],
  ["full_transformation", "Full transformation"],
] as const;

const ranges = [
  ["700_1000", "$700–$1,000"],
  ["1000_1500", "$1,000–$1,500"],
  ["1500_2500", "$1,500–$2,500"],
  ["2500_plus", "$2,500+"],
  ["open", "Open to Jordan's recommendation, starting at $700"],
] as const;

const steps = ["You", "Your hair", "Timing"] as const;

export function FrontDoor({
  open = false,
  error = "",
}: {
  open?: boolean;
  error?: string;
}) {
  const [drawer, setDrawer] = useState(open || Boolean(error));
  const [step, setStep] = useState(0);

  return (
    <>
    <header className="front-bar">
      <a href="/">Jordan Wang</a>
      <button type="button" className="front-button" onClick={() => setDrawer(true)}>
        Book
      </button>
    </header>
    <div className="front-main front-drop">
      <h1>Hair worth the wait.</h1>
      <p className="front-lead">
        Appointments begin at {formatUsd(RULES.transformationMinimumCents)}.{" "}
        {RULES.acceptingNote}.
      </p>
      <ol className="front-list">
        <li>
          <span>1</span>
          <span>Tell me what you want and send a photo of your hair.</span>
        </li>
        <li>
          <span>2</span>
          <span>
            I reply within {RULES.responseHours} hours with {RULES.slotsOfferedMin}–
            {RULES.slotsOfferedMax} times. The offer expires in {RULES.offerExpiryHours} hours.
          </span>
        </li>
        <li>
          <span>3</span>
          <span>
            You reserve one time. Cancel inside {RULES.cancellationWindowHours} hours and
            the deposit is not returned.
          </span>
        </li>
      </ol>
      <ul className="front-list front-prices">
        {ranges.map(([id, label]) => (
          <li key={id}>{label}</li>
        ))}
      </ul>
      <div className="front-photos">
        {/* Placeholder photographs. Swap for pictures of Jordan. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero-1600.webp" alt="Brunette hair in soft light" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/after-1600.webp" alt="Glossy straight hair" />
      </div>
      <p>
        <a href="/desk">Studio desk</a>
      </p>
      <p>Demo studio. Fictional clients. No live payments, calendars, or email.</p>
    </div>
      <form action={submitApplication} className={`front-drawer ${drawer ? "is-open" : ""}`}>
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
                <input type="radio" name="service" value={value} required={step === 1} />
                {label}
              </label>
            ))}
          </fieldset>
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
          <fieldset>
            {ranges.map(([value, label]) => (
              <label className="front-choice" key={value}>
                <input type="radio" name="investment" value={value} required={step === 2} />
                {label}
              </label>
            ))}
          </fieldset>
        </div>
        <div className="front-steps">
          {step > 0 ? (
            <button type="button" onClick={() => setStep((value) => value - 1)}>
              Back
            </button>
          ) : (
            <button type="button" onClick={() => setDrawer(false)}>
              Close
            </button>
          )}
          {step < steps.length - 1 ? (
            <button type="button" onClick={() => setStep((value) => value + 1)}>
              Next
            </button>
          ) : (
            <button type="submit">Send</button>
          )}
        </div>
      </form>
    </>
  );
}
