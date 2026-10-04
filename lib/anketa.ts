// Сценарий анкеты. Вопросы, подсказки и варианты ответов правятся здесь.

export type Answers = Record<string, string>;

export type Step = {
  id: string;
  label: (a: Answers) => string; // подпись в итоговой карточке
  kind: "text" | "choice";
  question: (a: Answers) => string;
  hint?: (a: Answers) => string;
  placeholder: (a: Answers) => string;
  options?: string[];
  validate?: (v: string, a: Answers) => string | null;
  format?: (v: string, a: Answers) => string;
};

const situationHint: Record<string, string> = {
  "Банкротство физлица": "Сколько у вас кредиторов, есть ли просрочки или уже идут суды?",
  "Банкротство компании": "На какой стадии компания, есть ли требования к директору или участникам?",
  "Арбитражный спор": "Кто вторая сторона и чего вы хотите добиться?",
  "Исковое заявление": "О чём будет иск и к кому? Если была претензия, чем она закончилась?",
  "Ходатайство или жалоба": "На каком этапе дело: нужна отсрочка, обеспечительные меры или обжалование?",
};

/** Ник Telegram: обязательно с @, 5-32 символа, латиница/цифры/_, начинается с буквы. */
export const TELEGRAM_RE = /^@[A-Za-z][A-Za-z0-9_]{4,31}$/;

// Способы связи. Порядок = порядок кнопок в анкете.
export const CHANNELS = ["Telegram", "WhatsApp", "Звонок по телефону"] as const;
export type Channel = (typeof CHANNELS)[number];
export const isChannel = (v: string): v is Channel => (CHANNELS as readonly string[]).includes(v);

/** Номер без кода страны: 10 цифр, первая 3–9 (коды 0, 1, 2 в России и Казахстане не используются). */
const NATIONAL_RE = /^[3-9]\d{9}$/;

/**
 * Телефон только с кодом +7. Принимает +7 (916) 555-12-34, 8 916 555 12 34 или 916 555 12 34
 * и приводит к +7 (916) 555-12-34. Любой другой код страны (+1, +44 …) и неполные номера дают null.
 */
export function normalizePhone(raw: string): string | null {
  const v = raw.trim();
  if (!/^[+\d\s()-]+$/.test(v)) return null;
  const d = v.replace(/\D/g, "");
  let national: string;
  if (v.startsWith("+")) {
    if (!d.startsWith("7")) return null;
    national = d.slice(1);
  } else if (d.length === 11 && (d.startsWith("7") || d.startsWith("8"))) {
    national = d.slice(1);
  } else {
    national = d;
  }
  if (!NATIONAL_RE.test(national)) return null;
  return `+7 (${national.slice(0, 3)}) ${national.slice(3, 6)}-${national.slice(6, 8)}-${national.slice(8, 10)}`;
}

/**
 * Маска поля телефона: префикс «+7 » всегда на месте, дальше до 10 цифр в виде (916) 555-12-34.
 * Вставка «8 916…», «+7 916…» или «916…» тоже превращается в аккуратный номер.
 */
export function maskPhone(raw: string): string {
  const t = raw.trimStart();
  // Номер с другим кодом страны (+1, +44 …) не принимаем: поле остаётся с одним «+7 »
  if (t.startsWith("+") && !t.startsWith("+7")) return "+7 ";
  let d = raw.replace(/\D/g, "");
  // Поле уже начинается с «+7 », эта семёрка не цифра номера. Так же отбрасываем 7/8 из вставленного номера.
  if (raw.trimStart().startsWith("+7") || (d.length >= 11 && (d[0] === "7" || d[0] === "8"))) d = d.slice(1);
  const n = d.slice(0, 10);
  let out = "+7 ";
  if (n.length > 0) out += "(" + n.slice(0, 3);
  if (n.length > 3) out += ") " + n.slice(3, 6);
  if (n.length > 6) out += "-" + n.slice(6, 8);
  if (n.length > 8) out += "-" + n.slice(8, 10);
  return out;
}

/** Проверка контакта под выбранный способ связи. Используется и в анкете, и на сервере. */
export function contactError(channel: string, value: string): string | null {
  if (channel === "Telegram") {
    return TELEGRAM_RE.test(value.trim())
      ? null
      : "Укажите ник в формате @username: с собакой в начале, латиницей, от 5 символов";
  }
  return normalizePhone(value)
    ? null
    : "Введите 10 цифр после +7, например (916) 555-12-34. Другие коды стран не принимаем";
}

