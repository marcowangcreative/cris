import { newId } from "@/lib/ids";
import { bookingProvider, type BookingProvider } from "@/lib/booking/provider";
import { depositForTotal, RULES } from "@/lib/rules";
import type {
  ApplicationService,
  ApplicationStatus,
  AppointmentOffer,
  Database,
  DeskAction,
  InvestmentBand,
  MessageTemplate,
  StudioApplication,
} from "@/lib/types";
import { DomainError } from "./errors";

const SERVICES: ApplicationService[] = [
  "transformational_cut",
  "dimensional_color",
  "blonding",
  "extensions",
  "color_correction",
  "wedding",
  "advice",
];
const BANDS: InvestmentBand[] = [
  "700_1000",
  "1000_1500",
  "1500_2500",
  "2500_plus",
  "open",
];

export const SERVICE_LABEL: Record<ApplicationService, string> = {
  transformational_cut: "Transformational cut",
  dimensional_color: "Dimensional color",
  blonding: "Blonding",
  extensions: "Extensions",
  color_correction: "Color correction",
  wedding: "Wedding",
  advice: "Jordan's advice",
};

export const BAND_LABEL: Record<InvestmentBand, string> = {
  "700_1000": "$700–$1,000",
  "1000_1500": "$1,000–$1,500",
  "1500_2500": "$1,500–$2,500",
  "2500_plus": "$2,500+",
  open: "Open to Jordan's recommendation, starting at $700",
};

const ACTION_STATUS: Record<DeskAction, ApplicationStatus> = {
  offer: "offered",
  more_info: "more_info",
  waitlist: "waitlist",
  decline: "declined",
};

export function defaultTemplates(): MessageTemplate[] {
  return [
    {
      action: "offer",
      body: "I have two or three times for you. The offer expires in 24 hours.",
    },
    {
      action: "more_info",
      body: "I need a clearer photo of your hair before I can offer a time.",
    },
    {
      action: "waitlist",
      body: "I don't have a day in this window. I can add you to the waitlist.",
    },
    {
      action: "decline",
      body: "I can't take this appointment. Thank you for writing.",
    },
  ];
}

export function createApplication(
  db: Database,
  input: {
    fullName: string;
    email: string;
    phone: string;
    services: string[];
    cutLength?: string;
    cutShape?: string;
    cutStyling?: string;
    currentHair: string;
    availability: string;
    investment?: string;
    hairPhotoName?: string;
    inspirationPhotoName?: string;
  },
  nowIso: string,
): StudioApplication {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const currentHair = input.currentHair.trim();
  const availability = input.availability.trim();
  if (!fullName || !email.includes("@") || !phone || !currentHair || !availability) {
    throw new DomainError("Name, email, phone, current hair, and availability are required.");
  }
  const services = [...new Set(input.services)].filter((item): item is ApplicationService =>
    SERVICES.includes(item as ApplicationService),
  );
  if (services.length === 0) {
    throw new DomainError("Choose at least one service.");
  }
  if (services.includes("transformational_cut")) {
    if (!input.cutLength?.trim() || !input.cutShape?.trim() || !input.cutStyling?.trim()) {
      throw new DomainError("A cut needs length, shape, and how you style it.");
    }
  }
  const investment = (input.investment || "open") as InvestmentBand;
  if (!BANDS.includes(investment)) {
    throw new DomainError("Choose an investment range.");
  }
  const application: StudioApplication = {
    id: newId(),
    full_name: fullName,
    email,
    phone,
    services,
    cut_length: input.cutLength?.trim() || "",
    cut_shape: input.cutShape?.trim() || "",
    cut_styling: input.cutStyling?.trim() || "",
    current_hair: currentHair,
    availability,
    investment,
    hair_photo_name: input.hairPhotoName?.trim() || "",
    inspiration_photo_name: input.inspirationPhotoName?.trim() || "",
    status: "new",
    last_message: "",
    created_at: nowIso,
  };
  db.applications.push(application);
  return application;
}

export function templateFor(db: Database, action: DeskAction): MessageTemplate {
  return (
    db.message_templates.find((item) => item.action === action) ??
    defaultTemplates().find((item) => item.action === action)!
  );
}

export function saveTemplate(db: Database, action: DeskAction, body: string): void {
  const next = body.trim();
  if (!next) throw new DomainError("The message cannot be empty.");
  const found = db.message_templates.find((item) => item.action === action);
  if (found) found.body = next;
  else db.message_templates.push({ action, body: next });
}

