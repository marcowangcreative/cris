import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { sessionSecret, studioPassword } from "./env.ts";

const COOKIE = "flowe_studio_session";

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("hex");
}

export function passwordConfigured(): boolean {
  return studioPassword().length > 0;
}

export function checkPassword(candidate: string): boolean {
  const expected = studioPassword();
  if (!expected) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(Buffer.from(sign(candidate)), Buffer.from(sign(expected)));
    return false;
  }
  return timingSafeEqual(a, b);
}

export function issueSession(res: Response): void {
  const token = sign("ok");
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 1000 * 60 * 60 * 24 * 14,
  });
}

export function clearSession(res: Response): void {
  res.clearCookie(COOKIE, { path: "/" });
}

export function isAuthenticated(req: Request): boolean {
  const token = req.cookies?.[COOKIE];
  if (!token || typeof token !== "string") return false;
  const expected = sign("ok");
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!passwordConfigured()) {
    res.status(503).json({
      error: "STUDIO_PASSWORD is not set. Copy .env.example to .env and choose a team password.",
    });
    return;
  }
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }
  next();
}
