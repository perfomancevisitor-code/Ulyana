// Сценарий анкеты. Вопросы, подсказки и варианты ответов правятся здесь.

export type Answers = Record<string, string>;

export type Step = {
  id: string;
  label: string; // подпись в итоговой карточке
  kind: "text" | "choice";
  question: (a: Answers) => string;
  hint?: (a: Answers) => string;
  placeholder: string;
  options?: string[];
  validate?: (v: string) => string | null;
  format?: (v: string) => string;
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

const capitalize = (v: string) => {
  const t = v.trim().replace(/\s+/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const steps: Step[] = [
  {
    id: "name",
    label: "Имя",
    kind: "text",
    question: () => "Как вас зовут?",
    hint: () => "Так Ульяне будет проще к вам обратиться",
    placeholder: "Ваше имя",
    validate: (v) => (v.trim().length >= 2 ? null : "Напишите имя хотя бы из двух букв"),
    format: capitalize,
  },
  {
    id: "topic",
    label: "Вопрос",
    kind: "choice",
    question: (a) => `${a.name}, с каким вопросом обращаетесь?`,
    hint: () => "Выберите вариант или напишите свой",
    placeholder: "Или напишите своими словами",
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
    label: "Ситуация",
    kind: "text",
    question: () => "Опишите ситуацию",
    hint: (a) => situationHint[a.topic] ?? "Что произошло и какой результат вам нужен?",
    placeholder: "Пара предложений своими словами",
    validate: (v) =>
      v.trim().length >= 15 ? null : "Расскажите чуть подробнее, хотя бы пару предложений",
  },
  {
    id: "amount",
    label: "Сумма",
    kind: "choice",
    question: () => "Какая сумма долга или требований?",
    hint: () => "Примерно, точная цифра не нужна",
    placeholder: "Или напишите сумму",
    options: ["До 500 тыс. ₽", "От 500 тыс. до 3 млн ₽", "От 3 до 10 млн ₽", "Больше 10 млн ₽", "Пока не знаю"],
  },
  {
    id: "urgency",
    label: "Срочность",
    kind: "choice",
    question: () => "Насколько срочно нужна помощь?",
    placeholder: "Или напишите свой вариант",
    options: ["Суд уже идёт", "В течение недели", "Пока собираю информацию"],
  },
  {
    id: "telegram",
    label: "Telegram",
    kind: "text",
    question: () => "Ваш Telegram для связи",
    hint: () => "Ульяна напишет вам первой. Ник начинается с @, например @ivan_petrov",
    placeholder: "@username",
    validate: (v) =>
      TELEGRAM_RE.test(v.trim())
        ? null
        : "Укажите ник в формате @username: с собакой в начале, латиницей, от 5 символов",
    format: (v) => v.trim(),
  },
];
