import { TelegramError, hasBot, tg, type TgUpdate } from "./api";
import { deliverPending, handleUpdate } from "./bot";

// Long polling: бот сам забирает апдейты у Telegram, публичный адрес и HTTPS не нужны.
// Работает внутри процесса Next (см. instrumentation.ts), поэтому сайту нужен обычный
// постоянно запущенный Node-сервер (VPS, Docker), а не serverless.

const g = globalThis as unknown as { __tgPolling?: boolean };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function startTelegramBot() {
  if (g.__tgPolling || !hasBot()) return;
  g.__tgPolling = true;
  void run();
  // Фоновая досылка заявок: подстраховка на случай сбоя сети или заявки до первого Start.
  setInterval(() => void deliverPending().catch(() => undefined), 10_000);
}

async function run() {
  try {
    const me = await tg<{ username?: string }>("getMe");
    console.log(`[bot] запущен: @${me.username}`);
    // Polling и webhook несовместимы: снимаем webhook, если он был.
    await tg("deleteWebhook", { drop_pending_updates: false });
    await tg("setMyCommands", {
      commands: [
        { command: "start", description: "Открыть меню" },
        { command: "leads", description: "Список заявок" },
        { command: "stats", description: "Статистика" },
      ],
    }).catch(() => undefined);
  } catch (e) {
    console.error("[bot] не удалось запуститься:", (e as Error).message);
    g.__tgPolling = false;
    return;
  }

  let offset = 0;
  let failures = 0;
  for (;;) {
    try {
      const updates = await tg<TgUpdate[]>("getUpdates", {
        offset,
        timeout: 25,
        allowed_updates: ["message", "callback_query"],
      });
      failures = 0;
      for (const u of updates) {
        offset = u.update_id + 1;
        await handleUpdate(u);
      }
    } catch (e) {
      failures++;
      const conflict = e instanceof TelegramError && e.code === 409;
      const cause = (e as { cause?: { code?: string; message?: string } }).cause;
      console.error(
        `[bot] ошибка polling${conflict ? " (409: бот уже запущен в другом процессе)" : ""}:`,
        (e as Error).message,
        cause ? `(${cause.code ?? cause.message})` : ""
      );
      await sleep(Math.min(30_000, 2000 * failures));
    }
  }
}
