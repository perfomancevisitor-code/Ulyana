// Тонкий клиент Telegram Bot API на fetch. Токен берётся из TELEGRAM_BOT_TOKEN (.env.local).
// TELEGRAM_API_BASE нужен только для тестов с поддельным сервером.

export type TgUser = {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
};

export type TgMessage = {
  message_id: number;
  from?: TgUser;
  chat: { id: number; type: string };
  text?: string;
};

export type TgCallbackQuery = {
  id: string;
  from: TgUser;
  message?: TgMessage;
  data?: string;
};

export type TgUpdate = {
  update_id: number;
  message?: TgMessage;
  callback_query?: TgCallbackQuery;
};

export type Button = { text: string; callback_data?: string; url?: string };
export type Keyboard = Button[][];

export class TelegramError extends Error {
  constructor(
    public method: string,
    public code: number,
    description: string
  ) {
    super(`${method}: ${description}`);
  }
}

export const hasBot = () => Boolean(process.env.TELEGRAM_BOT_TOKEN);

export async function tg<T = unknown>(
  method: string,
  params: Record<string, unknown> = {},
  signal?: AbortSignal
): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new TelegramError(method, 0, "TELEGRAM_BOT_TOKEN не задан");
  const base = process.env.TELEGRAM_API_BASE ?? "https://api.telegram.org";
  const res = await fetch(`${base}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal,
  });
  const json = (await res.json()) as { ok: boolean; result: T; error_code?: number; description?: string };
  if (!json.ok) throw new TelegramError(method, json.error_code ?? res.status, json.description ?? "unknown error");
  return json.result;
}

const markup = (kb?: Keyboard) => (kb ? { reply_markup: { inline_keyboard: kb } } : {});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Сеть до Telegram бывает нестабильной: повторяем при сетевых ошибках, 429 и 5xx. */
export async function tgRetry<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const delays = [600, 1800, 4000, 8000];
  for (let i = 0; ; i++) {
    try {
      return await tg<T>(method, params);
    } catch (e) {
      const retriable = !(e instanceof TelegramError) || e.code === 429 || e.code >= 500;
      if (!retriable || i >= delays.length) throw e;
      await sleep(delays[i]);
    }
  }
}

export const sendMessage = (chatId: number, text: string, kb?: Keyboard) =>
  tgRetry<TgMessage>("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...markup(kb),
  });

/** Редактирует сообщение; если нельзя (устарело, удалено), отправляет новое. */
export async function editOrSend(chatId: number, messageId: number | undefined, text: string, kb?: Keyboard) {
  if (messageId) {
    try {
      await tgRetry("editMessageText", {
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        ...markup(kb),
      });
      return;
    } catch (e) {
      if (e instanceof TelegramError && /not modified/i.test(e.message)) return;
    }
  }
  await sendMessage(chatId, text, kb);
}

export const answerCallback = (id: string, text?: string, alert = false) =>
  tgRetry("answerCallbackQuery", { callback_query_id: id, text, show_alert: alert }).catch(() => undefined);

// Имя бота нужно сайту для ссылки t.me/<bot>?start=... Кэшируем на время жизни процесса.
const g = globalThis as unknown as { __tgBotName?: Promise<string | null> };

export function getBotUsername(): Promise<string | null> {
  if (!hasBot()) return Promise.resolve(null);
  if (process.env.TELEGRAM_BOT_USERNAME) return Promise.resolve(process.env.TELEGRAM_BOT_USERNAME);
  return (g.__tgBotName ??= tg<{ username?: string }>("getMe")
    .then((me) => me.username ?? null)
    .catch(() => {
      g.__tgBotName = undefined;
      return null;
    }));
}
