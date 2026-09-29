// Сценарий анкеты-чата. Вопросы, варианты и тексты бота правятся здесь.

export type Goal = "form" | "consult";
export type Answers = Record<string, string>;

export type Step = {
  id: string;
  label: string; // подпись в итоговой карточке
  kind: "text" | "choice";
  ask: (a: Answers) => string;
  placeholder: string;
  options?: string[];
  validate?: (v: string) => string | null;
  format?: (v: string) => string;
};

const topicFollowUp: Record<string, string> = {
  "Банкротство физлица":
    "Понимаю. Расскажите коротко: сколько у вас кредиторов, есть ли просрочки или уже идут суды?",
  "Банкротство компании":
    "Понял. Опишите ситуацию: на какой стадии компания, есть ли требования к директору или участникам?",
  "Арбитражный спор":
    "Понял. Опишите спор в двух-трёх предложениях: кто вторая сторона и чего вы хотите добиться?",
  "Исковое заявление":
    "Хорошо. О чём будет иск и к кому? Если уже была претензия, напишите, чем она закончилась.",
  "Ходатайство или жалоба":
    "Понял. На каком этапе дело и что нужно: отсрочка, обеспечительные меры или обжалование решения?",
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

export function buildSteps(goal: Goal): Step[] {
  const steps: Step[] = [
    {
      id: "name",
      label: "Имя",
      kind: "text",
      ask: () =>
        goal === "consult"
          ? "Здравствуйте! Я помощник Ульяны и помогу записаться на консультацию. Задам несколько коротких вопросов. Как к вам обращаться?"
          : "Здравствуйте! Я помощник Ульяны. Задам несколько коротких вопросов, это займёт около двух минут. Как к вам обращаться?",
      placeholder: "Ваше имя",
      validate: (v) => (v.trim().length >= 2 ? null : "Напишите, пожалуйста, имя хотя бы из двух букв."),
      format: capitalize,
    },
    {
      id: "topic",
      label: "Вопрос",
      kind: "choice",
      ask: (a) => `Приятно познакомиться, ${a.name}. С каким вопросом обращаетесь?`,
      placeholder: "Выберите вариант или напишите свой",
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
      ask: (a) =>
        topicFollowUp[a.topic] ??
        "Понял. Опишите ситуацию в двух-трёх предложениях: что произошло и какой результат вам нужен?",
      placeholder: "Опишите ситуацию своими словами",
      validate: (v) =>
        v.trim().length >= 15
          ? null
          : "Расскажите чуть подробнее, хотя бы пару предложений. Так Ульяна сразу поймёт суть.",
    },
    {
      id: "amount",
      label: "Сумма",
      kind: "choice",
      ask: () => "Спасибо, это важно. Какая сумма долга или требований, примерно?",
      placeholder: "Выберите вариант или напишите сумму",
      options: ["До 500 тыс. ₽", "От 500 тыс. до 3 млн ₽", "От 3 до 10 млн ₽", "Больше 10 млн ₽", "Пока не знаю"],
    },
    {
      id: "urgency",
      label: "Срочность",
      kind: "choice",
      ask: () => "Насколько срочно нужна помощь?",
      placeholder: "Выберите вариант или напишите свой",
      options: ["Суд уже идёт", "В течение недели", "Пока собираю информацию"],
    },
  ];

  if (goal === "consult") {
    steps.push({
      id: "format",
      label: "Формат",
      kind: "choice",
      ask: () => "Как удобнее провести консультацию?",
      placeholder: "Выберите формат",
      options: ["Видеозвонок", "По телефону", "Встреча в офисе"],
    });
  }

  steps.push(
    {
      id: "phone",
      label: "Телефон",
      kind: "text",
      ask: (a) => `Почти готово, ${a.name}. Оставьте номер телефона, чтобы Ульяна могла с вами связаться.`,
      placeholder: "+7 900 000-00-00",
      validate: (v) => {
        const d = digits(v);
        return d.length === 10 || (d.length === 11 && /^[78]/.test(d))
          ? null
          : "Кажется, в номере не хватает цифр. Напишите его в формате +7 900 000-00-00.";
      },
      format: formatPhone,
    },
    {
      id: "channel",
      label: "Связь",
      kind: "choice",
      ask: () => "И последнее: где вам удобнее получить ответ?",
      placeholder: "Выберите вариант",
      options: ["Telegram", "WhatsApp", "Звонок"],
    }
  );

  return steps;
}

export function channelPhrase(channel: string) {
  if (channel === "Telegram") return "в Telegram";
  if (channel === "WhatsApp") return "в WhatsApp";
  if (channel === "Звонок") return "по телефону";
  return "удобным для вас способом";
}
