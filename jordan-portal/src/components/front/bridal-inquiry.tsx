import { frontCopy } from "@/components/front/copy";
import { submitBridalInquiry } from "@/server/actions";
import { WEDDING_PACKAGES } from "@/lib/rules";

export function BridalInquiry() {
  return (
    <form action={submitBridalInquiry}>
      <fieldset>
        <legend>Which option</legend>
        {WEDDING_PACKAGES.map((item) => (
          <label className="bridal-choice" key={item.id}>
            <input type="radio" name="packageId" value={item.id} required />
            {item.name}
          </label>
        ))}
      </fieldset>
      <label>
        Name
        <input name="fullName" required autoComplete="name" />
      </label>
      <label>
        Email
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Phone
        <input name="phone" type="tel" required autoComplete="tel" />
      </label>
      <label>
        Wedding date
        <input name="weddingDate" type="date" required />
      </label>
      <fieldset>
        <legend>Is the date confirmed?</legend>
        <label className="bridal-choice">
          <input type="radio" name="dateConfirmed" value="yes" required />
          Yes
        </label>
        <label className="bridal-choice">
          <input type="radio" name="dateConfirmed" value="no" required />
          Not yet
        </label>
      </fieldset>
      <label>
        Anything else
        <textarea name="note" rows={4} />
      </label>
      <button type="submit">{frontCopy.weddingInquire}</button>
      <p>This inquiry does not reserve a date, and no email is sent.</p>
    </form>
  );
}
