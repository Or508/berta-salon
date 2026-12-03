import mysql from "mysql2/promise";

export const appointmentStatuses = ["new", "confirmed", "arrived", "cancelled"] as const;
export type AppointmentStatus = (typeof appointmentStatuses)[number];

export type Appointment = {
  id: string;
  name: string;
  phone: string;
  service: string;
  note: string;
  staffNote: string;
  status: AppointmentStatus;
  preferredAt: string | null;
  receivedAt: string;
};

let pool: mysql.Pool | null = null;

// Created on first use, after server/index.ts has loaded any local .env file.
// DB_* names win for local development. On Railway, the MySQL service's
// MYSQL* variables are referenced into this service, and DB_NAME picks the
// salon's own database on that server.
function db(): mysql.Pool {
  if (pool) return pool;
  const env = process.env;
  pool = mysql.createPool({
    host: env.DB_HOST || env.MYSQLHOST,
    port: Number(env.DB_PORT || env.MYSQLPORT) || 3306,
    user: env.DB_USER || env.MYSQLUSER,
    password: env.DB_PASS || env.MYSQLPASSWORD,
    database: env.DB_NAME || env.MYSQLDATABASE,
    charset: "utf8mb4",
    timezone: "Z",
    waitForConnections: true,
    connectionLimit: 5,
  });
  return pool;
}

const schema = `
  CREATE TABLE IF NOT EXISTS appointments (
    id CHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    service VARCHAR(120) NOT NULL,
    note VARCHAR(500) NOT NULL DEFAULT '',
    staff_note VARCHAR(500) NOT NULL DEFAULT '',
    status VARCHAR(16) NOT NULL DEFAULT 'new',
    preferred_at DATETIME(3) NULL,
    received_at DATETIME(3) NOT NULL,
    INDEX idx_appointments_received_at (received_at),
    INDEX idx_appointments_status (status)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
`;

const deskSchema = `
  CREATE TABLE IF NOT EXISTS desk_login (
    id TINYINT NOT NULL PRIMARY KEY,
    password_hash VARCHAR(100) NOT NULL
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
`;

async function columnExists(name: string): Promise<boolean> {
  const [rows] = await db().query(
    `SELECT COUNT(*) AS n
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'appointments' AND COLUMN_NAME = ?`,
    [name],
  );
  return Number((rows as { n: number }[])[0]?.n ?? 0) > 0;
}

/** Adds desk columns when the table was created by an earlier deploy. */
async function migrateAppointments(): Promise<void> {
  if (!(await columnExists("staff_note"))) {
    await db().query("ALTER TABLE appointments ADD COLUMN staff_note VARCHAR(500) NOT NULL DEFAULT ''");
  }
  if (!(await columnExists("status"))) {
    await db().query("ALTER TABLE appointments ADD COLUMN status VARCHAR(16) NOT NULL DEFAULT 'new'");
    await db().query("ALTER TABLE appointments ADD INDEX idx_appointments_status (status)");
  }
  if (!(await columnExists("preferred_at"))) {
    await db().query("ALTER TABLE appointments ADD COLUMN preferred_at DATETIME(3) NULL");
  }
}

/** Creates the table if it is missing. Safe to run on every start. */
export async function initStore(attempts = 6): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await db().query(schema);
      await migrateAppointments();
      await db().query(deskSchema);
      console.log("Berta store: appointments table ready");
      return;
    } catch (error) {
      if (attempt >= attempts) throw error;
      const reason = error instanceof Error ? error.message : String(error);
      console.log(`Berta store: database not reachable (${reason}), retry ${attempt}/${attempts - 1}`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

export async function saveAppointment(entry: Appointment): Promise<void> {
  await db().execute(
    `INSERT INTO appointments
      (id, name, phone, service, note, staff_note, status, preferred_at, received_at)
     VALUES (?, ?, ?, ?, ?, '', 'new', ?, ?)`,
    [
      entry.id,
      entry.name,
      entry.phone,
      entry.service,
      entry.note,
      entry.preferredAt ? new Date(entry.preferredAt) : null,
      new Date(entry.receivedAt),
    ],
  );
}

export async function savePasswordHash(hash: string): Promise<void> {
  await db().execute(
    `INSERT INTO desk_login (id, password_hash) VALUES (1, ?)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
    [hash],
  );
}

export async function readPasswordHash(): Promise<string | null> {
  const [rows] = await db().execute("SELECT password_hash FROM desk_login WHERE id = 1");
  const hash = (rows as { password_hash: string }[])[0]?.password_hash;
  return hash || null;
}

function asStatus(value: unknown): AppointmentStatus {
  return appointmentStatuses.includes(value as AppointmentStatus) ? (value as AppointmentStatus) : "new";
}

function iso(value: Date | string | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

type Row = {
  id: string;
  name: string;
  phone: string;
  service: string;
  note: string;
  staff_note: string;
  status: string;
  preferred_at: Date | string | null;
  received_at: Date | string;
};

function mapRow(row: Row): Appointment {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    service: row.service,
    note: row.note,
    staffNote: row.staff_note ?? "",
    status: asStatus(row.status),
    preferredAt: iso(row.preferred_at),
    receivedAt: iso(row.received_at) ?? new Date(0).toISOString(),
  };
}

export async function listAppointments(status: string, day: string): Promise<Appointment[]> {
  const [rows] = await db().execute(
    `SELECT id, name, phone, service, note, staff_note, status, preferred_at, received_at
     FROM appointments
     WHERE (? = '' OR status = ?)
       AND (? = '' OR DATE(COALESCE(preferred_at, received_at)) = ?)
     ORDER BY received_at DESC
     LIMIT 200`,
    [status, status, day, day],
  );
  return (rows as Row[]).map(mapRow);
}

const salonZone = "America/New_York";

function salonDay(value: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: salonZone }).format(new Date(value));
}

export async function deskCounts(): Promise<{ newToday: number; waiting: number }> {
  const [rows] = await db().execute("SELECT received_at FROM appointments WHERE status = 'new'");
  const today = salonDay(new Date());
  const list = rows as { received_at: Date | string }[];
  return {
    waiting: list.length,
    newToday: list.filter((row) => salonDay(row.received_at) === today).length,
  };
}

export async function updateAppointment(
  id: string,
  status: AppointmentStatus,
  staffNote: string,
): Promise<boolean> {
  const [result] = await db().execute(
    "UPDATE appointments SET status = ?, staff_note = ? WHERE id = ?",
    [status, staffNote, id],
  );
  return (result as { affectedRows?: number }).affectedRows === 1;
}
