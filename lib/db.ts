import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// SQLite встроен в Node (node:sqlite), отдельных пакетов не нужно.
// Файл базы: data/ulyana.db (папка в .gitignore). Путь можно переопределить через DB_PATH.

export type LeadInput = {
  name: string;
  topic: string;
  situation: string;
  amount: string;
  urgency: string;
  phone: string;
  channel: string;
};

export type Lead = LeadInput & { id: number; created_at: string; status: string };

const globalForDb = globalThis as unknown as { __ulyanaDb?: DatabaseSync };

function open(): DatabaseSync {
  const file = process.env.DB_PATH ?? join(process.cwd(), "data", "ulyana.db");
  mkdirSync(join(file, ".."), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS leads (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      name       TEXT    NOT NULL,
      topic      TEXT    NOT NULL DEFAULT '',
      situation  TEXT    NOT NULL DEFAULT '',
      amount     TEXT    NOT NULL DEFAULT '',
      urgency    TEXT    NOT NULL DEFAULT '',
      phone      TEXT    NOT NULL,
      channel    TEXT    NOT NULL DEFAULT '',
      status     TEXT    NOT NULL DEFAULT 'new'
    );
    CREATE INDEX IF NOT EXISTS leads_created_at ON leads (created_at DESC);
  `);
  return db;
}

// В dev модуль перезагружается, поэтому соединение кладём в globalThis.
export function getDb(): DatabaseSync {
  return (globalForDb.__ulyanaDb ??= open());
}

export function insertLead(input: LeadInput): number {
  const result = getDb()
    .prepare(
      `INSERT INTO leads (name, topic, situation, amount, urgency, phone, channel)
       VALUES (:name, :topic, :situation, :amount, :urgency, :phone, :channel)`
    )
    .run({ ...input });
  return Number(result.lastInsertRowid);
}

export function listLeads(limit = 100): Lead[] {
  return getDb()
    .prepare("SELECT * FROM leads ORDER BY id DESC LIMIT ?")
    .all(limit) as unknown as Lead[];
}
