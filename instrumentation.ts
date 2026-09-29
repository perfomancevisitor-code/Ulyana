// Запускает Telegram-бота вместе с сервером Next. Вызывается один раз при старте процесса.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (!process.env.TELEGRAM_BOT_TOKEN) return;

  const { startTelegramBot } = await import("./lib/telegram/poller");
  startTelegramBot(); // без await: цикл polling бесконечный, register должен завершиться
}
