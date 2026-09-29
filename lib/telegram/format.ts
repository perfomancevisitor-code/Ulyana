import type { Admin, Lead, LeadStatus } from "@/lib/db";
import type { Keyboard } from "./api";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const STATUS: Record<LeadStatus, { icon: string; label: string; short: string }> = {
  new: { icon: "🆕", label: "Новая", short: "n" },
  work: { icon: "🟢", label: "В работе", short: "w" },
  done: { icon: "✅", label: "Закрыта", short: "d" },
  spam: { icon: "🚫", label: "Спам", short: "s" },
};

export const FILTERS = ["a", "n", "w", "d", "s"] as const;
export type Filter = (typeof FILTERS)[number];

export const filterToStatus = (f: string): LeadStatus | undefined =>
  (Object.entries(STATUS).find(([, v]) => v.short === f)?.[0] as LeadStatus | undefined) ?? undefined;

const TZ = () => process.env.BOT_TIMEZONE ?? "Europe/Moscow";

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ru-RU", { timeZone: TZ(), ...o }).format(d);
  const day = fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
  const today = new Intl.DateTimeFormat("ru-RU", { timeZone: TZ(), day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
  const time = fmt({ hour: "2-digit", minute: "2-digit" });
  return day === today ? `сегодня, ${time}` : `${fmt({ day: "numeric", month: "long" })}, ${time}`;
}

const digits = (s: string) => s.replace(/\D/g, "");

/** Ссылка, по которой админ откроет личку с клиентом. */
export function tgLink(lead: Pick<Lead, "tg_id" | "tg_username">): string | undefined {
  if (lead.tg_username) return `https://t.me/${lead.tg_username}`;
  if (lead.tg_id) return `tg://user?id=${lead.tg_id}`;
  return undefined;
}

export function leadCard(lead: Lead): string {
  const s = STATUS[lead.status];
  const lines = [
    `<b>Заявка №${lead.id}</b>  ${s.icon} ${s.label}`,
    `<i>${esc(formatDate(lead.created_at))}</i>`,
    "",
    `👤 <b>${esc(lead.name)}</b>`,
    `📞 ${esc(lead.phone)}${lead.channel ? `  ·  ответить: ${esc(lead.channel)}` : ""}`,
  ];
  if (lead.topic) lines.push(`📌 ${esc(lead.topic)}`);
  const meta = [lead.amount && `💰 ${esc(lead.amount)}`, lead.urgency && `⏱ ${esc(lead.urgency)}`].filter(Boolean);
  if (meta.length) lines.push(meta.join("   "));
  if (lead.situation) lines.push("", `<blockquote>${esc(lead.situation)}</blockquote>`);
  lines.push("");
  if (lead.tg_id) {
    const label = lead.tg_username ? `@${esc(lead.tg_username)}` : esc(lead.tg_name ?? "профиль");
    lines.push(`✈️ Telegram: <a href="tg://user?id=${lead.tg_id}">${label}</a>`);
  } else {
    lines.push(`✈️ Telegram: клиент ещё не нажал Start в боте`);
  }
  return lines.join("\n");
}

export function leadKeyboard(lead: Lead): Keyboard {
  const kb: Keyboard = [];
  const contact: Keyboard[number] = [];
  const link = tgLink(lead);
  if (link) contact.push({ text: "✉️ Написать в Telegram", url: link });
  else contact.push({ text: "✈️ Найти по номеру", url: `https://t.me/+${digits(lead.phone)}` });
  if (lead.channel === "WhatsApp") contact.push({ text: "💬 WhatsApp", url: `https://wa.me/${digits(lead.phone)}` });
  kb.push(contact);

  const statusRow = (Object.keys(STATUS) as LeadStatus[])
    .filter((k) => k !== lead.status)
    .map((k) => ({ text: `${STATUS[k].icon} ${STATUS[k].label}`, callback_data: `s:${lead.id}:${k}` }));
  kb.push(statusRow);
  kb.push([
    { text: "◀️ К списку", callback_data: "L:a:0" },
    { text: "🏠 Меню", callback_data: "m" },
  ]);
  return kb;
}

export function menuText(counts: { new: number; work: number; total: number }): string {
  return [
    "<b>Ульяна · заявки</b>",
    "",
    `🆕 Новых: <b>${counts.new}</b>`,
    `🟢 В работе: <b>${counts.work}</b>`,
    `📥 Всего: <b>${counts.total}</b>`,
    "",
    counts.total === 0 ? "Заявок пока нет. Как только клиент отправит анкету, она придёт сюда." : "Выберите действие.",
  ].join("\n");
}

export function menuKeyboard(newCount: number): Keyboard {
  return [
    [
      { text: `🆕 Новые${newCount ? ` (${newCount})` : ""}`, callback_data: "L:n:0" },
      { text: "📋 Все заявки", callback_data: "L:a:0" },
    ],
    [
      { text: "📊 Статистика", callback_data: "T" },
      { text: "⚙️ Настройки", callback_data: "S" },
    ],
  ];
}

const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export const PAGE_SIZE = 6;

export function listText(filter: Filter, page: number, pages: number, total: number): string {
  const title = filter === "a" ? "Все заявки" : `${STATUS[filterToStatus(filter)!].icon} ${STATUS[filterToStatus(filter)!].label}`;
  if (!total) return `<b>${title}</b>\n\nЗдесь пока пусто.`;
  return `<b>${title}</b>  ·  ${total}\nСтраница ${page + 1} из ${pages}`;
}

export function listKeyboard(leads: Lead[], filter: Filter, page: number, pages: number): Keyboard {
  const kb: Keyboard = [];
  for (const l of leads) {
    kb.push([
      {
        text: `${STATUS[l.status].icon} №${l.id} · ${short(l.name, 14)} · ${short(l.topic || "без темы", 18)}`,
        callback_data: `c:${l.id}`,
      },
    ]);
  }
  if (pages > 1) {
    kb.push([
      { text: "‹", callback_data: `L:${filter}:${Math.max(0, page - 1)}` },
      { text: `${page + 1}/${pages}`, callback_data: "x" },
      { text: "›", callback_data: `L:${filter}:${Math.min(pages - 1, page + 1)}` },
    ]);
  }
  kb.push(
    FILTERS.map((f) => ({
      text: `${f === filter ? "• " : ""}${f === "a" ? "Все" : STATUS[filterToStatus(f)!].icon}`,
      callback_data: `L:${f}:0`,
    }))
  );
  kb.push([{ text: "🏠 Меню", callback_data: "m" }]);
  return kb;
}

export function statsText(s: {
  total: number;
  day: number;
  week: number;
  linked: number;
  byStatus: Partial<Record<LeadStatus, number>>;
  topics: { topic: string; n: number }[];
}): string {
  const pct = s.total ? Math.round((s.linked / s.total) * 100) : 0;
  const lines = [
    "<b>📊 Статистика</b>",
    "",
    `За сутки: <b>${s.day}</b>`,
    `За неделю: <b>${s.week}</b>`,
    `Всего: <b>${s.total}</b>`,
    "",
    ...(Object.keys(STATUS) as LeadStatus[]).map((k) => `${STATUS[k].icon} ${STATUS[k].label}: ${s.byStatus[k] ?? 0}`),
    "",
    `✈️ Подтвердили Telegram: ${s.linked} (${pct}%)`,
  ];
  if (s.topics.length) {
    lines.push("", "<b>Частые темы</b>");
    for (const t of s.topics) lines.push(`• ${esc(t.topic)}: ${t.n}`);
  }
  return lines.join("\n");
}

export function settingsText(admin: Admin): string {
  return [
    "<b>⚙️ Настройки</b>",
    "",
    `Роль: ${admin.role === "owner" ? "владелец" : "администратор"}`,
    `Уведомления о новых заявках: <b>${admin.notify ? "включены" : "выключены"}</b>`,
  ].join("\n");
}

export function settingsKeyboard(admin: Admin): Keyboard {
  const kb: Keyboard = [
    [{ text: admin.notify ? "🔔 Уведомления: включены" : "🔕 Уведомления: выключены", callback_data: "N" }],
  ];
  if (admin.role === "owner") kb.push([{ text: "👥 Администраторы", callback_data: "A" }]);
  kb.push([{ text: "🏠 Меню", callback_data: "m" }]);
  return kb;
}

export function adminsText(admins: Admin[]): string {
  const rows = admins.map(
    (a) => `${a.role === "owner" ? "👑" : "👤"} ${esc(a.name)}${a.username ? ` (@${esc(a.username)})` : ""}`
  );
  return ["<b>👥 Администраторы</b>", "", ...rows, "", "Новый администратор подключается по одноразовой ссылке-приглашению."].join("\n");
}

export function adminsKeyboard(admins: Admin[]): Keyboard {
  const kb: Keyboard = [[{ text: "➕ Пригласить администратора", callback_data: "I" }]];
  for (const a of admins.filter((x) => x.role !== "owner")) {
    kb.push([{ text: `🗑 Удалить: ${short(a.name, 24)}`, callback_data: `R:${a.tg_id}` }]);
  }
  kb.push([{ text: "◀️ Назад", callback_data: "S" }]);
  return kb;
}
