import mysql from "mysql2/promise";

export type Appointment = {
  id: string;
  name: string;
  phone: string;
  service: string;
  note: string;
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
    received_at DATETIME(3) NOT NULL,
    INDEX idx_appointments_received_at (received_at)
  ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
`;

/** Creates the table if it is missing. Safe to run on every start. */
export async function initStore(attempts = 6): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await db().query(schema);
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
    `INSERT INTO appointments (id, name, phone, service, note, received_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [entry.id, entry.name, entry.phone, entry.service, entry.note, new Date(entry.receivedAt)],
  );
}
