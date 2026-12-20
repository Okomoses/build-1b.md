import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

export function openDb(path = process.env.DB_PATH || "data.db") {
  const db = new DatabaseSync(path);
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  return db;
}
