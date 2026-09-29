// Приём анкеты. Сейчас заявка только пишется в лог сервера.
// Следующий шаг: отправка в Telegram-бот или на почту (нужны токен/адрес).

const MAX_LEN = 2000;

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

  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(answers)) {
    if (typeof v === "string") clean[k.slice(0, 40)] = v.slice(0, MAX_LEN);
  }

  if (!clean.name || !clean.phone) {
    return Response.json({ ok: false, error: "missing_fields" }, { status: 422 });
  }

  console.log("[lead]", new Date().toISOString(), clean);
  return Response.json({ ok: true });
}
