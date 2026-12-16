"use client";

import { useState } from "react";
import { submitApplication } from "@/server/application-actions";
import { DAY_TIERS, EXTENSIONS, RULES, WEDDING_PACKAGES, depositOnCancel } from "@/lib/rules";
import { formatUsd } from "@/lib/format";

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

export function FrontDoor({
  open = false,
  error = "",
}: {
  open?: boolean;
  error?: string;
}) {
  const [drawer, setDrawer] = useState(open || Boolean(error));
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const disposition = depositOnCancel();

  function toggle(value: string) {
    setPicked((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  return (
    <>
      <section className="hero">
        {/* Placeholder portrait. Swap for a photograph of Jordan. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero-1600.webp" alt="Portrait of long dark hair" />
        <nav className="hero-nav" aria-label="Studio">
          <a href="#rates">Rates</a>
          <a href="#day">A day</a>
          <button type="button" onClick={() => setDrawer(true)}>
            Book
          </button>
        </nav>
        <div className="hero-lockup">
          <h1 className="wordmark">JORDAN WANG</h1>
          <p className="tagline">Houston, Texas & worldwide</p>
        </div>
      </section>

      <div className="front-drop">
        <section className="day" id="day">
          <h2>A Day with Jordan</h2>
          <p>
            I keep the day for one person. We start in the morning in {RULES.neighborhood} and I
            stay until the hair is finished. {RULES.acceptingNote}.
          </p>
        </section>

        <section className="rates" id="rates" aria-label="Rates">
          {DAY_TIERS.map((tier, index) => (
            <a className="rate" href="/book" key={tier.id}>
              <strong>{formatUsd(tier.cents)}</strong>
              <span>
                {tier.hours}. Deposit {formatUsd(tier.depositCents)}.
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={["/images/after-1600.webp", "/images/waves-1600.webp", "/images/blonde-1600.webp"][index]}
                alt=""
              />
            </a>
          ))}
        </section>

        <section className="story">
          <h2>Extensions</h2>
          <p>K-tips from {formatUsd(EXTENSIONS.kTipsFromCents)}. A full head is {formatUsd(EXTENSIONS.fullHeadCents)}.</p>
          <p>
            The extension consult is a separate {formatUsd(EXTENSIONS.consultDepositCents)} deposit.
            It is not returned, and it is credited toward the booking deposit.
          </p>
          <h2>Weddings</h2>
          {WEDDING_PACKAGES.map((item) => (
            <p key={item.name}>
              {item.name}, {formatUsd(item.cents)}. Deposit {formatUsd(item.depositCents)}.
            </p>
          ))}
          <p>There is no bridal party price.</p>
          <h2>At home</h2>
          <p>
            Color kits for regulars are made to order and picked up on Wednesday. The price is not set.
          </p>
        </section>

        <footer className="foot">
          <p>{RULES.studioAddress}. {RULES.neighborhood}.</p>
          <p>
            Six weeks&apos; notice to change a day.
            {disposition === "undecided"
              ? " Whether the deposit is forfeited or moved to another day is not set yet."
              : disposition === "forfeit"
                ? " The deposit is forfeited."
                : " The deposit can move to another day."}
          </p>
          <p>
            <a href="/book">Book</a>
            {" · "}
            <a href="/desk">Desk</a>
          </p>
          <p>Demo studio. Fictional clients. No live payments or email.</p>
        </footer>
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
                <input
                  type="checkbox"
                  name="services"
                  value={value}
                  checked={picked.includes(value)}
                  onChange={() => toggle(value)}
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
