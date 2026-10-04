"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Briefcase, ChatCircleText, Plus, Scales, Signpost, UserCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { faq, faqTopics, type FaqTopic } from "@/lib/content";
import { OriginButton } from "@/components/ui/origin-button";
import { TextEffect } from "@/components/ui/text-effect";
import { cn } from "@/lib/utils";

/*
  Частые вопросы по темам. Слева (lg+) липкая колонка: заголовок, переключатель тем
  с «переезжающей» подложкой и карточка «Не нашли ответ?». Справа вопросы выбранной темы
  с номерами; ответы раскрываются плавно, при смене темы список перетекает.
*/

const ease = [0.16, 1, 0.3, 1] as const;
const topicIcons: Record<FaqTopic, typeof Signpost> = {
  start: Signpost,
  bankruptcy: Scales,
  business: Briefcase,
  work: UserCircle,
};

export function Faq() {
  const reduce = useReducedMotion();
  const [topic, setTopic] = useState<FaqTopic>("start");
  const [open, setOpen] = useState<string | null>(faq.find((f) => f.topic === "start")?.q ?? null);
  const items = faq.filter((f) => f.topic === topic);

  const pick = (key: FaqTopic) => {
    setTopic(key);
    setOpen(faq.find((f) => f.topic === key)?.q ?? null);
  };

  return (
    <section id="faq" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 md:px-8 lg:grid-cols-[380px_1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <TextEffect
            as="h2"
            per="char"
            preset="rise"
            className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
          >
            Частые вопросы
          </TextEffect>
          <TextEffect delay={0.4} className="mt-5 max-w-[34ch] text-[17px] leading-relaxed text-muted-foreground">
            Собрала то, о чём спрашивают чаще всего. Выберите тему, а если ответа нет, спросите меня напрямую.
          </TextEffect>

          {/* Темы: на телефоне в строку с прокруткой, на десктопе столбиком */}
          <div
            role="tablist"
            aria-label="Темы вопросов"
            className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
          >
            {faqTopics.map((t) => {
              const Icon = topicIcons[t.key];
              const active = t.key === topic;
              const count = faq.filter((f) => f.topic === t.key).length;
              return (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => pick(t.key)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-medium transition-colors duration-300 lg:px-5 lg:py-4 lg:text-[16px]",
                    active ? "text-white" : "bg-white/60 text-ink-2 hover:bg-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="faq-topic"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-cobalt shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)]"
                    />
                  )}
                  <Icon size={20} weight="duotone" className={cn("relative", active ? "text-white" : "text-cobalt")} />
                  <span className="relative whitespace-nowrap">{t.label}</span>
                  <span
                    className={cn(
                      "relative ml-auto hidden rounded-full px-2 py-0.5 text-[12px] font-semibold lg:inline",
                      active ? "bg-white/20 text-white" : "bg-cobalt-soft text-cobalt"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 hidden rounded-[20px] border border-line bg-white/75 p-6 shadow-[0_24px_50px_-36px_rgba(22,58,158,0.4)] backdrop-blur-md lg:block">
            <span className="grid size-10 place-items-center rounded-xl bg-cobalt-soft">
              <ChatCircleText size={20} weight="duotone" className="text-cobalt" />
            </span>
            <p className="mt-4 text-[17px] font-semibold text-ink">Не нашли свой вопрос?</p>
            <p className="mt-1.5 text-[15px] leading-[1.55] text-muted-foreground">
              Опишите ситуацию в анкете, и я отвечу в течение рабочего дня. Это бесплатно.
            </p>
            <OriginButton href="/anketa" variant="primary" className="mt-5 w-full">
              Задать вопрос
              <ArrowRight size={16} weight="bold" />
            </OriginButton>
          </div>
        </div>

        <div role="tabpanel" className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.ol
              key={topic}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease }}
              className="flex flex-col gap-3"
            >
              {items.map((item, i) => {
                const isOpen = open === item.q;
                return (
                  <li
                    key={item.q}
                    className={cn(
                      "rounded-[20px] border transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                      isOpen
                        ? "border-cobalt/30 bg-white shadow-[0_32px_64px_-40px_rgba(22,58,158,0.55)]"
                        : "border-line bg-white/55 hover:border-cobalt/20 hover:bg-white/80"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : item.q)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-4 px-5 py-5 text-left md:gap-5 md:px-7 md:py-6"
                    >
                      <span
                        className={cn(
                          "w-7 shrink-0 text-[14px] font-semibold tabular-nums transition-colors duration-300",
                          isOpen ? "text-cobalt" : "text-muted-foreground/70"
                        )}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 text-[17px] font-medium tracking-[-0.01em] text-ink md:text-[19px]">
                        {item.q}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-300",
                          isOpen ? "bg-cobalt text-white" : "bg-cobalt-soft text-cobalt"
                        )}
                      >
                        <Plus size={16} weight="bold" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.45, ease }}
                          className="overflow-hidden"
                        >
                          <p className="max-w-[62ch] pb-6 pl-[64px] pr-5 text-[16px] leading-relaxed text-ink-2 md:pl-[76px] md:pr-7">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </motion.ol>
          </AnimatePresence>

          {/* На телефоне карточка «Не нашли вопрос?» под списком */}
          <div className="mt-6 flex flex-col items-start gap-4 rounded-[20px] border border-line bg-white/75 p-6 lg:hidden">
            <p className="text-[17px] font-semibold text-ink">Не нашли свой вопрос?</p>
            <p className="-mt-2 text-[15px] leading-[1.55] text-muted-foreground">
              Опишите ситуацию в анкете, и я отвечу в течение рабочего дня.
            </p>
            <OriginButton href="/anketa" variant="primary">
              Задать вопрос
              <ArrowRight size={16} weight="bold" />
            </OriginButton>
          </div>
        </div>
      </div>
    </section>
  );
}
