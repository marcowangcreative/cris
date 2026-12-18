"use client";

import { useState, type FormEvent } from "react";
import { applicationInterests, frontCopy } from "@/components/front/copy";
import { submitApplication } from "@/server/application-actions";
import { formatUsd } from "@/lib/format";
import { RULES, depositOnCancel, depositVoice } from "@/lib/rules";

const stepCount = frontCopy.inquirySteps.length;

type Preview = { name: string; url: string };

type Draft = {
  currentHair: string;
  cutLength: string;
  cutShape: string;
  cutStyling: string;
  colorNote: string;
  extensionNote: string;
  adviceNote: string;
  inspirationNote: string;
  fullName: string;
  email: string;
  phone: string;
  availability: string;
};

function readDraft(data: FormData): Draft {
  const text = (key: string) => String(data.get(key) ?? "").trim();
  return {
    currentHair: text("currentHair"),
    cutLength: text("cutLength"),
    cutShape: text("cutShape"),
    cutStyling: text("cutStyling"),
    colorNote: text("colorNote"),
    extensionNote: text("extensionNote"),
    adviceNote: text("adviceNote"),
    inspirationNote: text("inspirationNote"),
    fullName: text("fullName"),
    email: text("email"),
    phone: text("phone"),
    availability: text("availability"),
  };
}

function labelsFor(ids: string[]): string[] {
  return ids.map(
    (id) => applicationInterests.find(([value]) => value === id)?.[1] ?? id,
  );
}

function filePreviews(list: FileList | null): Preview[] {
  return Array.from(list ?? [])
    .filter((file) => file.size > 0)
    .map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
}

