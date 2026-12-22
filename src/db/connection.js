import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

const MIGRATIONS = [
  ["users", "email", "ALTER TABLE users ADD COLUMN email TEXT"],
  ["users", "password_hash", "ALTER TABLE users ADD COLUMN password_hash TEXT"],
  ["users", "role", "ALTER TABLE users ADD COLUMN role TEXT"],
  ["users", "created_at", "ALTER TABLE users ADD COLUMN created_at TEXT"],
  ["events", "organizer_id", "ALTER TABLE events ADD COLUMN organizer_id TEXT REFERENCES users(id)"],
  ["bookings", "user_id", "ALTER TABLE bookings ADD COLUMN user_id TEXT REFERENCES users(id)"],
  ["bookings", "expires_at", "ALTER TABLE bookings ADD COLUMN expires_at TEXT"],
  ["bookings", "cancelled_at", "ALTER TABLE bookings ADD COLUMN cancelled_at TEXT"],
  ["bookings", "refund_cents", "ALTER TABLE bookings ADD COLUMN refund_cents INTEGER"],
  ["bookings", "checked_in_at", "ALTER TABLE bookings ADD COLUMN checked_in_at TEXT"],
];

function migrate(db) {
  for (const [table, column, sql] of MIGRATIONS) {
    const cols = db.prepare("PRAGMA table_info(" + table + ")").all().map((c) => c.name);
    if (!cols.includes(column)) db.exec(sql);
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email)");
}

export function openDb(path = process.env.DB_PATH || "data.db") {
  const db = new DatabaseSync(path);
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  migrate(db);
  return db;
}
