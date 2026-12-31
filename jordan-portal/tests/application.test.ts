import { describe, expect, it } from "vitest";
import {
  createApplication,
  createOffer,
  holdOfferSlot,
  refreshOffer,
} from "@/lib/domain/applications";
import { bookingProvider, calendlyBookingProvider, boulevardBookingProvider } from "@/lib/booking/provider";
import {
  bookingDepositAfterConsult,
  depositForTotal,
  depositOnCancel,
  depositVoice,
  HOURLY_OVERAGE_CENTS,
  minimumDepositCents,
  RULES,
  SESSIONS,
  sixToSevenHourCents,
  WEDDING_ADDONS,
  WEDDING_INCLUSIONS_CONFIRMED,
  WEDDING_PACKAGES,
  WEDDINGS_CONFIRMED,
  weddingPaymentVoice,
} from "@/lib/rules";
import { cloneSeed } from "./helpers";

describe("deposit config", () => {
  it("charges half of each published tier and credits an extension consult", () => {
    expect(RULES.deposit).toEqual({ mode: "percent", percent: 50 });
    expect(SESSIONS.map((session) => session.cents)).toEqual([70_000, 140_000, 230_000, 340_000]);
    expect(SESSIONS.map((session) => session.name)).toContain("The Edit");
    expect(SESSIONS.find((session) => session.id === "edit")?.note).toMatch(/subtle density/i);
    expect(JSON.stringify(SESSIONS)).not.toMatch(/hour|pack limit|Subtle density only/i);
    expect(SESSIONS.every((session) => session.depositCents === depositForTotal(session.cents))).toBe(
      true,
    );
    expect(depositVoice()).toMatch(/half/);
    expect(WEDDINGS_CONFIRMED).toBe(true);
    expect(WEDDING_INCLUSIONS_CONFIRMED).toBe(true);
    expect(weddingPaymentVoice()).toMatch(/Half is due at booking/);
    expect(WEDDING_PACKAGES.map((item) => item.name)).toEqual([
      "The Bridal Experience",
      "The Wedding Preparation",
      "The Signature Bride",
    ]);
    expect(WEDDING_PACKAGES.map((item) => item.cents)).toEqual([130_000, 225_000, 340_000]);
    expect(WEDDING_PACKAGES[1]?.includes).toContain("A full color refresh timed for the wedding");
    expect(WEDDING_PACKAGES[2]?.includes).toContain("Hair and makeup trial");
    expect(WEDDING_ADDONS.map((item) => item.cents)).toEqual([90_000, 28_500, 17_500]);
    expect(HOURLY_OVERAGE_CENTS).toBeNull();
    expect(minimumDepositCents()).toBe(35_000);
    expect(depositForTotal(110_000)).toBe(55_000);
    expect(bookingDepositAfterConsult(55_000, 20_000)).toBe(35_000);
    expect(sixToSevenHourCents()).toBeNull();
    expect(depositOnCancel()).toBe("undecided");
  });
});

describe("applications", () => {
  it("stores a new application without calling it a waitlist", () => {
    const db = cloneSeed();
    const application = createApplication(
      db,
      {
        fullName: "Riley Cho",
        email: "riley.cho@example.com",
        phone: "(713) 555-0101",
        services: ["extensions"],
        currentHair: "Fine, previously highlighted.",
        availability: "Thursday mornings",
        investment: "open",
      },
      "2026-12-15T18:00:00.000Z",
    );
    expect(application.status).toBe("new");
    expect(db.applications.some((item) => item.id === application.id)).toBe(true);
  });

  it("holds a slot on an offer and refuses it after 24 hours", async () => {
    const db = cloneSeed();
    const application = db.applications[0];
    if (!application) throw new Error("missing seed application");
    const now = new Date("2026-12-15T18:00:00.000Z");
    const offer = createOffer(
      db,
      application.id,
      {
        recommendation: "Gloss and cut.",
        priceLowCents: 95_000,
        priceHighCents: 115_000,
        durationHours: 4,
        slots: ["2027-02-03T16:00:00.000Z", "2027-02-10T16:00:00.000Z"],
      },
      now,
    );
    expect(application.status).toBe("offered");
    const held = await holdOfferSlot(db, offer.token, offer.slots[0].id, now);
    expect(held.offer.status).toBe("held");
    expect(held.depositCents).toBe(depositForTotal(95_000));
    offer.expires_at = "2026-12-15T17:00:00.000Z";
    refreshOffer(offer, now);
    expect(offer.status).toBe("expired");
    await expect(holdOfferSlot(db, offer.token, offer.slots[1].id, now)).rejects.toThrow(
      /no longer open/i,
    );
  });
});

describe("booking providers", () => {
  it("keeps Calendly and Boulevard disconnected in the demo", async () => {
    expect(bookingProvider("mock").name).toBe("mock");
    expect(calendlyBookingProvider.connected).toBe(false);
    expect(boulevardBookingProvider.connected).toBe(false);
    const calendly = await calendlyBookingProvider.recheck("2027-02-03T16:00:00.000Z", new Date());
    const boulevard = await boulevardBookingProvider.recheck("2027-02-03T16:00:00.000Z", new Date());
    expect(calendly.open).toBe(false);
    expect(boulevard.reason).toMatch(/not the client booking path/i);
  });
});
