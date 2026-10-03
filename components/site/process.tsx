"use client";

import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { ArrowRight, ChatCircleText, Check, Clock, FileText, User } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { processPromises, steps, type Step } from "@/lib/content";
import { OriginButton } from "@/components/ui/origin-button";
import { TextEffect } from "@/components/ui/text-effect";
import { cn } from "@/lib/utils";

/*
  «Как строится работа» по макету из Claude Design.
  Слева (lg+) липкая панель: крупный счётчик шага, название активного шага, сегменты прогресса,
  гарантии и кнопка. Справа карточки шагов со сроками, «что вы получаете» и «от вас».
  Активный шаг — последний, чья верхняя граница выше 55% экрана; линия слева заполняется по скроллу.
*/

const ease = [0.16, 1, 0.3, 1] as const;
const spring = "cubic-bezier(.34,1.56,.64,1)";
const promiseIcons = { file: FileText, chat: ChatCircleText, user: User } as const;
const pad = (n: number) => String(n).padStart(2, "0");

function ProgressPanel({ active }: { active: number }) {
  return (
    <div className="mt-10 hidden rounded-[20px] border border-line bg-white/75 p-7 shadow-[0_24px_50px_-36px_rgba(22,58,158,0.4)] backdrop-blur-md lg:block">
      <div className="flex items-end gap-2">
        <div className="h-[72px] overflow-hidden">
          <div
            className="transition-transform duration-[800ms] ease-[cubic-bezier(.16,1,.3,1)]"
            style={{ transform: `translateY(${-active * 72}px)` }}
          >
            {steps.map((_, i) => (
              <div key={i} className="h-[72px] text-[72px] font-semibold leading-[72px] tracking-[-0.04em] text-cobalt">
                {pad(i + 1)}
              </div>
            ))}
          </div>
        </div>
        <span className="pb-2 text-[20px] font-medium text-muted-foreground">/ {pad(steps.length)}</span>
      </div>

      <div className="mt-3 h-7 overflow-hidden">
        <div
          className="transition-transform duration-[800ms] ease-[cubic-bezier(.16,1,.3,1)]"
          style={{ transform: `translateY(${-active * 28}px)` }}
        >
          {steps.map((s) => (
            <div key={s.title} className="h-7 text-[20px] font-semibold leading-7 tracking-[-0.02em] text-ink">
              {s.title}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex gap-1.5">
        {steps.map((s, i) => (
          <span key={s.title} className="h-1 flex-1 overflow-hidden rounded bg-line">
            <span
              className="block h-full origin-left rounded bg-cobalt transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)]"
              style={{ transform: `scaleX(${i <= active ? 1 : 0})` }}
            />
          </span>
        ))}
      </div>

      <ul className="mt-6 flex flex-col gap-3.5 border-t border-[#eef1f6] pt-6">
        {processPromises.map(({ icon, text }) => {
          const Icon = promiseIcons[icon];
          return (
            <li key={text} className="flex items-center gap-3 text-[15px] text-ink-2">
              <Icon size={20} weight="duotone" className="shrink-0 text-cobalt" />
              {text}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StepCard({
  step,
  index,
  state,
  setRef,
}: {
  step: Step;
  index: number;
  state: "active" | "done" | "idle";
  setRef: (el: HTMLLIElement | null) => void;
}) {
  const reduce = useReducedMotion();
  const liRef = useRef<HTMLLIElement | null>(null);
  const seen = useInView(liRef, { once: true, margin: "0px 0px -10% 0px" });
  const showChecks = reduce || seen;

  return (
    <motion.li
      ref={(el) => {
        liRef.current = el;
        setRef(el);
      }}
      initial={reduce ? false : { opacity: 0, x: 24 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.7, ease }}
      className="relative flex gap-4 md:gap-7"
    >
      <span
        className={cn(
          "relative z-10 mt-7 grid size-11 shrink-0 place-items-center rounded-full border text-[16px] font-semibold transition-all duration-500",
          state === "active" && "scale-[1.08] border-cobalt bg-cobalt text-white shadow-[0_0_0_6px_rgba(31,79,216,0.14)]",
          state === "done" && "border-[#bcd0ff] bg-cobalt-soft text-cobalt",
          state === "idle" && "border-line bg-paper text-ink"
        )}
        style={{ transitionTimingFunction: spring }}
      >
        {index + 1}
      </span>

      <article
        className={cn(
          "min-w-0 flex-1 rounded-[20px] border px-5 py-[22px] transition-all duration-[600ms] ease-[cubic-bezier(.16,1,.3,1)] md:px-8 md:py-7",
          state === "active"
            ? "border-cobalt/30 bg-white shadow-[0_32px_64px_-36px_rgba(22,58,158,0.55)]"
            : "border-line bg-white/55"
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[13px] font-semibold uppercase tracking-[0.08em] text-cobalt">Шаг {index + 1}</span>
          <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] font-medium text-ink-2">
            <Clock size={15} />
            {step.duration}
          </span>
          {step.price && (
            <span className="inline-flex h-[30px] items-center rounded-full bg-cobalt-soft px-3 text-[13px] font-medium text-cobalt-deep">
              {step.price}
            </span>
          )}
        </div>
        <h3 className="mt-3 text-[21px] font-semibold tracking-[-0.02em] text-ink md:text-[22px]">{step.title}</h3>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{step.body}</p>

        <div className="mt-6 grid gap-6 border-t border-[#eef1f6] pt-6 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Что вы получаете</p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {step.gets.map((g, gi) => (
                <li
                  key={g}
                  className="flex items-start gap-2.5 text-[15px] leading-normal text-ink-2 transition-all duration-[600ms] ease-[cubic-bezier(.16,1,.3,1)]"
                  style={{
                    opacity: showChecks ? 1 : 0,
                    transform: showChecks ? "none" : "translateX(-10px)",
                    transitionDelay: reduce ? "0s" : `${0.15 + gi * 0.08}s`,
                  }}
                >
                  <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-cobalt-soft">
                    <Check size={11} weight="bold" className="text-cobalt" />
                  </span>
                  {g}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">От вас</p>
            <p className="mt-3 text-[15px] leading-normal text-ink-2">{step.fromYou}</p>
          </div>
        </div>
      </article>
    </motion.li>
  );
}

export function Process() {
  const listRef = useRef<HTMLOListElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [line, setLine] = useState({ top: 50, height: 0 });

  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 70%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  // Активный шаг: последний, чей верх выше 55% высоты экрана
  const { scrollY } = useScroll();
  const pick = () => {
    const limit = window.innerHeight * 0.55;
    let idx = 0;
    items.current.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top < limit) idx = i;
    });
    setActive(idx);
  };
  useMotionValueEvent(scrollY, "change", pick);

  // Линия идёт от центра первого кружка до центра последнего (кружок: mt 28 + радиус 22)
  useEffect(() => {
    const measure = () => {
      const first = items.current[0];
      const last = items.current[items.current.length - 1];
      if (!first || !last) return;
      setLine({ top: first.offsetTop + 50, height: last.offsetTop - first.offsetTop });
    };
    const raf = requestAnimationFrame(() => {
      measure();
      pick();
    });
    const ro = new ResizeObserver(measure);
    if (listRef.current) ro.observe(listRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <section id="process" className="scroll-mt-20 overflow-x-clip py-20 md:py-28">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-4 md:px-8 lg:grid-cols-[420px_1fr] lg:gap-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <TextEffect
            as="h2"
            per="char"
            preset="rise"
            className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
          >
            Как строится работа
          </TextEffect>
          <TextEffect delay={0.55} className="mt-5 max-w-[38ch] text-[17px] leading-relaxed text-muted-foreground">
            Понятный план, фиксированная стоимость и отчёт после каждого заседания.
          </TextEffect>

          <ProgressPanel active={active} />

          <OriginButton
            href="/anketa"
            variant="primary"
            className="mt-8 h-13 shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)]"
          >
            Начать с бесплатного разбора
            <ArrowRight size={16} weight="bold" />
          </OriginButton>
        </div>

        <ol ref={listRef} className="relative flex flex-col gap-4">
          <span
            aria-hidden
            className="absolute left-[20px] w-0.5 rounded-sm bg-line"
            style={{ top: line.top, height: line.height }}
          />
          <motion.span
            aria-hidden
            className="absolute left-[20px] w-0.5 origin-top rounded-sm bg-[linear-gradient(#1f4fd8,#6f97f5)]"
            style={{ top: line.top, height: line.height, scaleY: reduce ? 1 : scaleY }}
          />
          {steps.map((s, i) => (
            <StepCard
              key={s.title}
              step={s}
              index={i}
              state={i === active ? "active" : i < active ? "done" : "idle"}
              setRef={(el) => {
                items.current[i] = el;
              }}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}
