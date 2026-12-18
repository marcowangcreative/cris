import { BridalInquiry } from "@/components/front/bridal-inquiry";
import { frontCopy } from "@/components/front/copy";
import { FrontFrame } from "@/components/front/frame";
import { formatUsd } from "@/lib/format";
import { publicCopy } from "@/lib/content";
import {
  WEDDING_ADDONS,
  WEDDING_INCLUSIONS_CONFIRMED,
  WEDDING_PACKAGES,
  weddingPaymentVoice,
} from "@/lib/rules";

export const metadata = { title: "Weddings" };

export default async function WeddingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const query = await searchParams;
  const payment = weddingPaymentVoice();
  return (
    <FrontFrame>
      <article className="bridal">
        <nav className="bridal-nav" aria-label="Studio">
          <a href="/">Jordan Wang</a>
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
          </section>
        ))}
        <section className="bridal-option">
          <h2>What is included</h2>
          <p>{frontCopy.weddingInclusions}</p>
          {WEDDING_INCLUSIONS_CONFIRMED
            ? null
            : WEDDING_PACKAGES.map((item) => (
                <div key={item.id}>
                  <p>{item.name}</p>
                  <ul>
                    {item.includes.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
        </section>
        {WEDDING_ADDONS.length > 0 ? (
          <section className="bridal-option">
            <h2>Add-ons</h2>
            <ul>
              {WEDDING_ADDONS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ) : null}
        {query.error ? <p className="front-error">{query.error}</p> : null}
        <BridalInquiry />
      </article>
    </FrontFrame>
  );
}
