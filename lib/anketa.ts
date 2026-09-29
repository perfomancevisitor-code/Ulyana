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

export const digits = (v: string) => v.replace(/\D/g, "");

export function formatPhone(v: string) {
  let d = digits(v);
  if (d.length === 10) d = "7" + d;
  if (d.length === 11 && d.startsWith("8")) d = "7" + d.slice(1);
  if (d.length !== 11) return v.trim();
  return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
}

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
    id: "phone",
    label: "Телефон",
    kind: "text",
    question: () => "Оставьте номер телефона",
    hint: () => "Ульяна позвонит или напишет вам в течение рабочего дня",
    placeholder: "+7 900 000-00-00",
    validate: (v) => {
      const d = digits(v);
      return d.length === 10 || (d.length === 11 && /^[78]/.test(d))
        ? null
        : "В номере не хватает цифр, проверьте, пожалуйста";
    },
    format: formatPhone,
  },
  {
    id: "channel",
    label: "Связь",
    kind: "choice",
    question: () => "Где удобнее получить ответ?",
    placeholder: "Или напишите свой вариант",
    options: ["Telegram", "WhatsApp", "Звонок"],
  },
];

export function channelPhrase(channel: string) {
  if (channel === "Telegram") return "в Telegram";
  if (channel === "WhatsApp") return "в WhatsApp";
  if (channel === "Звонок") return "по телефону";
  return "удобным для вас способом";
}
