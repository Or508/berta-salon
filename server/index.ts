import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { menu } from "../src/content/menu.ts";
import { whatsappHref } from "../src/content/site.ts";
import { formatPrice } from "../src/domain/price.ts";
import { initStore, saveAppointment, type Appointment } from "./store.ts";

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

function requestText(name: string, phone: string, service: string, note: string): string {
  const lines = [
    "Berta salon — appointment request",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Service: ${serviceLine(service)}`,
  ];
  if (note) lines.push(`Note: ${note}`);
  return lines.join("\n");
}

app.disable("x-powered-by");
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/appointments", async (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const service = typeof body.service === "string" ? body.service.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";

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

  const appointment: Appointment = {
    id: crypto.randomUUID(),
    name,
    phone,
    service,
    note,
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
    whatsappUrl: whatsappHref(requestText(name, phone, service, note)),
  });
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
} catch (error) {
  console.error("Berta store: could not prepare the database.", error instanceof Error ? error.message : error);
  process.exit(1);
}

app.listen(port, () => {
  console.log(`Berta server listening on ${port}`);
});
