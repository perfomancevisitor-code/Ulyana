import { after } from "next/server";
import { insertLead } from "@/lib/db";
import { getBotUsername } from "@/lib/telegram/api";
import { notifyNewLead } from "@/lib/telegram/bot";

export const runtime = "nodejs";

const MAX_LEN = 2000;
const FIELDS = ["name", "topic", "situation", "amount", "urgency", "phone", "channel"] as const;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const answers = (body as { answers?: Record<string, unknown> })?.answers;
  if (!answers || typeof answers !== "object") {
    return Response.json({ ok: false, error: "no_answers" }, { status: 400 });
  }

  const clean = Object.fromEntries(
    FIELDS.map((k) => [k, typeof answers[k] === "string" ? (answers[k] as string).trim().slice(0, MAX_LEN) : ""])
  ) as Record<(typeof FIELDS)[number], string>;

  if (!clean.name || clean.phone.replace(/\D/g, "").length < 10) {
    return Response.json({ ok: false, error: "missing_fields" }, { status: 422 });
  }

  try {
    const { id, token } = insertLead(clean);
    // Уведомление админам уходит после ответа клиенту, сбой Telegram не ломает отправку анкеты.
    after(() => notifyNewLead(id).catch((e) => console.error("[lead] notify:", e)));
    const bot = await Promise.race([getBotUsername(), new Promise<null>((r) => setTimeout(() => r(null), 2500))]);
    // Ссылка привязки: клиент жмёт Start, и Ульяна видит его аккаунт Telegram.
    return Response.json({ ok: true, id, telegramUrl: bot ? `https://t.me/${bot}?start=l_${token}` : null });
  } catch (e) {
    console.error("[lead] db error", e);
    return Response.json({ ok: false, error: "db_error" }, { status: 500 });
  }
}
