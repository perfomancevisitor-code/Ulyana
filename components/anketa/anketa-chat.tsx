"use client";

import Link from "next/link";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { ArrowLeft, ArrowCounterClockwise, CheckCircle } from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PromptInput } from "@/components/ui/ai-chat-input";
import { buildSteps, channelPhrase, type Answers, type Goal } from "@/lib/anketa";
import { cn } from "@/lib/utils";

type Msg =
  | { id: number; role: "bot"; text: string }
  | { id: number; role: "user"; text: string; layoutId?: string }
  | { id: number; role: "summary" }
  | { id: number; role: "done" };

type Phase = "asking" | "review" | "sending" | "done";

const ease = [0.16, 1, 0.3, 1] as const;
const WORD_STAGGER = 0.028;

// ---------------------------------------------------------------------------
// Текст бота «проявляется» по словам, как ответ нейросети.
function StreamText({ text, animate }: { text: string; animate: boolean }) {
  const words = text.split(" ");
  if (!animate) return <>{text}</>;
  return (
    <>
      {words.map((w, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, filter: "blur(4px)", y: 3 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          transition={{ duration: 0.35, delay: i * WORD_STAGGER, ease }}
          className="inline-block whitespace-pre"
        >
          {w + (i < words.length - 1 ? " " : "")}
        </motion.span>
      ))}
    </>
  );
}

function Avatar() {
  return (
    <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-cobalt text-[16px] font-bold leading-none text-white shadow-[0_8px_18px_-10px_rgba(31,79,216,0.8)]">
      У
    </span>
  );
}

