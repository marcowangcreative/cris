"use server";

import { redirect } from "next/navigation";
import { bookingProvider } from "@/lib/booking/provider";
import {
  applyDeskAction,
  createApplication,
  createOffer,
  holdOfferSlot,
  reserveHeldOffer,
  saveTemplate,
} from "@/lib/domain/applications";
import { DomainError } from "@/lib/domain/errors";
import { updateDemoDb } from "@/lib/demo/store";
import { getConfig } from "@/lib/rules";
import type { DeskAction } from "@/lib/types";
import { requireAdmin } from "./session";

function assertDemo(): void {
  if (!getConfig().demoMode) {
    throw new DomainError("Live mode is disabled in this public MVP.");
  }
}

function fileName(value: FormDataEntryValue | null): string {
  if (value instanceof File && value.size > 0) return value.name;
  return "";
}

export async function submitApplication(formData: FormData): Promise<void> {
  assertDemo();
  let id = "";
  let message = "";
  try {
    id = await updateDemoDb(
      (db) =>
        createApplication(
          db,
          {
            fullName: String(formData.get("fullName") ?? ""),
            email: String(formData.get("email") ?? ""),
            phone: String(formData.get("phone") ?? ""),
            services: formData.getAll("services").map(String),
            cutLength: String(formData.get("cutLength") ?? ""),
            cutShape: String(formData.get("cutShape") ?? ""),
            cutStyling: String(formData.get("cutStyling") ?? ""),
            currentHair: String(formData.get("currentHair") ?? ""),
            availability: String(formData.get("availability") ?? ""),
            investment: String(formData.get("investment") ?? ""),
            hairPhotoName: fileName(formData.get("hairPhoto")),
            inspirationPhotoName: fileName(formData.get("inspirationPhoto")),
          },
          new Date().toISOString(),
        ).id,
    );
  } catch (error) {
    message = error instanceof Error ? error.message : "Could not save the application.";
  }
  if (message || !id) {
    redirect(`/book?error=${encodeURIComponent(message || "Could not save the application.")}`);
  }
  redirect(`/book/received?id=${id}`);
}

export async function saveDeskTemplate(formData: FormData): Promise<void> {
  await requireAdmin();
  assertDemo();
  const action = String(formData.get("action") ?? "") as DeskAction;
  await updateDemoDb((db) => saveTemplate(db, action, String(formData.get("body") ?? "")));
  redirect("/desk");
}

export async function runDeskAction(formData: FormData): Promise<void> {
  await requireAdmin();
  assertDemo();
  const id = String(formData.get("applicationId") ?? "");
  const action = String(formData.get("deskAction") ?? "") as DeskAction;
  const now = new Date();
  try {
    if (action === "offer") {
      const slots = String(formData.get("slots") ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      await updateDemoDb((db) => {
        applyDeskAction(db, id, "offer", String(formData.get("body") ?? ""), now.toISOString());
        createOffer(
          db,
          id,
          {
            recommendation: String(formData.get("recommendation") ?? "A full day in the studio."),
            priceLowCents: Math.round(Number(formData.get("priceLow") ?? 950) * 100),
            priceHighCents: Math.round(Number(formData.get("priceHigh") ?? 1150) * 100),
            durationHours: Number(formData.get("durationHours") ?? 4),
            slots,
          },
          now,
        );
      });
    } else {
      await updateDemoDb((db) =>
        applyDeskAction(
          db,
          id,
          action,
          String(formData.get("body") ?? ""),
          now.toISOString(),
        ),
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the application.";
    redirect(`/desk?error=${encodeURIComponent(message)}`);
  }
  redirect("/desk");
}

export async function reserveOffer(formData: FormData): Promise<void> {
  assertDemo();
  const token = String(formData.get("token") ?? "");
  const slotId = String(formData.get("slotId") ?? "");
  const now = new Date();
  const provider = bookingProvider();
  try {
    await updateDemoDb(async (db) => {
      await holdOfferSlot(db, token, slotId, now, provider);
      await reserveHeldOffer(db, token, now, provider);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reserve.";
    redirect(`/offer/${token}?error=${encodeURIComponent(message)}`);
  }
  redirect(`/offer/${token}?reserved=1`);
}
