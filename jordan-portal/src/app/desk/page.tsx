import { redirect } from "next/navigation";
import { FrontFrame } from "@/components/front/frame";
import { BAND_LABEL, SERVICE_LABEL } from "@/lib/domain/applications";
import { readDemoDb } from "@/lib/demo/store";
import { runDeskAction } from "@/server/application-actions";
import { getActor } from "@/server/session";

export const metadata = { title: "Desk" };

const slots = [
  "2027-02-03T16:00:00.000Z",
  "2027-02-10T16:00:00.000Z",
  "2027-02-17T16:00:00.000Z",
].join("\n");

export default async function DeskPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const actor = await getActor();
  if (!actor || actor.role !== "admin") redirect("/login");
  const query = await searchParams;
  const db = readDemoDb();
  return (
    <FrontFrame>
      <article className="front-main">
        <h1>Applications</h1>
        {query.error ? <p className="front-error">{query.error}</p> : null}
        <ul className="front-list">
          {db.applications.map((application) => (
            <li key={application.id}>
              <span />
              <div>
                <p>
                  {application.full_name} · {SERVICE_LABEL[application.service]} ·{" "}
                  {BAND_LABEL[application.investment]}
                </p>
                <p>{application.status.replaceAll("_", " ")}</p>
                <p>{application.current_hair}</p>
                {(
                  [
                    ["offer", "Offer times"],
                    ["more_info", "Ask for more"],
                    ["waitlist", "Waitlist"],
                    ["refer", "Refer to Flowe"],
                    ["decline", "Decline"],
                  ] as const
                ).map(([action, label]) => (
                  <form action={runDeskAction} key={action}>
                    <input type="hidden" name="applicationId" value={application.id} />
                    <input type="hidden" name="deskAction" value={action} />
                    <label>
                      {label}
                      <textarea
                        name="body"
                        rows={2}
                        defaultValue={
                          db.message_templates.find((item) => item.action === action)?.body
                        }
                      />
                    </label>
                    {action === "offer" ? (
                      <>
                        <label>
                          Recommendation
                          <textarea
                            name="recommendation"
                            rows={2}
                            defaultValue="A gloss and a cut, about four hours."
                          />
                        </label>
                        <label>
                          Low dollars
                          <input name="priceLow" defaultValue="950" />
                        </label>
                        <label>
                          High dollars
                          <input name="priceHigh" defaultValue="1150" />
                        </label>
                        <label>
                          Hours
                          <input name="durationHours" defaultValue="4" />
                        </label>
                        <label>
                          Times, one per line
                          <textarea name="slots" rows={3} defaultValue={slots} />
                        </label>
                      </>
                    ) : null}
                    {action === "refer" ? (
                      <label>
                        Flowe stylist
                        <input name="stylistName" defaultValue="Another Flowe stylist" />
                      </label>
                    ) : null}
                    <button type="submit">{label}</button>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </article>
    </FrontFrame>
  );
}
