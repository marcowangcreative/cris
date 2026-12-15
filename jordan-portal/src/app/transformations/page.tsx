import Link from "next/link";
import { Photo } from "@/components/collage";
import { SiteFrame } from "@/components/site-frame";
import { Placeholder } from "@/components/ui";
import { publicCopy } from "@/lib/content";
import { RULES } from "@/lib/rules";

export const metadata = { title: "Private Transformations" };

export default function TransformationsPage() {
  const steps = [
    `New clients apply. There is no public calendar. ${RULES.acceptingNote}.`,
    `Jordan replies within ${RULES.responseHours} hours with ${RULES.slotsOfferedMin} or ${RULES.slotsOfferedMax} times. The offer expires in ${RULES.offerExpiryHours} hours.`,
    `A ${publicCopy.deposit} deposit holds the time. It applies toward the total. The minimum is ${publicCopy.minimum}.`,
    `Cancel inside ${RULES.cancellationWindowHours} hours and the deposit is not returned. That window is a starting rule, not a finished policy.`,
    `Returning clients use a private rebooking link and skip the application.`,
    `The balance is collected in Boulevard at the end. The deposit is recorded there as an external payment, not as a discount.`,
  ];
  return (
    <SiteFrame>
      <article className="mx-auto w-full max-w-6xl px-6 py-8">
        <div className="grid items-end md:grid-cols-2">
          <div className="px-0 py-10 md:py-16 md:pr-12">
            <h1 className="text-[32px] leading-[1.15] tracking-[0.08em] md:text-[48px] md:tracking-[0.1em]">
              Private Transformations
            </h1>
            <p className="mt-6 max-w-md text-[14px] leading-[20px]">
              The minimum investment is {publicCopy.minimum}. That covers cut, color,
              and a finished style within the scope you approve. One client each day,
              starting at 10:00 a.m.
            </p>
          </div>
          <Photo name="salon" className="aspect-[4/5] md:aspect-auto md:min-h-[560px]" />
        </div>

        {/* Placeholder pair. These two frames are unrelated stock, not one client. Swap for Jordan's own before and after. */}
        <section className="mt-16 grid grid-cols-1 gap-px bg-[#e5e7eb] sm:grid-cols-2">
          <div className="bg-white">
            <Photo name="before" sizes="(min-width: 640px) 36rem, 100vw" />
            <div className="px-4 py-4">
              <p className="text-[12px] uppercase tracking-[0.05em] text-[#6a6a6a]">Color</p>
              <p className="mt-1 text-[12px] uppercase tracking-[0.05em]">Before</p>
            </div>
          </div>
          <div className="bg-white">
            <Photo name="after" sizes="(min-width: 640px) 36rem, 100vw" />
            <div className="px-4 py-4">
              <p className="text-[12px] uppercase tracking-[0.05em] text-[#6a6a6a]">Color</p>
              <p className="mt-1 text-[12px] uppercase tracking-[0.05em]">After</p>
            </div>
          </div>
        </section>

        <ol className="mt-16 border-t border-line">
          {steps.map((step, index) => (
            <li key={step} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-line py-6">
              <span className="text-[0.62rem] uppercase tracking-[0.18em] text-stone">0{index + 1}</span>
              <p className="text-sm font-light leading-6 text-ink-soft">{step}</p>
            </li>
          ))}
        </ol>

        <div className="mt-12 max-w-3xl">
          <Placeholder>{publicCopy.bookingTerms}</Placeholder>
        </div>
        <div className="mt-10">
          <Link href="/book" className="btn">
            Apply for a time
          </Link>
        </div>
      </article>
    </SiteFrame>
  );
}
