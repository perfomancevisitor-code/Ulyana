// Просмотр заявок из SQLite: npm run leads
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";

const file = process.env.DB_PATH ?? "data/ulyana.db";
if (!existsSync(file)) {
  console.log("База ещё не создана: заявок нет.");
  process.exit(0);
}
const db = new DatabaseSync(file, { readOnly: true });
const rows = db.prepare("SELECT id, created_at, name, phone, tg_username, channel, topic, amount, urgency, situation FROM leads ORDER BY id DESC LIMIT 50").all();
if (!rows.length) console.log("Заявок пока нет.");
for (const r of rows) {
  console.log(`\n#${r.id}  ${r.created_at}\n  ${r.name}, ${r.tg_username ? "@" + r.tg_username : r.phone} (${r.channel})\n  ${r.topic}, ${r.amount}, ${r.urgency}\n  ${r.situation}`);
}
