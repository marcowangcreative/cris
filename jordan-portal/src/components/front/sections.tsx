import { frontCopy } from "@/components/front/copy";
import { formatUsd } from "@/lib/format";
import { SESSIONS, RULES, depositOnCancel, depositVoice } from "@/lib/rules";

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
        <a href="#rates">{frontCopy.nav.sessions}</a>
        <a href="#day">{frontCopy.nav.day}</a>
        <a href="/weddings">{frontCopy.nav.weddings}</a>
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

/** Slot for a note from Jordan. Pass `note` when her wording changes. */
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
    <section className="rates" id="rates" aria-label="Sessions">
      <p>Starting prices. I choose the session.</p>
      {SESSIONS.map((session, index) => (
        <a className="rate" href="/book" key={session.id}>
          <strong>{formatUsd(session.cents)}</strong>
          <span>
            {session.name}
            {session.note ? `. ${session.note}` : ""}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ratePhotos[index % ratePhotos.length]} alt="" />
        </a>
      ))}
    </section>
  );
}

export function Stories() {
  const disposition = depositOnCancel();
  return (
    <section className="story">
      <h2>Before the day</h2>
      <p>{frontCopy.consultation}</p>
      <p>{depositVoice()}</p>
      <p>
        {frontCopy.cancellationLead} {RULES.cancellationNoticeWeeks} weeks&apos; notice to change it.
        {disposition === "undecided"
          ? " Whether the deposit is forfeited or moved to another day is not set yet."
          : disposition === "forfeit"
            ? " The deposit is forfeited."
            : " The deposit can move to another day."}
      </p>
      <h2>Weddings</h2>
      <p>
        {frontCopy.weddingsPointer}{" "}
        <a href="/weddings">Read the bridal options.</a>
      </p>
      <h2>{frontCopy.atHomeTitle}</h2>
      <p>{frontCopy.atHome}</p>
    </section>
  );
}

export function StudioFooter() {
  return (
    <footer className="foot">
      <p>
        {RULES.studioAddress}. {RULES.neighborhood}.
      </p>
      <p>
        <a href="/book">Book</a>
        {" · "}
        <a href="/weddings">Weddings</a>
        {" · "}
        <a href="/desk">Desk</a>
      </p>
      <p>{frontCopy.demo}</p>
    </footer>
  );
}
