import { frontCopy } from "@/components/front/copy";
import { FrontFrame } from "@/components/front/frame";
import { formatUsd } from "@/lib/format";
import { publicCopy } from "@/lib/content";
import { SITE } from "@/lib/site";
import {
  WEDDING_ADDONS,
  WEDDING_NOTES,
  WEDDING_PACKAGES,
  weddingPaymentVoice,
} from "@/lib/rules";

export const metadata = { title: "Weddings" };

export default function WeddingsPage() {
  const payment = weddingPaymentVoice();
  return (
    <FrontFrame>
      <article className="bridal" id="top">
        <nav className="bridal-nav" aria-label="Studio">
          <span className="bridal-mark">JORDAN WANG</span>
          <a href="/#rates">Sessions</a>
          <a href="/book">Book</a>
        </nav>
        <h1>Weddings</h1>
        <p className="bridal-lead">{publicCopy.weddingIntro}</p>
        {WEDDING_PACKAGES.map((item) => (
          <section className="bridal-option" key={item.id}>
            <h2>{item.name}</h2>
            <p>{formatUsd(item.cents)}</p>
            <p>{payment}</p>
            <ul>
              {item.includes.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <section className="bridal-option">
          <h2>Add-ons</h2>
          <ul>
            {WEDDING_ADDONS.map((item) => (
              <li key={item.id}>
                {item.name}, {formatUsd(item.cents)}. {item.note}
              </li>
            ))}
          </ul>
          <p>{WEDDING_NOTES.extensions}</p>
          <p>{WEDDING_NOTES.final}</p>
        </section>
        <p className="bridal-lead">
          <a className="bridal-handoff" href={SITE.weddingUrl}>
            {frontCopy.weddingInquire}
          </a>
        </p>
        <p className="bridal-lead">
          <a href="#top">Home</a>
        </p>
      </article>
    </FrontFrame>
  );
}
