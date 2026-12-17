import { frontCopy } from "@/components/front/copy";
import { formatUsd } from "@/lib/format";
import {
  DAY_TIERS,
  EXTENSIONS,
  RULES,
  WEDDING_PACKAGES,
  depositOnCancel,
} from "@/lib/rules";

const ratePhotos = [
  "/images/after-1600.webp",
  "/images/waves-1600.webp",
  "/images/blonde-1600.webp",
];

export function Hero({ onBook }: { onBook: () => void }) {
  return (
    <section className="hero">
      {/* Placeholder portrait. Swap for a photograph of Jordan. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/hero-1600.webp" alt="Portrait of long dark hair" />
      <nav className="hero-nav" aria-label="Studio">
        <a href="#rates">{frontCopy.nav.rates}</a>
        <a href="#day">{frontCopy.nav.day}</a>
        <button type="button" onClick={onBook}>
          {frontCopy.nav.book}
        </button>
      </nav>
      <div className="hero-lockup">
        <h1 className="wordmark">{frontCopy.wordmark}</h1>
        <p className="tagline">{frontCopy.tagline}</p>
      </div>
    </section>
  );
}

/** Slot for a note from Jordan. Pass `note` when a direction brings its own intro. */
export function PersonalIntro({
  title = frontCopy.intro.title,
  note = frontCopy.intro.note,
}: {
  title?: string;
  note?: string;
}) {
  return (
    <section className="day" id="day">
      <h2>{title}</h2>
      <p>
        {note} {RULES.acceptingNote}.
      </p>
    </section>
  );
}

export function Rates() {
  return (
    <section className="rates" id="rates" aria-label="Rates">
      {DAY_TIERS.map((tier, index) => (
        <a className="rate" href="/book" key={tier.id}>
          <strong>{formatUsd(tier.cents)}</strong>
          <span>
            {tier.hours}. Deposit {formatUsd(tier.depositCents)}.
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ratePhotos[index] ?? ratePhotos[0]} alt="" />
        </a>
      ))}
    </section>
  );
}

export function Stories() {
  return (
    <section className="story">
      <h2>{frontCopy.extensionsTitle}</h2>
      <p>
        K-tips from {formatUsd(EXTENSIONS.kTipsFromCents)}. A full head is{" "}
        {formatUsd(EXTENSIONS.fullHeadCents)}.
      </p>
      <p>
        The extension consult is a separate {formatUsd(EXTENSIONS.consultDepositCents)} deposit.
        It is not returned, and it is credited toward the booking deposit.
      </p>
      <h2>{frontCopy.weddingsTitle}</h2>
      {WEDDING_PACKAGES.map((item) => (
        <p key={item.name}>
          {item.name}, {formatUsd(item.cents)}. Deposit {formatUsd(item.depositCents)}.
        </p>
      ))}
      <p>{frontCopy.noBridalParty}</p>
      <h2>{frontCopy.atHomeTitle}</h2>
      <p>{frontCopy.atHome}</p>
    </section>
  );
}

export function StudioFooter() {
  const disposition = depositOnCancel();
  return (
    <footer className="foot">
      <p>
        {RULES.studioAddress}. {RULES.neighborhood}.
      </p>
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
      <p>{frontCopy.demo}</p>
    </footer>
  );
}
