/**
 * Copy and section order for the front door.
 * Session prices stay in src/lib/rules.ts. This file is the voice and the order.
 */
export const frontSectionOrder = ["hero", "intro", "rates", "stories", "footer"] as const;

export type FrontSectionId = (typeof frontSectionOrder)[number];

export const applicationInterests = [
  ["transformational_cut", "A cut"],
  ["dimensional_color", "Color"],
  ["blonding", "Blonding"],
  ["extensions", "Extensions"],
  ["color_correction", "Color correction"],
  ["advice", "Your advice"],
] as const;

export const frontCopy = {
  wordmark: "JORDAN WANG",
  tagline: "Houston, Texas & worldwide",
  nav: { sessions: "Sessions", day: "A day", weddings: "Weddings", book: "Book" },
  intro: {
    title: "One guest a day",
    note: "I see one guest a day. We start in the morning in Oak Forest, and I stay until the hair is finished. You tell me what you want changed. I choose the session.",
  },
  consultation:
    "There is no consultation fee. Your application is how I see the hair. I write back with the session and a time.",
  cancellationLead: "The day is yours alone. Give me",
  weddingsPointer: "Weddings are a separate inquiry.",
  atHomeTitle: "At home",
  atHome:
    "Color kits for regulars are made to order and picked up on Wednesday. The price is not set.",
  demo: "Demo studio. Fictional clients. No live payments or email.",
  inquiryTitle: "Request a private appointment",
  inquirySteps: [
    "What would you like to change?",
    "Your hair today",
    "Let's plan your visit",
  ],
  reviewTitle: "Review your request",
  weddingInclusions:
    "What each package includes is a placeholder. It is waiting on Jordan's Weddings at FLOWE copy, and it is not final.",
  weddingInquire: "Inquire",
} as const;
