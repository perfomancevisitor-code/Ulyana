"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowLeft, ArrowRight, CheckCircle } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { OriginButton } from "@/components/ui/origin-button";
import { PromptInput } from "@/components/ui/ai-chat-input";
import { PhoneInput } from "./phone-input";
import { maskPhone, steps, type Answers } from "@/lib/anketa";

/** Шаг «контакт» с номером телефона (WhatsApp или звонок): отдельное поле, «+7» стоит само. */
const isPhoneStep = (stepIndex: number, a: Answers) =>
  steps[stepIndex]?.id === "contact" && a.channel !== "Telegram" && !!a.channel;

// Последняя фраза после отправки: зависит от выбранного способа связи.
const doneText = (a: Answers) =>
  a.channel === "WhatsApp"
    ? `В течение рабочего дня я напишу вам в WhatsApp на ${a.contact}.`
    : a.channel === "Звонок по телефону"
      ? `В течение рабочего дня я позвоню вам на ${a.contact}.`
      : `В течение рабочего дня я свяжусь с вами в Telegram: ${a.contact}.`;

type Phase = "asking" | "review" | "sending" | "done";

const ease = [0.16, 1, 0.3, 1] as const;

// ---------------------------------------------------------------------------
// Вопрос: слова вылетают вверх по одному, новые прилетают снизу.
// dir = 1 при движении вперёд, -1 при возврате назад.

function makeWordVariants(reduce: boolean): Variants {
  return {
    enter: (dir: number) => ({
      opacity: 0,
      y: reduce ? 0 : 46 * dir,
      scale: reduce ? 1 : 0.96,
      filter: "blur(10px)",
    }),
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: { duration: 0.7, ease },
    },
    exit: (dir: number) => ({
      opacity: 0,
      y: reduce ? 0 : -46 * dir,
      scale: reduce ? 1 : 0.96,
      filter: "blur(10px)",
      transition: { duration: 0.42, ease: [0.5, 0, 0.75, 0] as const },
    }),
  };
}

