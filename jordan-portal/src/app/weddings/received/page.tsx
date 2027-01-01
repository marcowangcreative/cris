import { FrontFrame } from "@/components/front/frame";

export const metadata = { title: "Inquiry received" };

export default function ReceivedPage() {
  return (
    <FrontFrame>
      <article className="bridal">
        <nav className="bridal-nav" aria-label="Studio">
          <a href="/">Jordan Wang</a>
          <a href="/weddings">Weddings</a>
        </nav>
        <h1>We have your note.</h1>
        <p className="bridal-lead">
          A wedding project is open. This inquiry does not reserve a date. No email is sent.
        </p>
      </article>
    </FrontFrame>
  );
}
