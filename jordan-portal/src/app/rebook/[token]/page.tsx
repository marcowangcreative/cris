import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import { FrontFrame } from "@/components/front/frame";
import { mockAvailability } from "@/lib/booking/mock-adapter";
import { readDemoDb } from "@/lib/demo/store";

export const metadata = { title: "Rebook" };

export default async function RebookPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = readDemoDb();
  const link = db.rebook_links.find((item) => item.token === token);
  if (!link) notFound();
  const client = db.clients.find((item) => item.id === link.client_id);
  const days = mockAvailability(db, DateTime.now()).filter((day) => day.status === "open");
  return (
    <FrontFrame>
      <article className="front-main">
        <h1>{client?.full_name ?? "Welcome back"}</h1>
        <p>This link is only for you. It skips the application.</p>
        <ul className="front-list">
          {days.map((day) => (
            <li key={day.date}>
              <span />
              <span>
                {DateTime.fromISO(day.date).toFormat("cccc, LLLL d")} · {day.times[0]} Central
              </span>
            </li>
          ))}
        </ul>
        <p>Choosing a day here does not charge a deposit. The live calendar is not connected.</p>
      </article>
    </FrontFrame>
  );
}
