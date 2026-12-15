import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import { FrontFrame } from "@/components/front/frame";
import { refreshOffer } from "@/lib/domain/applications";
import { readDemoDb } from "@/lib/demo/store";
import { formatUsd } from "@/lib/format";
import { depositForTotal } from "@/lib/rules";
import { reserveOffer } from "@/server/application-actions";

export const metadata = { title: "Your offer" };

export default async function OfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; reserved?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const db = readDemoDb();
  const offer = db.offers.find((item) => item.token === token);
  if (!offer) notFound();
  refreshOffer(offer, new Date());
  const application = db.applications.find((item) => item.id === offer.application_id);
  const deposit = depositForTotal(offer.price_low_cents);
  return (
    <FrontFrame>
      <article className="front-main">
        <h1>{application?.full_name ?? "Your time"}</h1>
        <p>{offer.recommendation}</p>
        <p>
          {formatUsd(offer.price_low_cents)}–{formatUsd(offer.price_high_cents)},{" "}
          {offer.duration_hours} hours. The deposit is {formatUsd(deposit)}.
        </p>
        {offer.status === "expired" ? <p className="front-error">This offer has expired.</p> : null}
        {query.reserved ? (
          <p>Fake confirmation. The deposit was not charged. Calendly and Boulevard are not connected.</p>
        ) : null}
        {query.error ? <p className="front-error">{query.error}</p> : null}
        {offer.status !== "reserved" && offer.status !== "expired" ? (
          <form action={reserveOffer}>
            <input type="hidden" name="token" value={offer.token} />
            {offer.slots.map((slot) => (
              <label className="front-choice" key={slot.id}>
                <input type="radio" name="slotId" value={slot.id} required />
                {DateTime.fromISO(slot.starts_at).setZone("America/Chicago").toFormat("cccc, LLLL d, h:mm a")}{" "}
                Central
              </label>
            ))}
            <p>
              <button type="submit">Reserve appointment</button>
            </p>
          </form>
        ) : null}
      </article>
    </FrontFrame>
  );
}