export const formatContact = (channel: string, value: string): string =>
  channel === "Telegram" ? value.trim() : (normalizePhone(value) ?? value.trim());

const capitalize = (v: string) => {
  const t = v.trim().replace(/\s+/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const contactCopy: Record<Channel, { label: string; question: string; hint: string; placeholder: string }> = {
  Telegram: {
    label: "Telegram",
    question: "Ваш Telegram для связи",
    hint: "Ник начинается с @, например @ivan_petrov",
    placeholder: "@username",
  },
  WhatsApp: {
    label: "WhatsApp",
    question: "Номер, к которому привязан WhatsApp",
    hint: "Только российские номера: +7 уже стоит, введите 10 цифр",
    placeholder: "+7 (916) 555-12-34",
  },
  "Звонок по телефону": {
    label: "Телефон",
    question: "Ваш телефон для связи",
    hint: "Только российские номера: +7 уже стоит, введите 10 цифр",
    placeholder: "+7 (916) 555-12-34",
  },
};

const copyFor = (a: Answers) => contactCopy[isChannel(a.channel) ? a.channel : "Telegram"];

export const steps: Step[] = [
  {
    id: "name",
    label: () => "Имя",
    kind: "text",
    question: () => "Как вас зовут?",
    hint: () => "Так мне будет проще к вам обратиться",
    placeholder: () => "Ваше имя",
    validate: (v) => (v.trim().length >= 2 ? null : "Напишите имя хотя бы из двух букв"),
    format: capitalize,
  },
  {
    id: "topic",
    label: () => "Вопрос",
    kind: "choice",
    question: (a) => `${a.name}, с каким вопросом обращаетесь?`,
    hint: () => "Выберите вариант или напишите свой",
    placeholder: () => "Или напишите своими словами",
    options: [
      "Банкротство физлица",
      "Банкротство компании",
      "Арбитражный спор",
      "Исковое заявление",
      "Ходатайство или жалоба",
      "Другое",
    ],
  },
  {
    id: "situation",
    label: () => "Ситуация",
    kind: "text",
    question: () => "Опишите ситуацию",
    hint: (a) => situationHint[a.topic] ?? "Что произошло и какой результат вам нужен?",
    placeholder: () => "Пара предложений своими словами",
    validate: (v) =>
      v.trim().length >= 15 ? null : "Расскажите чуть подробнее, хотя бы пару предложений",
  },
  {
    id: "amount",
    label: () => "Сумма",
    kind: "choice",
    question: () => "Какая сумма долга или требований?",
    hint: () => "Примерно, точная цифра не нужна",
    placeholder: () => "Или напишите сумму",
    options: ["До 500 тыс. ₽", "От 500 тыс. до 3 млн ₽", "От 3 до 10 млн ₽", "Больше 10 млн ₽", "Пока не знаю"],
  },
  {
    id: "urgency",
    label: () => "Срочность",
    kind: "choice",
    question: () => "Насколько срочно нужна помощь?",
    placeholder: () => "Или напишите свой вариант",
    options: ["Суд уже идёт", "В течение недели", "Пока собираю информацию"],
  },
  {
    id: "channel",
    label: () => "Связь",
    kind: "choice",
    question: () => "Как с вами удобнее связаться?",
    hint: () => "Выберите один из вариантов",
    placeholder: () => "Выберите вариант ниже",
    options: [...CHANNELS],
    // Принимаем и набранное вручную («телеграм», «ватсап», «позвонить»), если его можно узнать.
    validate: (v) => (pickChannel(v) ? null : "Выберите Telegram, WhatsApp или звонок"),
    format: (v) => pickChannel(v) ?? v,
  },
  {
    id: "contact",
    label: (a) => copyFor(a).label,
    kind: "text",
    question: (a) => copyFor(a).question,
    hint: (a) => copyFor(a).hint,
    placeholder: (a) => copyFor(a).placeholder,
    validate: (v, a) => contactError(a.channel, v),
    format: (v, a) => formatContact(a.channel, v),
  },
];

function pickChannel(v: string): Channel | null {
  const t = v.trim().toLowerCase();
  if (/^(telegram|телеграм|тг|tg)/.test(t)) return "Telegram";
  if (/^(whatsapp|ватсап|вотсап|вацап|watsapp|wa)/.test(t)) return "WhatsApp";
  if (/(звон|телефон|позвон)/.test(t)) return "Звонок по телефону";
  return null;
}
