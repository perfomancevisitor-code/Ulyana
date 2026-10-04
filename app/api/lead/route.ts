import { after } from "next/server";
import { insertLead } from "@/lib/db";
import { contactError, formatContact, isChannel } from "@/lib/anketa";
import { deliverPending } from "@/lib/telegram/bot";

export const runtime = "nodejs";

const MAX_LEN = 2000;
const FIELDS = ["name", "topic", "situation", "amount", "urgency", "channel", "contact"] as const;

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

  if (!clean.name || !isChannel(clean.channel) || contactError(clean.channel, clean.contact)) {
    return Response.json({ ok: false, error: "invalid_fields" }, { status: 422 });
  }

  try {
    const id = insertLead({ ...clean, channel: clean.channel, contact: formatContact(clean.channel, clean.contact) });
    // Уведомление админам уходит после ответа клиенту; если Telegram недоступен,
    // заявку досылает фоновый цикл бота. Клиент про бота ничего не знает.
    after(() => deliverPending().catch((e) => console.error("[lead] deliver:", e)));
    return Response.json({ ok: true, id });
  } catch (e) {
    console.error("[lead] db error", e);
    return Response.json({ ok: false, error: "db_error" }, { status: 500 });
  }
}
