"use client";

import { useState, type ReactNode } from "react";
import { BookingDrawer } from "@/components/front/booking-drawer";
import { frontCopy, frontSectionOrder, type FrontSectionId } from "@/components/front/copy";
import { Hero, PersonalIntro, Rates, Stories, StudioFooter } from "@/components/front/sections";

export function FrontDoor({
  open = false,
  error = "",
  introNote = frontCopy.intro.note,
  sectionOrder = frontSectionOrder,
}: {
  open?: boolean;
  error?: string;
  /** Replace this when a chosen direction brings Jordan's own intro. */
  introNote?: string;
  sectionOrder?: readonly FrontSectionId[];
}) {
  const [drawer, setDrawer] = useState(open || Boolean(error));
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);

  function toggle(value: string) {
    setPicked((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  const sections: Record<FrontSectionId, ReactNode> = {
    hero: <Hero onBook={() => setDrawer(true)} />,
    intro: <PersonalIntro note={introNote} />,
    rates: <Rates />,
    stories: <Stories />,
    footer: <StudioFooter />,
  };

  return (
    <>
      {sectionOrder[0] === "hero" ? sections.hero : null}
      <div className="front-drop">
        {sectionOrder
          .filter((id) => id !== "hero")
          .map((id) => (
            <div key={id}>{sections[id]}</div>
          ))}
      </div>
      <BookingDrawer
        open={drawer}
        step={step}
        picked={picked}
        error={error}
        onClose={() => setDrawer(false)}
        onBack={() => setStep((value) => value - 1)}
        onNext={() => setStep((value) => value + 1)}
        onToggle={toggle}
      />
    </>
  );
}