function Question({
  text,
  hint,
  dir,
  reduce,
}: {
  text: string;
  hint?: string;
  dir: number;
  reduce: boolean;
}) {
  const word = makeWordVariants(reduce);
  const parent: Variants = {
    enter: {},
    show: { transition: { staggerChildren: 0.045, delayChildren: 0.12 } },
    exit: { transition: { staggerChildren: 0.02 } },
  };
  return (
    <motion.div
      custom={dir}
      variants={parent}
      initial="enter"
      animate="show"
      exit="exit"
      className="col-start-1 row-start-1 flex flex-col items-center justify-end text-center"
    >
      <h1 className="flex max-w-[18ch] flex-wrap justify-center gap-x-[0.28em] text-[clamp(1.9rem,4.6vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:max-w-[22ch]">
        {text.split(" ").map((w, i) => (
          <motion.span key={i} custom={dir} variants={word} className="inline-block">
            {w}
          </motion.span>
        ))}
      </h1>
      {hint && (
        <motion.p
          custom={dir}
          variants={word}
          className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink-2 md:text-[17px]"
        >
          {hint}
        </motion.p>
      )}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

export function AnketaFlow() {
  const reduce = useReducedMotion() ?? false;

  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Answers>({});
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [phase, setPhase] = useState<Phase>("asking");
  const [sendError, setSendError] = useState(false);

  const locked = useRef(false);
  const inputRef = useRef<HTMLDivElement>(null);
  const step = steps[index];

  const focusInput = useCallback(() => {
    inputRef.current?.querySelector<HTMLElement>("textarea, input")?.focus();
  }, []);

  // После смены вопроса возвращаем фокус в поле, чтобы можно было сразу печатать.
  useEffect(() => {
    if (phase !== "asking") return;
    const t = window.setTimeout(focusInput, reduce ? 50 : 650);
    return () => window.clearTimeout(t);
  }, [index, phase, focusInput, reduce]);

  const unlockLater = () => {
    window.setTimeout(() => {
      locked.current = false;
    }, reduce ? 60 : 520);
  };

  const submit = (raw: string) => {
    if (phase !== "asking" || locked.current) return;
    const text = raw.trim();
    if (!text) return;

    const problem = step.validate?.(text, answers) ?? null;
    if (problem) {
      setError(problem);
      setShake((n) => n + 1);
      // PromptInput очищает поле после отправки, возвращаем введённое.
      window.setTimeout(() => setValue(isPhoneStep(index, answers) ? maskPhone(text) : text), 0);
      return;
    }

    locked.current = true;
    setError(null);
    const nextAnswers = { ...answers, [step.id]: step.format ? step.format(text, answers) : text };
    setAnswers(nextAnswers);
    setValue("");
    setDir(1);
    if (index + 1 < steps.length) setIndex(index + 1);
    else setPhase("review");
    unlockLater();
  };

  const back = () => {
    if (index === 0 || phase !== "asking" || locked.current) return;
    locked.current = true;
    const prev = steps[index - 1];
    setDir(-1);
    setError(null);
    setIndex(index - 1);
    window.setTimeout(() => setValue(answers[prev.id] ?? ""), 0);
    unlockLater();
  };

  const send = async () => {
    setPhase("sending");
    setSendError(false);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setPhase("done");
    } catch {
      setPhase("review");
      setSendError(true);
    }
  };

  const restart = () => {
    setAnswers({});
    setValue("");
    setError(null);
    setSendError(false);
    setDir(-1);
    setIndex(0);
    setPhase("asking");
  };

  const asking = phase === "asking";
  const progress = asking ? index : steps.length;

  return (
    <div
      className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-paper"
      style={{
        backgroundImage:
          "radial-gradient(130% 95% at 50% 108%, #1f4fd8 0%, #4f7be8 16%, #9db8f5 34%, #d9e4fb 56%, #fbfcfe 84%)",
      }}
    >
      {/* Шапка */}
      <header className="relative z-20 mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-4 md:px-8 md:py-5">
        <div className="justify-self-start">
          <OriginButton href="/" className="h-10 gap-2 rounded-full px-4 text-[14px]">
            <ArrowLeft size={14} weight="bold" />
            <span className="hidden sm:inline">На главную</span>
            <span className="sm:hidden">Сайт</span>
          </OriginButton>
        </div>

        <div className="flex flex-col items-center gap-2">
          <p className="text-[13px] font-medium text-ink-2">
            {phase === "done"
              ? "Анкета отправлена"
              : asking
                ? `Вопрос ${index + 1} из ${steps.length}`
                : "Проверка анкеты"}
          </p>
          <div className="flex gap-1" aria-hidden>
            {steps.map((s, i) => (
              <span key={s.id} className="relative h-1 w-5 overflow-hidden rounded-full bg-cobalt/15 sm:w-8">
                <motion.span
                  className="absolute inset-0 origin-left rounded-full bg-cobalt"
                  initial={false}
                  animate={{ scaleX: i < progress ? 1 : 0 }}
                  transition={{ duration: 0.6, ease }}
                />
              </span>
            ))}
          </div>
        </div>

        <div className="justify-self-end">
          <AnimatePresence>
            {asking && index > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.35, ease }}
              >
                <OriginButton onClick={back} className="h-10 rounded-full px-4 text-[14px]">
                  <ArrowLeft size={14} weight="bold" />
                  Предыдущий
                </OriginButton>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Окно с вопросом */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-10">
        <AnimatePresence mode="wait" initial={false}>
          {asking ? (
            <motion.div
              key="asking"
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              className="flex w-full max-w-[640px] flex-col items-center"
            >
              {/* Вопрос улетает вверх, новый прилетает снизу. Обе версии в одной ячейке сетки. */}
              <div className="grid min-h-[210px] w-full items-end pb-9 md:min-h-[230px]">
                <AnimatePresence custom={dir} initial>
                  <Question
                    key={step.id}
                    text={step.question(answers)}
                    hint={step.hint?.(answers)}
                    dir={dir}
                    reduce={reduce}
                  />
                </AnimatePresence>
              </div>

              <motion.div
                key={shake}
                animate={shake ? { x: [0, -9, 8, -5, 3, 0] } : undefined}
                transition={{ duration: 0.45 }}
                className="w-full"
              >
                {isPhoneStep(index, answers) ? (
                  <PhoneInput
                    ref={inputRef}
                    className="mx-auto"
                    value={value}
                    onChange={(v) => {
                      setValue(v);
                      if (error) setError(null);
                    }}
                    // В анкету уходит полный номер: «+7» стоит в поле само
                    onSubmit={(v) => submit(v ? `+7 ${v}` : "")}
                  />
                ) : (
                  <PromptInput
                    ref={inputRef}
                    className="mx-auto"
                    centered
                    value={value}
                    onChange={(v) => {
                      setValue(v);
                      if (error) setError(null);
                    }}
                    placeholder={step.placeholder(answers)}
                    onSubmit={(v) => submit(v)}
                    showModelSelector={false}
                    showEffort={false}
                    allowAttachments={false}
                    speechLang="ru-RU"
                    simulateVoiceFallback={false}
                    collapsedWidth={520}
                    expandedWidth={640}
                    hint="Enter, чтобы отправить"
                  />
                )}
              </motion.div>

              {/* Ошибка и варианты ответа */}
              <div className="mt-4 flex min-h-[118px] w-full flex-col items-center gap-4">
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.p
                      key={error}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="alert"
                      className="rounded-full bg-white/90 px-4 py-2 text-[14px] font-medium text-destructive shadow-sm"
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>

                {step.kind === "choice" && (
                  <motion.div
                    key={step.id}
                    initial="hidden"
                    animate="show"
                    variants={{
                      show: { transition: { staggerChildren: reduce ? 0 : 0.055, delayChildren: 0.35 } },
                    }}
                    className="flex flex-wrap justify-center gap-2"
                  >
                    {step.options!.map((opt) => (
                      <motion.div
                        key={opt}
                        variants={{
                          hidden: { opacity: 0, y: 14, scale: 0.94 },
                          show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease } },
                        }}
                      >
                        <OriginButton
                          onClick={() => submit(opt)}
                          className="h-11 rounded-full px-5 text-[15px] shadow-[0_10px_24px_-14px_rgba(22,58,158,0.6)]"
                        >
                          {opt}
                        </OriginButton>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : phase === "done" ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease }}
              className="flex max-w-[560px] flex-col items-center text-center"
            >
              <motion.span
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.2 }}
                className="grid size-16 place-items-center rounded-full bg-white text-cobalt shadow-[0_20px_40px_-20px_rgba(22,58,158,0.6)]"
              >
                <CheckCircle size={36} weight="fill" />
              </motion.span>
              <h1 className="mt-7 text-[clamp(1.9rem,4.4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-ink">
                Готово, {answers.name}
              </h1>
              <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-ink-2">
                Анкета у меня. {doneText(answers)}
              </p>
              <OriginButton href="/" variant="dark" className="mt-9">
                Вернуться на сайт
              </OriginButton>
            </motion.div>
          ) : (
            <motion.section
              key="review"
              initial={{ opacity: 0, y: 60, scale: 0.96, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -40 }}
              transition={{ duration: 0.75, ease }}
              className="w-full max-w-[560px] rounded-3xl bg-white p-6 shadow-[0_40px_80px_-40px_rgba(22,58,158,0.6)] md:p-8"
              aria-label="Проверка анкеты"
            >
              <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink md:text-[30px]">Проверьте анкету</h1>
              <dl className="mt-5">
                {steps.map((s, i) => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45, delay: 0.25 + i * 0.05, ease }}
                    className="grid grid-cols-[100px_1fr] gap-4 border-b border-line py-3 last:border-b-0 md:grid-cols-[130px_1fr]"
                  >
                    <dt className="text-[15px] text-muted-foreground">{s.label(answers)}</dt>
                    <dd className="whitespace-pre-wrap break-words text-[15px] font-medium text-ink">
                      {answers[s.id]}
                    </dd>
                  </motion.div>
                ))}
              </dl>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <OriginButton
                  variant="primary"
                  onClick={send}
                  loading={phase === "sending"}
                  className="flex-1 shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)]"
                >
                  {phase === "sending" ? "Отправляю..." : "Отправить анкету"}
                  {phase !== "sending" && <ArrowRight size={16} weight="bold" />}
                </OriginButton>
                <OriginButton onClick={restart} disabled={phase === "sending"}>
                  Заполнить заново
                </OriginButton>
              </div>
              {sendError && (
                <p className="mt-4 text-[14px] text-destructive" role="alert">
                  Не получилось отправить анкету. Проверьте интернет и попробуйте ещё раз.
                </p>
              )}
              <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
                Нажимая кнопку, вы соглашаетесь на обработку персональных данных.
              </p>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
