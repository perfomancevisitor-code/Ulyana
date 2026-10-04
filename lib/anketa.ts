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

/**
 * Телефон: российский номер в любом виде (8 900…, +7 900…, 900…) приводится к +7 (900) 123-45-67.
 * Иностранный номер принимается, если он начинается с + и в нём 10–15 цифр.
 * Возвращает null, если номер не распознан.
 */
export function normalizePhone(raw: string): string | null {
  const v = raw.trim();
  if (!/^[+\d\s()-]+$/.test(v)) return null;
  let d = v.replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("9")) d = "7" + d;
  if (d.length === 11 && (d.startsWith("7") || d.startsWith("8"))) {
    d = "7" + d.slice(1);
    return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }
  if (v.startsWith("+") && d.length >= 10 && d.length <= 15) return `+${d}`;
  return null;
}

/** Проверка контакта под выбранный способ связи. Используется и в анкете, и на сервере. */
export function contactError(channel: string, value: string): string | null {
  if (channel === "Telegram") {
    return TELEGRAM_RE.test(value.trim())
      ? null
      : "Укажите ник в формате @username: с собакой в начале, латиницей, от 5 символов";
  }
  return normalizePhone(value) ? null : "Укажите номер полностью, например +7 900 123-45-67";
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
    hint: "Напишу вам в WhatsApp на этот номер",
    placeholder: "+7 900 123-45-67",
  },
  "Звонок по телефону": {
    label: "Телефон",
    question: "Ваш телефон для связи",
    hint: "Позвоню в рабочее время, номер никуда не передаётся",
    placeholder: "+7 900 123-45-67",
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
