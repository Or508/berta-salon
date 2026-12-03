import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { readPasswordHash, savePasswordHash } from "./store.ts";

const cookieName = "berta_desk";
const tokenHours = 12;

const failures = new Map<string, { count: number; until: number }>();

function secret(): string {
  const value = process.env.JWT_SECRET?.trim();
  if (!value || value.length < 16) {
    throw new Error("JWT_SECRET must be at least 16 characters.");
  }
  return value;
}

/** Hashes ADMIN_PASSWORD into the database when the host provides one. */
export async function prepareDeskLogin(): Promise<void> {
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < 8) {
    console.log("Berta desk: ADMIN_PASSWORD is missing or shorter than 8 characters, so the desk stays closed.");
    return;
  }
  const hash = await bcrypt.hash(password, 12);
  await savePasswordHash(hash);
  console.log("Berta desk: manager password hash is stored.");
}

function clientKey(req: Request): string {
  return req.ip || "local";
}

export async function login(req: Request, res: Response): Promise<void> {
  const key = clientKey(req);
  const blocked = failures.get(key);
  if (blocked && blocked.until > Date.now()) {
    res.status(429).json({ error: "Too many attempts. Wait a few minutes." });
    return;
  }

  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const hash = await readPasswordHash();
  const match = hash ? await bcrypt.compare(password, hash) : false;
  if (!match) {
    const next = (blocked && blocked.until <= Date.now() ? 0 : blocked?.count ?? 0) + 1;
    failures.set(key, { count: next, until: next >= 8 ? Date.now() + 15 * 60 * 1000 : 0 });
    res.status(401).json({ error: "That password does not open the desk." });
    return;
  }
  failures.delete(key);

  const token = jwt.sign({ role: "manager" }, secret(), { expiresIn: `${tokenHours}h` });
  const secure = req.secure;
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: tokenHours * 60 * 60 * 1000,
  });
  res.json({ ok: true });
}

export function logout(req: Request, res: Response): void {
  res.clearCookie(cookieName, { path: "/", secure: req.secure, sameSite: "lax" });
  res.json({ ok: true });
}

export function requireDesk(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.cookie ?? "";
  const raw = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  if (!raw) {
    res.status(401).json({ error: "Sign in to open the desk." });
    return;
  }
  try {
    const payload = jwt.verify(decodeURIComponent(raw), secret());
    if (typeof payload === "string" || payload.role !== "manager") {
      res.status(401).json({ error: "Sign in to open the desk." });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: "Sign in to open the desk." });
  }
}
