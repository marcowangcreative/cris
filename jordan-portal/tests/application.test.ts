import { describe, expect, it } from "vitest";
import {
  createApplication,
  createOffer,
  holdOfferSlot,
  refreshOffer,
} from "@/lib/domain/applications";
import { bookingProvider, calendlyBookingProvider, boulevardBookingProvider } from "@/lib/booking/provider";
import { depositForTotal, minimumDepositCents, RULES } from "@/lib/rules";
import { cloneSeed } from "./helpers";

describe("deposit config", () => {
  it("defaults to 25% of the total and can be a flat amount", () => {
    expect(RULES.transformationMinimumCents).toBe(70_000);
    expect(RULES.deposit).toEqual({ mode: "percent", percent: 25 });
    expect(minimumDepositCents()).toBe(17_500);
    expect(depositForTotal(120_000)).toBe(30_000);
    expect(depositForTotal(95_000, { mode: "flat", cents: 20_000 })).toBe(20_000);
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
        service: "extensions",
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
    expect(boulevard.reason).toMatch(/open question/i);
  });
});