export function createOffer(
  db: Database,
  applicationId: string,
  input: {
    recommendation: string;
    priceLowCents: number;
    priceHighCents: number;
    durationHours: number;
    slots: string[];
  },
  now: Date,
): AppointmentOffer {
  const application = db.applications.find((item) => item.id === applicationId);
  if (!application) throw new DomainError("Application not found.");
  const recommendation = input.recommendation.trim();
  if (!recommendation) throw new DomainError("Write a recommendation.");
  if (
    !Number.isInteger(input.priceLowCents) ||
    !Number.isInteger(input.priceHighCents) ||
    input.priceLowCents < RULES.transformationMinimumCents ||
    input.priceHighCents < input.priceLowCents
  ) {
    throw new DomainError("The estimate has to start at the $700 minimum.");
  }
  const unique = [...new Set(input.slots.map((slot) => slot.trim()).filter(Boolean))];
  if (unique.length < RULES.slotsOfferedMin || unique.length > RULES.slotsOfferedMax) {
    throw new DomainError("Offer two or three times.");
  }
  const expires = new Date(now.getTime() + RULES.offerExpiryHours * 60 * 60 * 1000);
  const offer: AppointmentOffer = {
    id: newId(),
    application_id: application.id,
    token: newId(),
    recommendation,
    price_low_cents: input.priceLowCents,
    price_high_cents: input.priceHighCents,
    duration_hours: input.durationHours,
    slots: unique.map((starts_at) => ({ id: newId(), starts_at })),
    expires_at: expires.toISOString(),
    held_slot_id: null,
    hold_expires_at: null,
    status: "open",
    created_at: now.toISOString(),
  };
  db.offers.push(offer);
  application.status = "offered";
  application.last_message = templateFor(db, "offer").body;
  return offer;
}

export function refreshOffer(offer: AppointmentOffer, now: Date): AppointmentOffer {
  if (offer.status === "reserved") return offer;
  const expired = new Date(offer.expires_at).getTime() <= now.getTime();
  const holdGone =
    offer.hold_expires_at != null &&
    new Date(offer.hold_expires_at).getTime() <= now.getTime();
  if (expired) {
    offer.status = "expired";
    offer.held_slot_id = null;
    offer.hold_expires_at = null;
  } else if (holdGone) {
    offer.status = "open";
    offer.held_slot_id = null;
    offer.hold_expires_at = null;
  }
  return offer;
}

export async function holdOfferSlot(
  db: Database,
  token: string,
  slotId: string,
  now: Date,
  provider: BookingProvider = bookingProvider(),
): Promise<{ offer: AppointmentOffer; depositCents: number }> {
  const offer = db.offers.find((item) => item.token === token);
  if (!offer) throw new DomainError("That offer does not exist.");
  refreshOffer(offer, now);
  if (offer.status === "expired" || offer.status === "reserved") {
    throw new DomainError("This offer is no longer open.");
  }
  const slot = offer.slots.find((item) => item.id === slotId);
  if (!slot) throw new DomainError("Choose one of the offered times.");
  const check = await provider.recheck(slot.starts_at, now);
  if (!check.open) throw new DomainError(check.reason);
  const hold = await provider.hold(slotId, new Date(offer.expires_at));
  offer.held_slot_id = slot.id;
  offer.hold_expires_at = hold.expiresAt;
  offer.status = "held";
  return { offer, depositCents: depositForTotal(offer.price_low_cents) };
}

export async function reserveHeldOffer(
  db: Database,
  token: string,
  now: Date,
  provider: BookingProvider = bookingProvider(),
): Promise<{ depositCents: number; reference: string }> {
  const offer = db.offers.find((item) => item.token === token);
  if (!offer || !offer.held_slot_id) {
    throw new DomainError("Choose a time before reserving.");
  }
  refreshOffer(offer, now);
  if (offer.status !== "held" || offer.held_slot_id == null) {
    throw new DomainError("That hold expired. Choose the time again.");
  }
  const slot = offer.slots.find((item) => item.id === offer.held_slot_id);
  if (!slot) throw new DomainError("That time is no longer on the offer.");
  const check = await provider.recheck(slot.starts_at, now);
  if (!check.open) throw new DomainError(check.reason);
  const depositCents = depositForTotal(offer.price_low_cents);
  const application = db.applications.find((item) => item.id === offer.application_id);
  const payment = await provider.startDeposit({
    holdId: `hold_${slot.id}`,
    amountCents: depositCents,
    email: application?.email ?? "",
  });
  offer.status = "reserved";
  if (application) application.status = "deposit_pending";
  return { depositCents, reference: payment.reference };
}

export function applyDeskAction(
  db: Database,
  applicationId: string,
  action: DeskAction,
  message: string,
  nowIso: string,
): void {
  const application = db.applications.find((item) => item.id === applicationId);
  if (!application) throw new DomainError("Application not found.");
  const body = message.trim();
  if (!body) throw new DomainError("The message cannot be empty.");
  application.status = ACTION_STATUS[action];
  application.last_message = body;
  saveTemplate(db, action, body);
  void nowIso;
}
