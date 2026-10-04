import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// SQLite встроен в Node (node:sqlite), отдельных пакетов не нужно.
// Файл базы: data/ulyana.db (папка в .gitignore). Путь можно переопределить через DB_PATH.
// Модуль только серверный: его используют route handler и Telegram-бот.

export type LeadStatus = "new" | "work" | "done" | "spam";

/** Данные анкеты. Контакт: Telegram-ник (@username) или телефон для WhatsApp/звонка. */
export type LeadInput = {
  name: string;
  topic: string;
  situation: string;
  amount: string;
  urgency: string;
  channel: "Telegram" | "WhatsApp" | "Звонок по телефону";
  contact: string;
};

export type Lead = {
  id: number;
  created_at: string;
  name: string;
  topic: string;
  situation: string;
  amount: string;
  urgency: string;
  status: LeadStatus;
  tg_username: string | null; // ник клиента без @ (если выбран Telegram)
  phone: string; // телефон (если выбран WhatsApp или звонок)
  channel: string; // способ связи: Telegram, WhatsApp, Звонок по телефону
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

// Колонки, которых может не быть в старой базе.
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
      phone      TEXT    NOT NULL DEFAULT '',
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

    -- Какие заявки уже доставлены какому админу. По этой таблице бот досылает пропущенное.
    CREATE TABLE IF NOT EXISTS notified (
      lead_id INTEGER NOT NULL,
      tg_id   INTEGER NOT NULL,
      PRIMARY KEY (lead_id, tg_id)
    );
  `);

  const existing = new Set(
    (db.prepare("PRAGMA table_info(leads)").all() as { name: string }[]).map((c) => c.name)
  );
  for (const [col, type] of Object.entries(LEAD_COLUMNS)) {
    if (!existing.has(col)) db.exec(`ALTER TABLE leads ADD COLUMN ${col} ${type}`);
  }
  return db;
}

// В dev модуль перезагружается, поэтому соединение кладём в globalThis.
export function getDb(): DatabaseSync {
  return (globalForDb.__ulyanaDb ??= open());
}

// ---------------------------------------------------------------------------
// Заявки

const COLS = "id, created_at, name, topic, situation, amount, urgency, status, tg_username, phone, channel";

export function insertLead(input: LeadInput): number {
  const result = getDb()
    .prepare(
      `INSERT INTO leads (name, topic, situation, amount, urgency, phone, tg_username, channel, token)
       VALUES (:name, :topic, :situation, :amount, :urgency, :phone, :tg, :channel, :token)`
    )
    .run({
      name: input.name,
      topic: input.topic,
      situation: input.situation,
      amount: input.amount,
      urgency: input.urgency,
      phone: input.channel === "Telegram" ? "" : input.contact,
      tg: input.channel === "Telegram" ? input.contact.replace(/^@/, "") : null,
      channel: input.channel,
      token: randomBytes(9).toString("base64url"),
    });
  return Number(result.lastInsertRowid);
}

export function getLead(id: number): Lead | undefined {
  return getDb().prepare(`SELECT ${COLS} FROM leads WHERE id = ?`).get(id) as unknown as Lead | undefined;
}

export function listLeads(opts: { status?: LeadStatus; limit?: number; offset?: number } = {}): Lead[] {
  const { status, limit = 100, offset = 0 } = opts;
  const where = status ? "WHERE status = ?" : "";
  const args = status ? [status, limit, offset] : [limit, offset];
  return getDb()
    .prepare(`SELECT ${COLS} FROM leads ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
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

export function leadStats() {
  const db = getDb();
  const one = (sql: string) => Number((db.prepare(sql).get() as { n: number }).n);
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
    byStatus,
    topics: topics.map((t) => ({ topic: t.topic, n: Number(t.n) })),
  };
}

// ---------------------------------------------------------------------------
// Доставка уведомлений

/** Пары (заявка, админ), которым уведомление ещё не доставлено. Только новые заявки. */
export function pendingNotifications(limit = 30): { lead_id: number; tg_id: number }[] {
  return getDb()
    .prepare(
      `SELECT l.id AS lead_id, a.tg_id AS tg_id
       FROM leads l CROSS JOIN admins a
       WHERE a.notify = 1 AND l.status = 'new'
         AND NOT EXISTS (SELECT 1 FROM notified n WHERE n.lead_id = l.id AND n.tg_id = a.tg_id)
       ORDER BY l.id, a.tg_id LIMIT ?`
    )
    .all(limit) as unknown as { lead_id: number; tg_id: number }[];
}

export function markNotified(leadId: number, tgId: number): void {
  getDb().prepare("INSERT OR IGNORE INTO notified (lead_id, tg_id) VALUES (?, ?)").run(leadId, tgId);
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
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO admins (tg_id, username, name, role) VALUES (?, ?, ?, ?)").run(
    a.tg_id,
    a.username ?? null,
    a.name,
    a.role
  );
  // Новому администратору не высылаем всю старую историю, только заявки с этого момента.
  // Владелец, наоборот, получает всё накопленное до его первого Start.
  if (a.role === "admin") {
    db.prepare("INSERT OR IGNORE INTO notified (lead_id, tg_id) SELECT id, ? FROM leads").run(a.tg_id);
  }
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
