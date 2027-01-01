import { FrontFrame } from "@/components/front/frame";
import { readDemoDb } from "@/lib/demo/store";

export const metadata = { title: "Application received" };

export default async function ApplicationReceived({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const query = await searchParams;
  const application = readDemoDb().applications.find((item) => item.id === query.id);
  return (
    <FrontFrame>
      <article className="front-main">
        <h1>You&apos;re on my list… I&apos;ll reply within 24 hours. – Jordan</h1>
        {application ? <p>{application.email}</p> : null}
        <p>No message was sent. This demo only stores the application.</p>
      </article>
    </FrontFrame>
  );
}
