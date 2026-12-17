/**
 * Copy and section order for the / and /book front door.
 *
 * Marco has not chosen among three private directions:
 * 01 a personal note beside the portrait, 02 teal rates with a photo on hover,
 * 03 a lookbook scroll through appointments, extensions, weddings, and kits.
 * The suggestion on the table is 03 plus the intro from 01.
 * Swap `frontSectionOrder` and `frontCopy.intro` when he picks. Rates stay in src/lib/rules.ts.
 */
export const frontSectionOrder = ["hero", "intro", "rates", "stories", "footer"] as const;

export type FrontSectionId = (typeof frontSectionOrder)[number];

export const frontCopy = {
  wordmark: "JORDAN WANG",
  tagline: "Houston, Texas & worldwide",
  nav: { rates: "Rates", day: "A day", book: "Book" },
  intro: {
    title: "A Day with Jordan",
    note: "I keep the day for one person. We start in the morning in Oak Forest and I stay until the hair is finished.",
  },
  extensionsTitle: "Extensions",
  weddingsTitle: "Weddings",
  atHomeTitle: "At home",
  atHome:
    "Color kits for regulars are made to order and picked up on Wednesday. The price is not set.",
  noBridalParty: "There is no bridal party price.",
  demo: "Demo studio. Fictional clients. No live payments or email.",
} as const;
