import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// SQLite встроен в Node (node:sqlite), отдельных пакетов не нужно.
// Файл базы: data/ulyana.db (папка в .gitignore). Путь можно переопределить через DB_PATH.
// Модуль только серверный: его используют route handler и Telegram-бот.

export type LeadStatus = "new" | "work" | "done" | "spam";

export type LeadInput = {
  name: string;
  topic: string;
  situation: string;
  amount: string;
  urgency: string;
  phone: string;
  channel: string;
};

export type Lead = LeadInput & {
  id: number;
  created_at: string;
  status: LeadStatus;
  token: string;
  tg_id: number | null;
  tg_username: string | null;
  tg_name: string | null;
  tg_linked_at: string | null;
};

export type Admin = {
  tg_id: number;
  username: string | null;
  name: string;
  role: "owner" | "admin";
  notify: number;
  created_at: string;
};

const globalForDb = globalThis as unknown as { __ulyanaDb?: DatabaseSync };

const LEAD_COLUMNS: Record<string, string> = {
  token: "TEXT",
  tg_id: "INTEGER",
  tg_username: "TEXT",
  tg_name: "TEXT",
  tg_linked_at: "TEXT",
};

function open(): DatabaseSync {
  const file = process.env.DB_PATH ?? join(process.cwd(), "data", "ulyana.db");
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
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

    CREATE TABLE IF NOT EXISTS admins (
      tg_id      INTEGER PRIMARY KEY,
      username   TEXT,
      name       TEXT    NOT NULL,
      role       TEXT    NOT NULL DEFAULT 'admin',
      notify     INTEGER NOT NULL DEFAULT 1,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS invites (
      code       TEXT PRIMARY KEY,
      created_by INTEGER NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      used_by    INTEGER
    );
  `);

  // Мягкая миграция: добавляем колонки, которых ещё нет в старой базе.
  const existing = new Set(
    (db.prepare("PRAGMA table_info(leads)").all() as { name: string }[]).map((c) => c.name)
  );
  for (const [col, type] of Object.entries(LEAD_COLUMNS)) {
    if (!existing.has(col)) db.exec(`ALTER TABLE leads ADD COLUMN ${col} ${type}`);
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS leads_token ON leads (token)");
  // Старым заявкам без токена выдаём токен, чтобы их тоже можно было привязать.
  const missing = db.prepare("SELECT id FROM leads WHERE token IS NULL").all() as { id: number }[];
  for (const { id } of missing) {
    db.prepare("UPDATE leads SET token = ? WHERE id = ?").run(newToken(), id);
  }
  return db;
}

// В dev модуль перезагружается, поэтому соединение кладём в globalThis.
export function getDb(): DatabaseSync {
  return (globalForDb.__ulyanaDb ??= open());
}

const newToken = () => randomBytes(9).toString("base64url");

// ---------------------------------------------------------------------------
// Заявки

export function insertLead(input: LeadInput): { id: number; token: string } {
  const token = newToken();
  const result = getDb()
    .prepare(
      `INSERT INTO leads (name, topic, situation, amount, urgency, phone, channel, token)
       VALUES (:name, :topic, :situation, :amount, :urgency, :phone, :channel, :token)`
    )
    .run({ ...input, token });
  return { id: Number(result.lastInsertRowid), token };
}

export function getLead(id: number): Lead | undefined {
  return getDb().prepare("SELECT * FROM leads WHERE id = ?").get(id) as unknown as Lead | undefined;
}

export function getLeadByToken(token: string): Lead | undefined {
  return getDb().prepare("SELECT * FROM leads WHERE token = ?").get(token) as unknown as Lead | undefined;
}

export function getLatestLeadByTgId(tgId: number): Lead | undefined {
  return getDb()
    .prepare("SELECT * FROM leads WHERE tg_id = ? ORDER BY id DESC LIMIT 1")
    .get(tgId) as unknown as Lead | undefined;
}

export function listLeads(opts: { status?: LeadStatus; limit?: number; offset?: number } = {}): Lead[] {
  const { status, limit = 100, offset = 0 } = opts;
  const where = status ? "WHERE status = ?" : "";
  const args = status ? [status, limit, offset] : [limit, offset];
  return getDb()
    .prepare(`SELECT * FROM leads ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .all(...args) as unknown as Lead[];
}

export function countLeads(status?: LeadStatus): number {
  const row = status
    ? getDb().prepare("SELECT COUNT(*) AS n FROM leads WHERE status = ?").get(status)
    : getDb().prepare("SELECT COUNT(*) AS n FROM leads").get();
  return Number((row as { n: number }).n);
}

export function setLeadStatus(id: number, status: LeadStatus): void {
  getDb().prepare("UPDATE leads SET status = ? WHERE id = ?").run(status, id);
}

export function linkLeadTelegram(
  token: string,
  tg: { id: number; username?: string | null; name: string }
): Lead | undefined {
  const lead = getLeadByToken(token);
  if (!lead) return undefined;
  getDb()
    .prepare(
      `UPDATE leads SET tg_id = ?, tg_username = ?, tg_name = ?,
       tg_linked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
    )
    .run(tg.id, tg.username ?? null, tg.name, lead.id);
  return getLead(lead.id);
}

export function leadStats() {
  const db = getDb();
  const one = (sql: string, ...a: (string | number)[]) => Number((db.prepare(sql).get(...a) as { n: number }).n);
  const byStatus = Object.fromEntries(
    (db.prepare("SELECT status, COUNT(*) AS n FROM leads GROUP BY status").all() as { status: string; n: number }[]).map(
      (r) => [r.status, Number(r.n)]
    )
  ) as Partial<Record<LeadStatus, number>>;
  const topics = db
    .prepare("SELECT topic, COUNT(*) AS n FROM leads WHERE topic <> '' GROUP BY topic ORDER BY n DESC LIMIT 4")
    .all() as { topic: string; n: number }[];
  return {
    total: one("SELECT COUNT(*) AS n FROM leads"),
    day: one("SELECT COUNT(*) AS n FROM leads WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')"),
    week: one("SELECT COUNT(*) AS n FROM leads WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 day')"),
    linked: one("SELECT COUNT(*) AS n FROM leads WHERE tg_id IS NOT NULL"),
    byStatus,
    topics: topics.map((t) => ({ topic: t.topic, n: Number(t.n) })),
  };
}

// ---------------------------------------------------------------------------
// Администраторы бота

export const countAdmins = (): number =>
  Number((getDb().prepare("SELECT COUNT(*) AS n FROM admins").get() as { n: number }).n);

export const getAdmin = (tgId: number): Admin | undefined =>
  getDb().prepare("SELECT * FROM admins WHERE tg_id = ?").get(tgId) as unknown as Admin | undefined;

export const listAdmins = (): Admin[] =>
  getDb().prepare("SELECT * FROM admins ORDER BY role = 'owner' DESC, created_at").all() as unknown as Admin[];

export function addAdmin(a: { tg_id: number; username?: string | null; name: string; role: "owner" | "admin" }): Admin {
  getDb()
    .prepare("INSERT OR REPLACE INTO admins (tg_id, username, name, role) VALUES (?, ?, ?, ?)")
    .run(a.tg_id, a.username ?? null, a.name, a.role);
  return getAdmin(a.tg_id)!;
}

export const removeAdmin = (tgId: number): void => {
  getDb().prepare("DELETE FROM admins WHERE tg_id = ? AND role <> 'owner'").run(tgId);
};

export const setAdminNotify = (tgId: number, on: boolean): void => {
  getDb().prepare("UPDATE admins SET notify = ? WHERE tg_id = ?").run(on ? 1 : 0, tgId);
};

/** Регистрация первого администратора: атомарно, только если админов ещё нет. */
export function claimOwner(a: { tg_id: number; username?: string | null; name: string }): Admin | undefined {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (countAdmins() > 0) {
      db.exec("ROLLBACK");
      return undefined;
    }
    const admin = addAdmin({ ...a, role: "owner" });
    db.exec("COMMIT");
    return admin;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Приглашения (одноразовые ссылки для новых администраторов)

export function createInvite(createdBy: number): string {
  const code = randomBytes(9).toString("base64url");
  getDb().prepare("INSERT INTO invites (code, created_by) VALUES (?, ?)").run(code, createdBy);
  return code;
}

/** Возвращает true, если приглашение существовало и не было использовано. */
export function redeemInvite(code: string, tgId: number): boolean {
  const res = getDb()
    .prepare("UPDATE invites SET used_by = ? WHERE code = ? AND used_by IS NULL")
    .run(tgId, code);
  return Number(res.changes) > 0;
}