export function BookingDrawer({
  open,
  error,
  onClose,
}: {
  open: boolean;
  error: string;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [localError, setLocalError] = useState("");
  const [hairPreview, setHairPreview] = useState<Preview[]>([]);
  const [inspirationPreview, setInspirationPreview] = useState<Preview[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const disposition = depositOnCancel();

  function toggle(value: string) {
    setPicked((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function replacePreviews(
    current: Preview[],
    list: FileList | null,
    set: (next: Preview[]) => void,
  ) {
    current.forEach((item) => URL.revokeObjectURL(item.url));
    set(filePreviews(list));
  }

  function formData(form: HTMLFormElement): FormData {
    return new FormData(form);
  }

  function problem(data: FormData, at: number): string {
    const services = data.getAll("services").map(String);
    if (at === 0 && services.length === 0) return "Choose at least one.";
    if (at === 1 || at === 3) {
      if (!String(data.get("currentHair") ?? "").trim()) return "Tell me about your hair today.";
      if (
        services.includes("transformational_cut") &&
        (!String(data.get("cutLength") ?? "").trim() ||
          !String(data.get("cutShape") ?? "").trim() ||
          !String(data.get("cutStyling") ?? "").trim())
      ) {
        return "A cut needs length, shape, and how you style it.";
      }
    }
    if (at === 2 || at === 3) {
      const name = String(data.get("fullName") ?? "").trim();
      const email = String(data.get("email") ?? "").trim();
      const phone = String(data.get("phone") ?? "").trim();
      const availability = String(data.get("availability") ?? "").trim();
      if (!name || !email.includes("@") || !phone || !availability) {
        return "Name, email, phone, and when you can come are required.";
      }
    }
    return "";
  }

  function go(form: HTMLFormElement, next: number) {
    const data = formData(form);
    const issue = problem(data, step);
    if (issue) {
      setLocalError(issue);
      return;
    }
    setLocalError("");
    if (next === stepCount) setDraft(readDraft(data));
    setStep(next);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const issue = problem(new FormData(event.currentTarget), 3);
    if (issue) {
      event.preventDefault();
      setLocalError(issue);
    }
  }

  const review = step === stepCount;
  const colorFollowUp =
    picked.includes("dimensional_color") ||
    picked.includes("blonding") ||
    picked.includes("color_correction");

  return (
    <form
      action={submitApplication}
      className={`front-drawer ${open ? "is-open" : ""}`}
      onSubmit={onSubmit}
    >
      <p>{review ? "Review" : `${step + 1} / ${stepCount}`}</p>
      <h2>{frontCopy.inquiryTitle}</h2>
      <h3>{review ? frontCopy.reviewTitle : frontCopy.inquirySteps[step]}</h3>
      <p>
        Sessions start at {formatUsd(RULES.transformationMinimumCents)}. Nothing is due to
        inquire. I reply within {RULES.responseHours} hours.
      </p>
      {error ? <p className="front-error">{error}</p> : null}
      {localError ? <p className="front-error">{localError}</p> : null}

      <div hidden={step !== 0}>
        <fieldset>
          <legend className="sr">What would you like to change?</legend>
          {applicationInterests.map(([value, label]) => (
            <label className={`front-choice ${picked.includes(value) ? "is-on" : ""}`} key={value}>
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
      </div>

      <div hidden={step !== 1}>
        <label>
          Your hair today
          <textarea name="currentHair" rows={3} />
        </label>
        {picked.includes("transformational_cut") ? (
          <>
            <label>
              Length
              <input name="cutLength" />
            </label>
            <label>
              Shape
              <input name="cutShape" />
            </label>
            <label>
              How you style it
              <input name="cutStyling" />
            </label>
          </>
        ) : null}
        {colorFollowUp ? (
          <label>
            Where is the color now, and where do you want it?
            <textarea name="colorNote" rows={3} />
          </label>
        ) : null}
        {picked.includes("extensions") ? (
          <label>
            What do you want the extensions to do?
            <textarea name="extensionNote" rows={3} />
          </label>
        ) : null}
        {picked.includes("advice") ? (
          <label>
            What do you want my advice on?
            <textarea name="adviceNote" rows={3} />
          </label>
        ) : null}
        <label>
          Hair photos
          <input
            name="hairPhoto"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => replacePreviews(hairPreview, event.target.files, setHairPreview)}
          />
        </label>
        {hairPreview.length > 0 ? (
          <div className="front-preview">
            {hairPreview.map((item) => (
              // Local preview only. The file is sent with the inquiry.
              // eslint-disable-next-line @next/next/no-img-element
              <img key={item.url} src={item.url} alt="" />
            ))}
          </div>
        ) : null}
        <label>
          Inspiration photos, if you have them
          <input
            name="inspirationPhoto"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) =>
              replacePreviews(inspirationPreview, event.target.files, setInspirationPreview)
            }
          />
        </label>
        {inspirationPreview.length > 0 ? (
          <div className="front-preview">
            {inspirationPreview.map((item) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={item.url} src={item.url} alt="" />
            ))}
          </div>
        ) : null}
        <label>
          Inspiration notes
          <textarea name="inspirationNote" rows={3} />
        </label>
      </div>

      <div hidden={step !== 2}>
        <label>
          Name
          <input name="fullName" autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" autoComplete="tel" />
        </label>
        <label>
          When you can come
          <textarea name="availability" rows={3} />
        </label>
        <p>{frontCopy.consultation}</p>
        <p>{depositVoice()}</p>
        <p>
          {frontCopy.cancellationLead} {RULES.cancellationNoticeWeeks} weeks&apos; notice to
          change it.
          {disposition === "undecided"
            ? " Whether the deposit is forfeited or moved is not set yet."
            : disposition === "forfeit"
              ? " The deposit is forfeited."
              : " The deposit can move to another day."}
        </p>
      </div>

      {review && draft ? (
        <Review
          picked={labelsFor(picked)}
          draft={draft}
          hair={hairPreview}
          inspiration={inspirationPreview}
          onEdit={(index) => {
            setLocalError("");
            setStep(index);
          }}
        />
      ) : null}

      <div className="front-steps">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => {
              setLocalError("");
              setStep((value) => value - 1);
            }}
          >
            Back
          </button>
        ) : (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
        {review ? (
          <button type="submit">Send the request</button>
        ) : (
          <button
            type="button"
            onClick={(event) => {
              const form = event.currentTarget.form;
              if (form) go(form, step + 1);
            }}
          >
            {step === stepCount - 1 ? "Review" : "Next"}
          </button>
        )}
      </div>
      <p>{frontCopy.demo}</p>
    </form>
  );
}

function Review({
  picked,
  draft,
  hair,
  inspiration,
  onEdit,
}: {
  picked: string[];
  draft: Draft;
  hair: Preview[];
  inspiration: Preview[];
  onEdit: (step: number) => void;
}) {
  const hairLines = [
    draft.currentHair,
    draft.cutLength && `Length: ${draft.cutLength}`,
    draft.cutShape && `Shape: ${draft.cutShape}`,
    draft.cutStyling && `Styling: ${draft.cutStyling}`,
    draft.colorNote && `Color: ${draft.colorNote}`,
    draft.extensionNote && `Extensions: ${draft.extensionNote}`,
    draft.adviceNote && `Advice: ${draft.adviceNote}`,
    draft.inspirationNote && `Inspiration: ${draft.inspirationNote}`,
  ].filter(Boolean);
  return (
    <div className="front-review">
      <section>
        <h3>What would you like to change?</h3>
        <p>{picked.length > 0 ? picked.join(", ") : "Nothing chosen."}</p>
        <button type="button" onClick={() => onEdit(0)}>
          Edit
        </button>
      </section>
      <section>
        <h3>Your hair today</h3>
        {hairLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <div className="front-preview">
          {[...hair, ...inspiration].map((item) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={item.url} src={item.url} alt="" />
          ))}
        </div>
        <button type="button" onClick={() => onEdit(1)}>
          Edit
        </button>
      </section>
      <section>
        <h3>Let&apos;s plan your visit</h3>
        <p>{draft.fullName}</p>
        <p>{draft.email}</p>
        <p>{draft.phone}</p>
        <p>{draft.availability}</p>
        <button type="button" onClick={() => onEdit(2)}>
          Edit
        </button>
      </section>
    </div>
  );
}
