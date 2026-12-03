import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

const statuses = [
  { id: "new", label: "New", glyph: "●" },
  { id: "confirmed", label: "Confirmed", glyph: "✓" },
  { id: "arrived", label: "Arrived", glyph: "→" },
  { id: "cancelled", label: "Cancelled", glyph: "✕" },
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

type Result = { kind: "ok"; book: Book } | { kind: "auth" } | { kind: "fail" };

const zone = "America/New_York";
const weekdays = [
  ["Sun", "Sunday"],
  ["Mon", "Monday"],
  ["Tue", "Tuesday"],
  ["Wed", "Wednesday"],
  ["Thu", "Thursday"],
  ["Fri", "Friday"],
  ["Sat", "Saturday"],
] as const;

/* ---------- Dates ---------- */
/* Calendar days are plain YYYY-MM-DD strings. Arithmetic runs in UTC so the
   browser's own time zone never shifts a day. */

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function dayKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function parseDay(value: string): { y: number; m: number; d: number } {
  const [y, m, d] = value.split("-").map(Number);
  return { y, m: m - 1, d };
}

function fromUtc(date: Date): string {
  return dayKey(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function shiftDays(value: string, days: number): string {
  const { y, m, d } = parseDay(value);
  return fromUtc(new Date(Date.UTC(y, m, d + days)));
}

function shiftMonths(value: string, months: number): string {
  const { y, m, d } = parseDay(value);
  const last = new Date(Date.UTC(y, m + months + 1, 0)).getUTCDate();
  return fromUtc(new Date(Date.UTC(y, m + months, Math.min(d, last))));
}

function weekdayOf(value: string): number {
  const { y, m, d } = parseDay(value);
  return new Date(Date.UTC(y, m, d)).getUTCDay();
}

function daysInMonth(value: string): number {
  const { y, m } = parseDay(value);
  return new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
}

function longDay(value: string): string {
  const { y, m, d } = parseDay(value);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m, d)));
}

function monthLabel(value: string): string {
  const { y, m } = parseDay(value);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(Date.UTC(y, m, 1)),
  );
}

function salonDayOf(value: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(new Date(value));
}

