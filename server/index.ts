import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import { menu } from "../src/content/menu.ts";
import { whatsappHref } from "../src/content/site.ts";
import { formatPrice } from "../src/domain/price.ts";
import { login, logout, prepareDeskLogin, requireDesk } from "./auth.ts";
import {
  appointmentStatuses,
  deskCounts,
  initStore,
  listAppointments,
  saveAppointment,
  updateAppointment,
  type Appointment,
  type AppointmentStatus,
} from "./store.ts";

// Local development reads .env when it exists. On a host, variables come from the environment.
try {
  process.loadEnvFile();
} catch {
  // No .env file: use the environment as it is.
}

const app = express();
const port = Number(process.env.PORT) || 8787;
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, "../dist");

const knownServices = new Set(menu.flatMap((category) => category.items.map((item) => item.name)));
knownServices.add("Not sure yet");

function serviceLine(service: string): string {
  for (const category of menu) {
    const item = category.items.find((entry) => entry.name === service);
    if (!item) continue;
    const detail = item.detail ? ` (${item.detail})` : "";
    return `${item.name}${detail} — ${formatPrice(item.price)}`;
  }
  return service;
}

function requestText(
  name: string,
  phone: string,
  service: string,
  note: string,
  preferredAt: string | null,
): string {
  const lines = [
    "Berta salon — appointment request",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Service: ${serviceLine(service)}`,
  ];
  if (preferredAt) lines.push(`Preferred time: ${preferredAt}`);
  if (note) lines.push(`Note: ${note}`);
  return lines.join("\n");
}

function preferredTime(value: unknown): string | null | "invalid" {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return "invalid";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "invalid";
  const ahead = date.getTime() - Date.now();
  if (ahead < -24 * 60 * 60 * 1000 || ahead > 366 * 24 * 60 * 60 * 1000) return "invalid";
  return date.toISOString();
}

app.disable("x-powered-by");
// Railway terminates HTTPS and forwards the real client address.
// One hop, so a visitor cannot invent their own address.
app.set("trust proxy", 1);

function clientAddress(req: Request): string {
  return req.ip || "local";
}

function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const keys = [clientAddress(req), "all"];
    for (const key of keys) {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
      const cap = key === "all" ? max * 4 : max;
      if (recent.length >= cap) {
        res.status(429).json({ error: "Too many requests. Wait a few minutes." });
        return;
      }
      recent.push(now);
      hits.set(key, recent);
    }
    next();
  };
}

const appointmentLimit = rateLimit(8, 15 * 60 * 1000);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  );
  next();
});

app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/appointments", appointmentLimit, async (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const service = typeof body.service === "string" ? body.service.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const preferredAt = preferredTime(body.preferredAt);

  if (!name || name.length > 80) {
    res.status(400).json({ error: "A name is required." });
    return;
  }
  if (phone.replace(/\D/g, "").length < 7 || phone.length > 30) {
    res.status(400).json({ error: "A phone number is required." });
    return;
  }
  if (!knownServices.has(service)) {
    res.status(400).json({ error: "Choose a service from the board." });
    return;
  }
  if (note.length > 500) {
    res.status(400).json({ error: "The note is too long." });
    return;
  }
  if (preferredAt === "invalid") {
    res.status(400).json({ error: "Choose a preferred time within the next year." });
    return;
  }

  const appointment: Appointment = {
    id: crypto.randomUUID(),
    name,
    phone,
    service,
    note,
    staffNote: "",
    status: "new",
    preferredAt,
    receivedAt: new Date().toISOString(),
  };

  try {
    await saveAppointment(appointment);
  } catch {
    res.status(500).json({ error: "The salon could not keep this request." });
    return;
  }

  res.status(201).json({
    id: appointment.id,
    receivedAt: appointment.receivedAt,
    whatsappUrl: whatsappHref(requestText(name, phone, service, note, preferredAt)),
  });
});

app.post("/api/desk/login", (req, res) => {
  void login(req, res).catch(() => {
    if (!res.headersSent) res.status(500).json({ error: "The desk is not ready." });
  });
});

app.post("/api/desk/logout", (req, res) => {
  logout(req, res);
});

app.get("/api/desk/session", requireDesk, (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/desk/appointments", requireDesk, async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const day = typeof req.query.day === "string" ? req.query.day : "";
  if (status && !appointmentStatuses.includes(status as AppointmentStatus)) {
    res.status(400).json({ error: "Unknown status." });
    return;
  }
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    res.status(400).json({ error: "Unknown day." });
    return;
  }
  try {
    const [appointments, counts] = await Promise.all([listAppointments(status, day), deskCounts()]);
    res.json({ appointments, counts });
  } catch {
    res.status(500).json({ error: "The desk could not read the book." });
  }
});

app.patch("/api/desk/appointments/:id", requireDesk, async (req, res) => {
  const id = String(req.params.id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    res.status(400).json({ error: "Unknown request." });
    return;
  }
  const status = req.body?.status;
  const staffNote = typeof req.body?.staffNote === "string" ? req.body.staffNote.trim() : "";
  if (!appointmentStatuses.includes(status)) {
    res.status(400).json({ error: "Choose a status." });
    return;
  }
  if (staffNote.length > 500) {
    res.status(400).json({ error: "The salon note is too long." });
    return;
  }
  try {
    const updated = await updateAppointment(id, status, staffNote);
    if (!updated) {
      res.status(404).json({ error: "That request is no longer in the book." });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "The desk could not update this request." });
  }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found." });
});

if (existsSync(path.join(dist, "index.html"))) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(dist, "index.html"));
  });
}

try {
  await initStore();
  await prepareDeskLogin();
} catch (error) {
  console.error("Berta store: could not prepare the database.", error instanceof Error ? error.message : error);
  process.exit(1);
}

app.listen(port, () => {
  console.log(`Berta server listening on ${port}`);
});
