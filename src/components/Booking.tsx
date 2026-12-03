import { useMemo, useState, type FormEvent } from "react";
import { menu } from "../content/menu";
import { whatsappHref } from "../content/site";
import { formatPrice } from "../domain/price";
import { policyHref } from "../domain/routes";

type Ready = { text: string; mode: "whatsapp" | "shared" | "copied" | "ready" };

function serviceLine(service: string): string {
  for (const category of menu) {
    const item = category.items.find((entry) => entry.name === service);
    if (!item) continue;
    const detail = item.detail ? ` (${item.detail})` : "";
    return `${item.name}${detail} — ${formatPrice(item.price)}`;
  }
  return service;
}

function buildRequest(
  name: string,
  phone: string,
  service: string,
  note: string,
  preferredAt: string,
): string {
  const lines = [
    "Berta salon — appointment request",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Service: ${serviceLine(service)}`,
  ];
  if (preferredAt) lines.push(`Preferred time: ${preferredAt.replace("T", " ")}`);
  if (note.trim()) lines.push(`Note: ${note.trim()}`);
  return lines.join("\n");
}

type Props = { initialService?: string; sectionId?: string };

export function Booking({ initialService = "", sectionId = "book" }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState(initialService);
  const [note, setNote] = useState("");
  const [preferredAt, setPreferredAt] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState<Ready | null>(null);

  const groups = useMemo(() => menu, []);
  const errorId = `${sectionId}-error`;
  const describedBy = error ? errorId : undefined;

  async function copyRequest(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setReady({ text, mode: "copied" });
    } catch {
      setReady({ text, mode: "ready" });
    }
  }

  function openWhatsApp(href: string, text: string) {
    const opened = window.open(href, "_blank", "noopener,noreferrer");
    if (!opened) window.location.assign(href);
    setReady({ text, mode: "whatsapp" });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = name.trim();
    const nextPhone = phone.trim();
    if (!nextName || !nextPhone || !service) {
      setError("Name, phone, and a service are required.");
      setReady(null);
      return;
    }
    setError("");
    const text = buildRequest(nextName, nextPhone, service, note, preferredAt);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nextName, phone: nextPhone, service, note, preferredAt }),
      });
      const payload = (await response.json()) as { whatsappUrl?: string; error?: string };
      if (!response.ok || !payload.whatsappUrl) {
        setError(payload.error ?? "The salon could not keep this request.");
        return;
      }
      openWhatsApp(payload.whatsappUrl, text);
    } catch {
      openWhatsApp(whatsappHref(text), text);
    }
  }

  return (
    <section className="booking" id={sectionId} aria-labelledby={`${sectionId}-title`}>
      <div className="booking__grid">
        <div className="booking__intro">
          <p className="section-kicker">Book</p>
          <h2 className="section-title" id={`${sectionId}-title`}>
            Ask for the chair.
          </h2>
          <p className="section-lead">
            Leave a name, a number, and the service. A preferred time is optional. The salon keeps the request, then
            WhatsApp opens so you can send it. Berta confirms the visit.
          </p>
        </div>

        <form className="booking__form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor={`${sectionId}-name`}>
              Name
            </label>
            <input
              className="field__control"
              id={`${sectionId}-name`}
              name="name"
              autoComplete="name"
              maxLength={80}
              value={name}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor={`${sectionId}-phone`}>
              Phone
            </label>
            <input
              className="field__control"
              id={`${sectionId}-phone`}
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              maxLength={30}
              value={phone}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => setPhone(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor={`${sectionId}-service`}>
              Service
            </label>
            <select
              className="field__control"
              id={`${sectionId}-service`}
              name="service"
              value={service}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => setService(event.target.value)}
              required
            >
              <option value="">Choose a service</option>
              {groups.map((category) => (
                <optgroup key={category.id} label={category.title}>
                  {category.items.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.detail ? `${item.name} · ${item.detail}` : item.name}
                      {" — "}
                      {formatPrice(item.price)}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value="Not sure yet">Not sure yet</option>
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor={`${sectionId}-when`}>
              Preferred time
            </label>
            <input
              className="field__control"
              id={`${sectionId}-when`}
              name="preferredAt"
              type="datetime-local"
              value={preferredAt}
              onChange={(event) => setPreferredAt(event.target.value)}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor={`${sectionId}-note`}>
              Note
            </label>
            <textarea
              className="field__control field__control--area"
              id={`${sectionId}-note`}
              name="note"
              rows={4}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          {error ? (
            <p className="form-error" id={errorId} role="alert">
              {error}
            </p>
          ) : null}
          <p className="booking__fine">
            Sending this is a request, not a confirmed appointment. “& up” and “Upon consultation” are not a
            final price. <a href={policyHref("terms")}>Terms</a>
            {" · "}
            <a href={policyHref("privacy")}>Privacy</a>
          </p>
          <button className="booking__submit" type="submit">
            Send on WhatsApp
          </button>
          {ready ? (
            <div className="booking__confirm" role="status">
              <p className="booking__confirm-title">
                {ready.mode === "whatsapp"
                  ? "WhatsApp is open. Send the request."
                  : ready.mode === "shared"
                    ? "Shared."
                    : ready.mode === "copied"
                      ? "Copied. Send it to the salon."
                      : "Your request is ready."}
              </p>
              <pre className="booking__slip">{ready.text}</pre>
              <button className="booking__copy" type="button" onClick={() => void copyRequest(ready.text)}>
                Copy again
              </button>
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}