function when(value: string | null): string {
  if (!value) return "No preferred time";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

function clock(value: string | null): string {
  if (!value) return "No set time";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function clientWhatsApp(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `1${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) digits = `972${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

function statusOf(id: string) {
  return statuses.find((entry) => entry.id === id) ?? statuses[0];
}

async function getBook(status: string, day: string): Promise<Result> {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (day) query.set("day", day);
  try {
    const response = await fetch(`/api/desk/appointments?${query}`, { credentials: "same-origin" });
    if (response.status === 401) return { kind: "auth" };
    if (!response.ok) return { kind: "fail" };
    return { kind: "ok", book: (await response.json()) as Book };
  } catch {
    return { kind: "fail" };
  }
}

/* ---------- Calendar ---------- */

type CalendarProps = {
  selected: string;
  today: string;
  counts: Map<string, number>;
  filterLabel: string;
  onSelect: (day: string) => void;
};

function Calendar({ selected, today, counts, filterLabel, onSelect }: CalendarProps) {
  // The visible month follows the keyboard focus day.
  const [focusDay, setFocusDay] = useState(selected);
  const gridRef = useRef<HTMLTableElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`button[data-day="${focusDay}"]`)?.focus();
  }, [focusDay]);

  const first = `${focusDay.slice(0, 8)}01`;
  const lead = weekdayOf(first);
  const total = daysInMonth(first);
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, index) => `${focusDay.slice(0, 8)}${pad(index + 1)}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));

  const heading = monthLabel(focusDay);
  const previous = monthLabel(shiftMonths(first, -1));
  const next = monthLabel(shiftMonths(first, 1));

  function go(target: string, focus: boolean) {
    moveFocus.current = focus;
    setFocusDay(target);
  }

  function onKey(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    const column = weekdayOf(day);
    let target: string | null = null;
    switch (event.key) {
      case "ArrowLeft":
        target = shiftDays(day, -1);
        break;
      case "ArrowRight":
        target = shiftDays(day, 1);
        break;
      case "ArrowUp":
        target = shiftDays(day, -7);
        break;
      case "ArrowDown":
        target = shiftDays(day, 7);
        break;
      case "Home":
        target = shiftDays(day, -column);
        break;
      case "End":
        target = shiftDays(day, 6 - column);
        break;
      case "PageUp":
        target = shiftMonths(day, event.shiftKey ? -12 : -1);
        break;
      case "PageDown":
        target = shiftMonths(day, event.shiftKey ? 12 : 1);
        break;
      default:
        return;
    }
    event.preventDefault();
    go(target, true);
  }

  return (
    <section className="cal" aria-labelledby="cal-month">
      <div className="cal__bar">
        <button
          className="cal__nav"
          type="button"
          aria-label={`Previous month, ${previous}`}
          onClick={() => go(shiftMonths(first, -1), false)}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <h2 className="cal__month" id="cal-month" aria-live="polite" aria-atomic="true">
          {heading}
        </h2>
        <button
          className="cal__nav"
          type="button"
          aria-label={`Next month, ${next}`}
          onClick={() => go(shiftMonths(first, 1), false)}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <table className="cal__grid" role="grid" aria-labelledby="cal-month" ref={gridRef}>
        <thead>
          <tr role="row">
            {weekdays.map(([short, full]) => (
              <th key={full} role="columnheader" scope="col">
                <span aria-hidden="true">{short}</span>
                <span className="visually-hidden">{full}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, row) => (
            <tr role="row" key={row}>
              {week.map((day, column) => {
                if (!day) return <td role="gridcell" className="cal__blank" key={column} />;
                const count = counts.get(day) ?? 0;
                const isSelected = day === selected;
                const isToday = day === today;
                const label = [
                  longDay(day),
                  isToday ? "today" : "",
                  count ? plural(count, "request", "requests") : "no requests",
                ]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <td role="gridcell" aria-selected={isSelected} key={day}>
                    <button
                      className="cal__day"
                      type="button"
                      data-day={day}
                      data-selected={isSelected || undefined}
                      data-today={isToday || undefined}
                      tabIndex={day === focusDay ? 0 : -1}
                      aria-label={label}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => {
                        setFocusDay(day);
                        onSelect(day);
                      }}
                      onKeyDown={(event) => onKey(event, day)}
                    >
                      <span className="cal__num" aria-hidden="true">
                        {Number(day.slice(8))}
                      </span>
                      {count ? (
                        <span className="cal__count" aria-hidden="true">
                          {count}
                        </span>
                      ) : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cal__foot">
        <ul className="cal__legend" aria-label="Calendar key">
          <li>
            <span className="cal__key cal__key--today" aria-hidden="true" /> Today
          </li>
          <li>
            <span className="cal__key cal__key--selected" aria-hidden="true" /> Selected
          </li>
          <li>
            <span className="cal__key cal__key--count" aria-hidden="true">
              2
            </span>{" "}
            Requests
          </li>
        </ul>
        <button
          className="desk__ghost"
          type="button"
          aria-label={`Today, ${longDay(today)}`}
          onClick={() => {
            go(today, true);
            onSelect(today);
          }}
        >
          Today
        </button>
      </div>
      <p className="cal__hint">
        Counts show {filterLabel} requests. Arrow keys move between days; Enter or Space opens a day.
      </p>
    </section>
  );
}

/* ---------- Request card ---------- */

type CardProps = {
  entry: Appointment;
  onSave: (id: string, draft: { status: Status; staffNote: string }) => Promise<string | null>;
};

function RequestCard({ entry, onSave }: CardProps) {
  const [status, setStatus] = useState<Status>(entry.status);
  const [staffNote, setStaffNote] = useState(entry.staffNote);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  // Follow the book when it changes after a save or refresh.
  useEffect(() => {
    setStatus(entry.status);
    setStaffNote(entry.staffNote);
  }, [entry.status, entry.staffNote]);

  const current = statusOf(entry.status);
  const dirty = status !== entry.status || staffNote !== entry.staffNote;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setProblem("");
    const failure = await onSave(entry.id, { status, staffNote });
    setSaving(false);
    if (failure) setProblem(failure);
  }

  return (
    <li>
      <article className="req" data-status={entry.status} aria-labelledby={`req-${entry.id}`}>
        <header className="req__head">
          <div>
            <p className="req__time">{clock(entry.preferredAt)}</p>
            <h3 className="req__name" id={`req-${entry.id}`}>
              {entry.name}
            </h3>
          </div>
          <p className="chip" data-status={entry.status}>
            <span aria-hidden="true">{current.glyph}</span>
            <span className="visually-hidden">Status: </span>
            {current.label}
          </p>
        </header>

        <div className="req__body">
          <dl className="req__facts">
            <div>
              <dt>Service</dt>
              <dd>{entry.service}</dd>
            </div>
            <div>
              <dt>Preferred</dt>
              <dd>
                {entry.preferredAt ? (
                  <time dateTime={entry.preferredAt}>{when(entry.preferredAt)}</time>
                ) : (
                  "No preferred time"
                )}
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>
                <a className="req__tel" href={`tel:${entry.phone.replace(/[^\d+]/g, "")}`}>
                  {entry.phone}
                </a>
              </dd>
            </div>
            <div>
              <dt>Asked</dt>
              <dd>
                <time dateTime={entry.receivedAt}>{when(entry.receivedAt)}</time>
              </dd>
            </div>
            {entry.note ? (
              <div className="req__wide">
                <dt>Client note</dt>
                <dd className="req__client-note">{entry.note}</dd>
              </div>
            ) : null}
          </dl>

          <form className="req__edit" onSubmit={(event) => void submit(event)}>
            <div className="desk__field">
              <label className="desk__label" htmlFor={`status-${entry.id}`}>
                Status
              </label>
              <select
                className="desk__control desk__control--select"
                id={`status-${entry.id}`}
                value={status}
                onChange={(event) => setStatus(event.target.value as Status)}
              >
                {statuses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="desk__field">
              <label className="desk__label" htmlFor={`note-${entry.id}`}>
                Salon note
              </label>
              <textarea
                className="desk__control desk__control--area"
                id={`note-${entry.id}`}
                rows={3}
                maxLength={500}
                aria-describedby={`note-hint-${entry.id}`}
                value={staffNote}
                onChange={(event) => setStaffNote(event.target.value)}
              />
              <p className="desk__hint" id={`note-hint-${entry.id}`}>
                {staffNote.length} of 500 characters. Only the salon sees this.
              </p>
            </div>
            {problem ? (
              <p className="desk__alert" role="alert">
                {problem}
              </p>
            ) : null}
            <div className="req__actions">
              <button className="desk__button" type="submit" disabled={saving} aria-disabled={saving}>
                {saving ? "Saving…" : "Save"}
                <span className="visually-hidden"> changes for {entry.name}</span>
              </button>
              {dirty && !saving ? <span className="desk__hint">Unsaved changes</span> : null}
              <a className="desk__whatsapp" href={clientWhatsApp(entry.phone)} target="_blank" rel="noreferrer">
                Message on WhatsApp
                <span className="visually-hidden">
                  {" "}
                  with {entry.name}, opens in a new tab
                </span>
              </a>
            </div>
          </form>
        </div>
      </article>
    </li>
  );
}

/* ---------- Desk ---------- */

export function Desk() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [expired, setExpired] = useState(false);

  const today = useMemo(() => salonDayOf(new Date()), []);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(today);
  const [dayBook, setDayBook] = useState<Book | null>(null);
  const [monthBook, setMonthBook] = useState<Book | null>(null);
  const [dayLoading, setDayLoading] = useState(false);
  const [dayError, setDayError] = useState("");
  const [notice, setNotice] = useState("");
  const [monthError, setMonthError] = useState("");

  const headingRef = useRef<HTMLHeadingElement>(null);
  const dayTitleRef = useRef<HTMLHeadingElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const focusHeading = useRef(false);
  const dayRequest = useRef(0);
  const monthRequest = useRef(0);

  const closeSession = useCallback(() => {
    focusHeading.current = true;
    setExpired(true);
    setSignedIn(false);
    setDayBook(null);
    setMonthBook(null);
  }, []);

  const loadDay = useCallback(
    async (quiet: boolean) => {
      const id = ++dayRequest.current;
      if (!quiet) setDayLoading(true);
      const result = await getBook(status, selected);
      if (id !== dayRequest.current) return;
      setDayLoading(false);
      if (result.kind === "auth") return closeSession();
      if (result.kind === "fail") {
        setDayError("The book could not be opened.");
        return;
      }
      setDayError("");
      setDayBook(result.book);
    },
    [status, selected, closeSession],
  );

  const loadMonth = useCallback(async () => {
    const id = ++monthRequest.current;
    // The calendar counts every request that matches the status filter.
    const result = await getBook(status, "");
    if (id !== monthRequest.current) return;
    if (result.kind === "auth") return closeSession();
    if (result.kind === "fail") {
      setMonthError("The calendar counts could not be loaded.");
      return;
    }
    setMonthError("");
    setMonthBook(result.book);
  }, [status, closeSession]);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/desk/session", { credentials: "same-origin" });
        setSignedIn(response.ok);
      } catch {
        setSignedIn(false);
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (signedIn) void loadDay(false);
  }, [signedIn, loadDay]);

  useEffect(() => {
    if (signedIn) void loadMonth();
  }, [signedIn, loadMonth]);

  useEffect(() => {
    if (ready && focusHeading.current) {
      focusHeading.current = false;
      headingRef.current?.focus();
    }
  }, [ready, signedIn]);

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    if (!password) {
      setLoginError("Enter the desk password.");
      passwordRef.current?.focus();
      return;
    }
    setLoginError("");
    setLoginBusy(true);
    try {
      const response = await fetch("/api/desk/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setLoginError(payload?.error ?? "That password does not open the desk.");
        passwordRef.current?.focus();
        return;
      }
      setPassword("");
      setExpired(false);
      focusHeading.current = true;
      setSignedIn(true);
    } catch {
      setLoginError("The desk could not be reached. Please try again.");
    } finally {
      setLoginBusy(false);
    }
  }

  async function onLogout() {
    try {
      await fetch("/api/desk/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      // The session cookie expires on its own.
    }
    focusHeading.current = true;
    setExpired(false);
    setNotice("");
    setStatus("");
    setSelected(today);
    setDayBook(null);
    setMonthBook(null);
    setSignedIn(false);
  }

  async function save(id: string, draft: { status: Status; staffNote: string }): Promise<string | null> {
    const name = dayBook?.appointments.find((entry) => entry.id === id)?.name ?? "This request";
    try {
      const response = await fetch(`/api/desk/appointments/${id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (response.status === 401) {
        closeSession();
        return null;
      }
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        return payload?.error ?? "This request could not be saved.";
      }
    } catch {
      return "This request could not be saved. Please try again.";
    }
    setNotice(`Saved. ${name} is ${statusOf(draft.status).label.toLowerCase()}.`);
    await Promise.all([loadDay(true), loadMonth()]);
    // A new status can move the request out of the current filter. Keep focus on the page.
    requestAnimationFrame(() => {
      if (!document.getElementById(`req-${id}`)) dayTitleRef.current?.focus();
    });
    return null;
  }

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of monthBook?.appointments ?? []) {
      const key = salonDayOf(entry.preferredAt ?? entry.receivedAt);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [monthBook]);

  const appointments = useMemo(
    () =>
      [...(dayBook?.appointments ?? [])].sort((a, b) =>
        (a.preferredAt ?? a.receivedAt).localeCompare(b.preferredAt ?? b.receivedAt),
      ),
    [dayBook],
  );

  if (!ready) {
    return (
      <section className="desk" aria-label="Desk">
        <p className="desk__quiet" role="status">
          Opening the desk…
        </p>
      </section>
    );
  }

  if (!signedIn) {
    return (
      <section className="desk desk--login" aria-labelledby="desk-title">
        <div className="desk-login">
          <div className="desk-login__intro">
            <p className="section-kicker">Desk</p>
            <h1 className="section-title" id="desk-title" tabIndex={-1} ref={headingRef}>
              The book.
            </h1>
            <p className="section-lead">
              For the salon only. Open it to see who is coming, who is waiting, and what has been said.
            </p>
            <p className="desk__notice" role="status">
              {expired ? "The desk was closed. Please sign in again." : ""}
            </p>
          </div>
          <form className="desk-login__panel" noValidate onSubmit={(event) => void onLogin(event)}>
            <div className="field">
              <label className="field__label" htmlFor="desk-password">
                Manager password
              </label>
              <input
                className="field__control"
                id="desk-password"
                ref={passwordRef}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={loginError ? true : undefined}
                aria-describedby={loginError ? "desk-login-error" : undefined}
                required
              />
            </div>
            {loginError ? (
              <p className="form-error" id="desk-login-error" role="alert">
                {loginError}
              </p>
            ) : null}
            <button className="booking__submit" type="submit" disabled={loginBusy}>
              {loginBusy ? "Opening…" : "Open the desk"}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const counters = (dayBook ?? monthBook)?.counts ?? { newToday: 0, waiting: 0 };
  const filterLabel = status ? statusOf(status).label.toLowerCase() : "all";
  const dayName = longDay(selected);

  let summary: string;
  if (dayLoading) summary = `Loading requests for ${dayName}…`;
  else if (dayError) summary = "";
  else if (dayBook) {
    summary =
      appointments.length === 0
        ? `No ${status ? `${filterLabel} ` : ""}requests for ${dayName}.`
        : `${plural(appointments.length, "request", "requests")} for ${dayName}.`;
  } else summary = "";

  return (
    <section className="desk" aria-labelledby="desk-title">
      <header className="desk__bar">
        <div>
          <p className="section-kicker">Desk</p>
          <h1 className="desk__title" id="desk-title" tabIndex={-1} ref={headingRef}>
            The book.
          </h1>
        </div>
        <dl className="desk__counts" aria-label="Requests at a glance">
          <div>
            <dt>New today</dt>
            <dd>{counters.newToday}</dd>
          </div>
          <div>
            <dt>Waiting</dt>
            <dd>{counters.waiting}</dd>
          </div>
        </dl>
        <button className="desk__ghost desk__signout" type="button" onClick={() => void onLogout()}>
          Sign out
        </button>
      </header>

      <div className="desk__layout">
        <div className="desk__side">
          <Calendar
            selected={selected}
            today={today}
            counts={counts}
            filterLabel={filterLabel}
            onSelect={(day) => {
              setNotice("");
              setSelected(day);
            }}
          />

          {monthError ? (
            <div className="desk__alert" role="alert">
              <p>{monthError}</p>
              <button className="desk__ghost" type="button" onClick={() => void loadMonth()}>
                Try again
              </button>
            </div>
          ) : null}

          <fieldset className="filter">
            <legend className="desk__label">Show requests</legend>
            <div className="filter__options">
              {[{ id: "", label: "All", glyph: "" }, ...statuses].map((option) => (
                <label className="filter__option" key={option.id || "all"}>
                  <input
                    className="filter__input"
                    type="radio"
                    name="desk-status"
                    value={option.id}
                    checked={status === option.id}
                    onChange={() => {
                      setNotice("");
                      setStatus(option.id);
                    }}
                  />
                  <span className="filter__text">
                    {status === option.id ? <span aria-hidden="true">✓ </span> : null}
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <section className="day" aria-labelledby="day-title" aria-busy={dayLoading}>
          <header className="day__head">
            <p className="section-kicker">{selected === today ? "Today" : "Selected day"}</p>
            <h2 className="day__title" id="day-title" tabIndex={-1} ref={dayTitleRef}>
              {dayName}
            </h2>
          </header>

          <p className="desk__notice" role="status">
            {notice}
          </p>

          {dayError ? (
            <div className="desk__alert" role="alert">
              <p>{dayError}</p>
              <button className="desk__ghost" type="button" onClick={() => void loadDay(false)}>
                Try again
              </button>
            </div>
          ) : null}

          <p
            className={appointments.length === 0 && !dayLoading && !dayError ? "day__empty" : "day__summary"}
            role="status"
          >
            {summary}
          </p>

          {!dayLoading && appointments.length > 0 ? (
            <ul className="day__list" aria-label={`Requests for ${dayName}`}>
              {appointments.map((entry) => (
                <RequestCard key={entry.id} entry={entry} onSave={save} />
              ))}
            </ul>
          ) : null}
        </section>
      </div>
    </section>
  );
}
