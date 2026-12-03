import { useEffect, useState, type FormEvent } from "react";

const statuses = [
  { id: "new", label: "New" },
  { id: "confirmed", label: "Confirmed" },
  { id: "arrived", label: "Arrived" },
  { id: "cancelled", label: "Cancelled" },
] as const;

type Status = (typeof statuses)[number]["id"];

type Appointment = {
  id: string;
  name: string;
  phone: string;
  service: string;
  note: string;
  staffNote: string;
  status: Status;
  preferredAt: string | null;
  receivedAt: string;
};

type Book = {
  appointments: Appointment[];
  counts: { newToday: number; waiting: number };
};

function clientWhatsApp(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `1${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) digits = `972${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

function when(value: string | null): string {
  if (!value) return "No preferred time";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function Desk() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [day, setDay] = useState("");
  const [book, setBook] = useState<Book | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { status: Status; staffNote: string }>>({});

  async function load(nextStatus = status, nextDay = day) {
    const query = new URLSearchParams();
    if (nextStatus) query.set("status", nextStatus);
    if (nextDay) query.set("day", nextDay);
    const response = await fetch(`/api/desk/appointments?${query}`, { credentials: "same-origin" });
    if (response.status === 401) {
      setSignedIn(false);
      setBook(null);
      return;
    }
    if (!response.ok) {
      setError("The book could not be opened.");
      return;
    }
    const payload = (await response.json()) as Book;
    setBook(payload);
    setDrafts(
      Object.fromEntries(
        payload.appointments.map((entry) => [entry.id, { status: entry.status, staffNote: entry.staffNote }]),
      ),
    );
    setError("");
  }

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/desk/session", { credentials: "same-origin" });
      const open = response.ok;
      setSignedIn(open);
      setReady(true);
      if (open) await load();
    })();
    // The first read uses the empty filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/desk/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(payload?.error ?? "That password does not open the desk.");
      return;
    }
    setPassword("");
    setSignedIn(true);
    await load();
  }

  async function onLogout() {
    await fetch("/api/desk/logout", { method: "POST", credentials: "same-origin" });
    setSignedIn(false);
    setBook(null);
  }

  async function save(id: string) {
    const draft = drafts[id];
    if (!draft) return;
    const response = await fetch(`/api/desk/appointments/${id}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (!response.ok) {
      setError("This request could not be saved.");
      return;
    }
    await load();
  }

  if (!ready) return null;

  if (!signedIn) {
    return (
      <section className="desk" aria-labelledby="desk-title">
        <p className="section-kicker">Desk</p>
        <h1 className="section-title" id="desk-title">
          The book.
        </h1>
        <form className="desk__login" onSubmit={onLogin}>
          <label className="field__label" htmlFor="desk-password">
            Manager password
          </label>
          <input
            className="field__control"
            id="desk-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="booking__submit" type="submit">
            Open the desk
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="desk" aria-labelledby="desk-title">
      <div className="desk__top">
        <div>
          <p className="section-kicker">Desk</p>
          <h1 className="section-title" id="desk-title">
            The book.
          </h1>
        </div>
        <button className="desk__text-button" type="button" onClick={() => void onLogout()}>
          Sign out
        </button>
      </div>

      <div className="desk__counts">
        <p>
          <strong>{book?.counts.newToday ?? 0}</strong>
          <span>New today</span>
        </p>
        <p>
          <strong>{book?.counts.waiting ?? 0}</strong>
          <span>Waiting</span>
        </p>
      </div>

      <form
        className="desk__filters"
        onSubmit={(event) => {
          event.preventDefault();
          void load();
        }}
      >
        <label className="field__label" htmlFor="desk-status">
          Status
        </label>
        <select
          className="field__control"
          id="desk-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            void load(event.target.value, day);
          }}
        >
          <option value="">All</option>
          {statuses.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label}
            </option>
          ))}
        </select>
        <label className="field__label" htmlFor="desk-day">
          Day
        </label>
        <input
          className="field__control"
          id="desk-day"
          type="date"
          value={day}
          onChange={(event) => {
            setDay(event.target.value);
            void load(status, event.target.value);
          }}
        />
      </form>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <ul className="desk__list">
        {book?.appointments.map((entry) => {
          const draft = drafts[entry.id] ?? { status: entry.status, staffNote: entry.staffNote };
          return (
            <li className="desk__card" key={entry.id}>
              <div className="desk__who">
                <h2>{entry.name}</h2>
                <p>{entry.service}</p>
                <p>{when(entry.preferredAt)}</p>
                <p className="desk__meta">Asked {when(entry.receivedAt)}</p>
                {entry.note ? <p className="desk__note">{entry.note}</p> : null}
                <a className="text-link" href={clientWhatsApp(entry.phone)} target="_blank" rel="noreferrer">
                  WhatsApp {entry.phone}
                </a>
              </div>
              <div className="desk__edit">
                <label className="field__label" htmlFor={`status-${entry.id}`}>
                  Status
                </label>
                <select
                  className="field__control"
                  id={`status-${entry.id}`}
                  value={draft.status}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [entry.id]: { ...draft, status: event.target.value as Status },
                    }))
                  }
                >
                  {statuses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <label className="field__label" htmlFor={`note-${entry.id}`}>
                  Salon note
                </label>
                <textarea
                  className="field__control field__control--area"
                  id={`note-${entry.id}`}
                  rows={3}
                  maxLength={500}
                  value={draft.staffNote}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [entry.id]: { ...draft, staffNote: event.target.value },
                    }))
                  }
                />
                <button className="booking__submit" type="button" onClick={() => void save(entry.id)}>
                  Save
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {book && book.appointments.length === 0 ? <p className="section-lead">No requests in this view.</p> : null}
    </section>
  );
}