function TypingBubble() {
  return (
    <motion.div
      key="typing"
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
      transition={{ duration: 0.35, ease }}
      className="flex items-start gap-3"
      aria-label="Помощник печатает"
    >
      <Avatar />
      <div className="flex h-[50px] items-center gap-1.5 rounded-[20px] rounded-tl-md border border-line bg-white px-5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-[7px] rounded-full bg-muted-foreground"
            animate={{ y: [0, -4, 0], opacity: [0.35, 1, 0.35] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
          />
        ))}
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

export function AnketaChat({ goal }: { goal: Goal }) {
  const reduce = useReducedMotion();
  const steps = useMemo(() => buildSteps(goal), [goal]);

  const [messages, setMessages] = useState<Msg[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [typing, setTyping] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  const [phase, setPhase] = useState<Phase>("asking");
  const [sendError, setSendError] = useState(false);
  const [lastAnimatedId, setLastAnimatedId] = useState(-1);

  const idRef = useRef(0);
  const timers = useRef<number[]>([]);
  const started = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  const nextId = () => ++idRef.current;
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, reduce ? Math.min(ms, 120) : ms));
  };

  // Бот «печатает», затем появляется сообщение, затем открывается ввод.
  const botSay = useCallback(
    (text: string, then?: () => void) => {
      setTyping(true);
      const typingMs = 650 + Math.min(text.length * 9, 900);
      later(() => {
        const id = nextId();
        setTyping(false);
        setLastAnimatedId(id);
        setMessages((m) => [...m, { id, role: "bot", text }]);
        const words = text.split(" ").length;
        later(() => then?.(), words * WORD_STAGGER * 1000 + 250);
      }, typingMs);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reduce]
  );

  const askStep = useCallback(
    (index: number, a: Answers) => {
      const step = steps[index];
      botSay(step.ask(a), () => setAwaiting(true));
    },
    [botSay, steps]
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    askStep(0, {});
    const t = timers.current;
    return () => {
      t.forEach(clearTimeout);
      timers.current = [];
      started.current = false;
    };
  }, [askStep]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages, typing, awaiting, reduce]);

  const step = steps[stepIndex];

  const submitAnswer = (raw: string, fromChip?: string) => {
    if (!awaiting || phase !== "asking") return;
    const value = raw.trim();
    if (!value) return;

    setAwaiting(false);
    setMessages((m) => [
      ...m,
      { id: nextId(), role: "user", text: value, layoutId: fromChip ? `chip-${step.id}-${fromChip}` : undefined },
    ]);

    const error = step.validate?.(value);
    if (error) {
      botSay(error, () => setAwaiting(true));
      return;
    }

    const formatted = step.format ? step.format(value) : value;
    const nextAnswers = { ...answers, [step.id]: formatted };
    setAnswers(nextAnswers);

    const next = stepIndex + 1;
    if (next < steps.length) {
      setStepIndex(next);
      askStep(next, nextAnswers);
    } else {
      setStepIndex(next);
      setPhase("review");
      botSay("Спасибо! Проверьте анкету перед отправкой. Если всё верно, нажмите «Отправить анкету».", () => {
        setMessages((m) => [...m, { id: nextId(), role: "summary" }]);
      });
    }
  };

  const send = async () => {
    setPhase("sending");
    setSendError(false);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, answers }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setPhase("done");
      botSay(
        `Анкета у Ульяны, ${answers.name}. Она изучит ситуацию и свяжется с вами ${channelPhrase(answers.channel)} в течение рабочего дня.`,
        () => setMessages((m) => [...m, { id: nextId(), role: "done" }])
      );
    } catch {
      setPhase("review");
      setSendError(true);
    }
  };

  const restart = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setMessages([]);
    setAnswers({});
    setStepIndex(0);
    setAwaiting(false);
    setTyping(false);
    setPhase("asking");
    setSendError(false);
    askStep(0, {});
  };

  const answeredCount = Math.min(stepIndex, steps.length);
  let lastBotIndex = -1;
  messages.forEach((m, i) => {
    if (m.role === "bot") lastBotIndex = i;
  });
  const showChips = phase === "asking" && awaiting && step?.kind === "choice";

  return (
    <div className="flex h-[100dvh] flex-col bg-paper">
      {/* Шапка с прогрессом */}
      <header className="relative z-20 border-b border-line bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto grid h-[72px] max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 md:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 justify-self-start text-[15px] font-medium text-ink-2 transition-colors hover:text-cobalt"
          >
            <ArrowLeft size={16} weight="bold" />
            <span className="hidden sm:inline">На главную</span>
          </Link>
          <div className="flex flex-col items-center gap-2">
            <p className="text-[13px] font-medium text-muted-foreground">
              {phase === "asking"
                ? `${goal === "consult" ? "Запись на консультацию" : "Анкета"}, вопрос ${Math.min(stepIndex + 1, steps.length)} из ${steps.length}`
                : phase === "done"
                  ? "Анкета отправлена"
                  : "Проверка анкеты"}
            </p>
            <div className="flex gap-1" aria-hidden>
              {steps.map((s, i) => (
                <span key={s.id} className="relative h-1 w-5 overflow-hidden rounded-full bg-line sm:w-7">
                  <motion.span
                    className="absolute inset-0 origin-left rounded-full bg-cobalt"
                    initial={false}
                    animate={{ scaleX: i < answeredCount ? 1 : 0 }}
                    transition={{ duration: 0.6, ease }}
                  />
                </span>
              ))}
            </div>
          </div>
          <p className="hidden justify-self-end text-[13px] text-muted-foreground md:block">Отвечу в течение дня</p>
        </div>
      </header>

      {/* Лента сообщений */}
      <main className="relative flex-1 overflow-y-auto">
        <div
          aria-hidden
          className="pointer-events-none fixed left-1/2 top-24 -z-0 size-[520px] -translate-x-1/2 rounded-full bg-cobalt-soft/60 blur-3xl"
        />
        <LayoutGroup>
          <div className="relative mx-auto flex max-w-[720px] flex-col gap-4 px-4 pb-10 pt-10 md:gap-5 md:pt-14" aria-live="polite">
            {messages.map((m, i) => {
              const isOld = i < messages.length - 3 && phase === "asking";
              if (m.role === "bot") {
                return (
                  <motion.div
                    key={m.id}
                    layout="position"
                    initial={reduce ? false : { opacity: 0, y: 18, scale: 0.97, filter: "blur(6px)" }}
                    animate={{ opacity: isOld ? 0.5 : 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    transition={{ duration: 0.55, ease }}
                    className="flex items-start gap-3"
                  >
                    <Avatar />
                    <div className="max-w-[min(560px,85%)] rounded-[20px] rounded-tl-md border border-line bg-white px-5 py-3.5 text-[16px] leading-relaxed text-ink shadow-[0_14px_30px_-26px_rgba(22,58,158,0.5)]">
                      <StreamText text={m.text} animate={!reduce && m.id === lastAnimatedId && i === lastBotIndex} />
                    </div>
                  </motion.div>
                );
              }
              if (m.role === "user") {
                return (
                  <motion.div
                    key={m.id}
                    layout="position"
                    initial={m.layoutId || reduce ? false : { opacity: 0, x: 24, scale: 0.94 }}
                    animate={{ opacity: isOld ? 0.5 : 1, x: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="flex justify-end"
                  >
                    <motion.div
                      layoutId={m.layoutId}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="max-w-[85%] whitespace-pre-wrap break-words rounded-[20px] rounded-tr-md bg-cobalt px-5 py-3.5 text-[16px] font-medium leading-relaxed text-white shadow-[0_14px_28px_-16px_rgba(31,79,216,0.7)]"
                    >
                      {m.text}
                    </motion.div>
                  </motion.div>
                );
              }
              if (m.role === "summary") {
                return (
                  <SummaryCard
                    key={m.id}
                    steps={steps.map((s) => ({ id: s.id, label: s.label }))}
                    answers={answers}
                    phase={phase}
                    error={sendError}
                    onSend={send}
                    onRestart={restart}
                  />
                );
              }
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease }}
                  className="flex flex-col items-center gap-4 pt-6 text-center"
                >
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
                    className="grid size-14 place-items-center rounded-full bg-cobalt-soft text-cobalt"
                  >
                    <CheckCircle size={30} weight="fill" />
                  </motion.span>
                  <Link
                    href="/"
                    className="inline-flex h-12 items-center rounded-xl bg-ink px-7 text-[15px] font-medium text-white transition-colors hover:bg-cobalt"
                  >
                    Вернуться на сайт
                  </Link>
                </motion.div>
              );
            })}

            <AnimatePresence>{typing && <TypingBubble />}</AnimatePresence>

            {/* Варианты ответа: выбранный «перелетает» в сообщение пользователя */}
            <AnimatePresence mode="popLayout">
              {showChips && (
                <motion.div
                  key={`chips-${step.id}`}
                  className="flex flex-wrap gap-2 pl-[46px]"
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  variants={{ show: { transition: { staggerChildren: reduce ? 0 : 0.05 } } }}
                >
                  {step.options!.map((opt) => (
                    <motion.button
                      key={opt}
                      type="button"
                      layoutId={`chip-${step.id}-${opt}`}
                      variants={{
                        hidden: { opacity: 0, y: 10, scale: 0.94 },
                        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease } },
                      }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => submitAnswer(opt, opt)}
                      className="rounded-full border border-line bg-white px-4 py-2.5 text-[14px] font-medium text-ink-2 shadow-[0_8px_20px_-16px_rgba(22,58,158,0.6)] transition-colors hover:border-cobalt/40 hover:bg-cobalt-soft hover:text-cobalt-deep"
                    >
                      {opt}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={endRef} className="h-2" />
          </div>
        </LayoutGroup>
      </main>

      {/* Поле ввода */}
      <AnimatePresence>
        {phase === "asking" && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.5, ease }}
            className="relative z-20 flex justify-center px-4 pb-6 pt-3 md:pb-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 -top-10 bottom-0 bg-gradient-to-t from-paper via-paper to-transparent"
            />
            <PromptInput
              className="relative"
              placeholder={awaiting ? step?.placeholder ?? "" : "Помощник печатает..."}
              onSubmit={(v) => submitAnswer(v)}
              showModelSelector={false}
              showEffort={false}
              allowAttachments={false}
              alwaysExpanded
              speechLang="ru-RU"
              simulateVoiceFallback={false}
              expandedWidth={600}
              disabled={!awaiting}
              hint="Enter, чтобы отправить"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------

function SummaryCard({
  steps,
  answers,
  phase,
  error,
  onSend,
  onRestart,
}: {
  steps: { id: string; label: string }[];
  answers: Answers;
  phase: Phase;
  error: boolean;
  onSend: () => void;
  onRestart: () => void;
}) {
  const sending = phase === "sending";
  const done = phase === "done";

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease }}
      className="ml-0 rounded-3xl border border-line bg-white p-6 shadow-[0_30px_60px_-40px_rgba(22,58,158,0.5)] md:ml-[46px] md:p-8"
    >
      <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-ink md:text-[28px]">Ваша анкета</h2>
      <dl className="mt-5">
        {steps.map((s, i) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.15 + i * 0.05, ease }}
            className="grid grid-cols-[110px_1fr] gap-4 border-b border-line py-3 last:border-b-0 md:grid-cols-[140px_1fr]"
          >
            <dt className="text-[15px] text-muted-foreground">{s.label}</dt>
            <dd className="whitespace-pre-wrap break-words text-[15px] font-medium text-ink">{answers[s.id]}</dd>
          </motion.div>
        ))}
      </dl>

      {!done && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onSend}
            disabled={sending}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-cobalt px-7 text-[15px] font-medium text-white shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)] transition-[background-color,transform] hover:bg-cobalt-deep active:scale-[0.98] disabled:opacity-70"
          >
            {sending ? "Отправляю..." : "Отправить анкету"}
          </button>
          <button
            type="button"
            onClick={onRestart}
            disabled={sending}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white px-6 text-[15px] font-medium text-ink transition-colors hover:border-ink/20"
          >
            <ArrowCounterClockwise size={16} weight="bold" />
            Заполнить заново
          </button>
        </div>
      )}
      {error && (
        <p className={cn("mt-4 text-[14px] text-destructive")} role="alert">
          Не получилось отправить анкету. Проверьте интернет и попробуйте ещё раз.
        </p>
      )}
      <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
        Нажимая кнопку, вы соглашаетесь на обработку персональных данных.
      </p>
    </motion.div>
  );
}
