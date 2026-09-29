import { insertLead } from "@/lib/db";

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
    const id = insertLead(clean);
    return Response.json({ ok: true, id });
  } catch (e) {
    console.error("[lead] db error", e);
    return Response.json({ ok: false, error: "db_error" }, { status: 500 });
  }
}
