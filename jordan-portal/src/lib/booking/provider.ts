/**
 * Slot holds and deposits sit behind this interface.
 * Demo mode uses the mock. Calendly+Stripe and Boulevard are stubs:
 * Boulevard's API is not confirmed to offer, hold, and charge a specific slot,
 * so live offers stay manual until that is known.
 */

export interface SlotCheck {
  open: boolean;
  reason: string;
}

export interface SlotHold {
  id: string;
  slotId: string;
  expiresAt: string;
}

export interface DepositStart {
  mode: "demo" | "redirect";
  reference: string;
  url: string | null;
}

export interface BookingProvider {
  name: "mock" | "calendly" | "boulevard";
  /** True only when this process should call a live vendor. Demo never does. */
  connected: boolean;
  recheck(startsAt: string, now: Date): Promise<SlotCheck>;
  hold(slotId: string, until: Date): Promise<SlotHold>;
  release(holdId: string): Promise<void>;
  startDeposit(input: {
    holdId: string;
    amountCents: number;
    email: string;
  }): Promise<DepositStart>;
}

const held = new Map<string, SlotHold>();

export const mockBookingProvider: BookingProvider = {
  name: "mock",
  connected: false,
  async recheck(startsAt, now) {
    const when = new Date(startsAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= now.getTime()) {
      return { open: false, reason: "That time has passed." };
    }
    return { open: true, reason: "Sample calendar. No live vendor was called." };
  },
  async hold(slotId, until) {
    const record: SlotHold = {
      id: `hold_${slotId}`,
      slotId,
      expiresAt: until.toISOString(),
    };
    held.set(record.id, record);
    return record;
  },
  async release(holdId) {
    held.delete(holdId);
  },
  async startDeposit(input) {
    return {
      mode: "demo",
      reference: `demo_${input.holdId}`,
      url: null,
    };
  },
};

function disconnected(name: "calendly" | "boulevard", reason: string): BookingProvider {
  return {
    name,
    connected: false,
    async recheck() {
      return { open: false, reason };
    },
    async hold() {
      throw new Error(reason);
    },
    async release() {
      return undefined;
    },
    async startDeposit() {
      throw new Error(reason);
    },
  };
}

export const calendlyBookingProvider = disconnected(
  "calendly",
  "Calendly is not connected. Single-use scheduling links are unverified, and this demo does not call Calendly.",
);

export const boulevardBookingProvider = disconnected(
  "boulevard",
  "Boulevard is not connected. Whether its API can offer, hold, and charge a specific slot is still an open question, so offers stay manual.",
);

export function bookingProvider(
  name = process.env.BOOKING_PROVIDER ?? "mock",
): BookingProvider {
  if (name === "calendly") return calendlyBookingProvider;
  if (name === "boulevard") return boulevardBookingProvider;
  return mockBookingProvider;
}
