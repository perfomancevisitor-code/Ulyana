"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChatCircleText, Clock, LockSimple, SealCheck, TrendDown } from "@phosphor-icons/react";
import { useRef } from "react";
import { TactileHighlight } from "@/components/ui/tactile-highlight";
import { OriginButton } from "@/components/ui/origin-button";
import { brand, images, reviews, stats } from "@/lib/content";

const ease = [0.16, 1, 0.3, 1] as const;

// Короткие обещания под кнопками: снимают главные страхи перед первым обращением.
const promises = [
  { icon: ChatCircleText, text: "Первичный разбор бесплатно" },
  { icon: Clock, text: "Ответ в течение рабочего дня" },
  { icon: LockSimple, text: "Строго конфиденциально" },
];

// Плашка с результатом на фото: берём цифру «долгов списано» из общей статистики.
const highlightStat = stats.find((s) => s.label.includes("списано")) ?? stats[0];

export function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "8%"]);
  const cardY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "-40%"]);

  const item = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 28, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: 0.9, delay: 0.08 + i * 0.09, ease },
  });

  // Мягкое «парение» плашек поверх фото
  const float = (amp: number, dur: number) =>
    reduce ? {} : { animate: { y: [0, -amp, 0] }, transition: { duration: dur, repeat: Infinity, ease: "easeInOut" as const } };

  return (
    <section ref={ref} className="relative overflow-hidden">
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16 lg:min-h-[calc(100dvh-68px)] lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-12">
        <div className="flex flex-col items-start">
          {/* Бейдж: кто она и что сейчас принимает дела */}
          <motion.div
            {...item(0)}
            className="inline-flex items-center gap-2.5 rounded-full border border-white/70 bg-white/60 py-1.5 pl-2 pr-4 text-[14px] font-medium text-ink-2 shadow-[0_10px_30px_-18px_rgba(22,58,158,0.5)] backdrop-blur-md"
          >
            <span className="relative flex size-2.5 items-center justify-center">
              {!reduce && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/70" />}
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            Принимаю новые дела
            <span aria-hidden className="hidden h-3.5 w-px bg-ink/15 sm:block" />
            <span className="hidden text-muted-foreground sm:inline">{brand.city} и онлайн по всей России</span>
          </motion.div>

          <motion.h1
            {...item(1)}
            className="mt-7 text-[clamp(2.1rem,4.7vw,4rem)] font-semibold leading-[1.12] tracking-[-0.035em] text-ink"
          >
            <span className="block">Моя цель</span>
            <TactileHighlight className="mt-1.5 block w-fit" direction="left" delay={0.7} tone="cobalt">
              помочь каждому
            </TactileHighlight>
            <TactileHighlight className="mt-1.5 block w-fit" direction="left" delay={1.0} tone="cobalt">
              клиенту
            </TactileHighlight>
          </motion.h1>

          <motion.p {...item(2)} className="mt-7 max-w-[36rem] text-[18px] leading-relaxed text-ink-2 md:text-[19px]">
            Я Ульяна, юрист по банкротству и арбитражным спорам. Списываю долги законно, защищаю бизнес и
            директоров в суде, готовлю иски и ходатайства, которые работают.
          </motion.p>

          <motion.div {...item(3)} className="mt-9 flex flex-wrap items-center gap-3">
            <OriginButton
              href="/anketa"
              variant="primary"
              className="h-13 px-9 text-[16px] shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)]"
            >
              Заполнить анкету
              <ArrowRight size={16} weight="bold" />
            </OriginButton>
            <OriginButton href="#cases" className="h-13">
              Смотреть кейсы
            </OriginButton>
          </motion.div>

          {/* Полоса доверия: отзывы + обещания */}
          <motion.div {...item(4)} className="mt-10 w-full max-w-[36rem] border-t border-ink/10 pt-6">
            <a href="#cases" className="group inline-flex items-center gap-3">
              <span className="flex -space-x-2.5">
                {reviews.slice(0, 4).map((r) => (
                  <Image
                    key={r.id}
                    src={r.photo}
                    alt=""
                    width={72}
                    height={72}
                    className="size-9 rounded-full object-cover ring-2 ring-white"
                  />
                ))}
              </span>
              <span className="text-[14px] leading-snug text-ink-2">
                <span className="font-semibold text-ink">Клиенты рекомендуют</span>
                <span className="block text-muted-foreground transition-colors group-hover:text-cobalt">
                  Читать отзывы и результаты →
                </span>
              </span>
            </a>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5">
              {promises.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-[14px] text-ink-2">
                  <Icon size={18} weight="duotone" className="text-cobalt" />
                  {text}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.15, ease }}
          className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
        >
          {/* Мягкое кобальтовое свечение за фото */}
          <div
            aria-hidden
            className="absolute -inset-6 -z-10 rounded-[40px] bg-[radial-gradient(closest-side,rgba(31,79,216,0.28),transparent)] blur-2xl"
          />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-surface shadow-[0_40px_80px_-40px_rgba(22,58,158,0.55)] ring-1 ring-white/60 lg:max-h-[calc(100dvh-160px)] lg:w-full">
            <motion.div style={{ y: imgY }} className="absolute inset-[-4%]">
              <Image
                src={images.portrait}
                alt="Ульяна, юрист по банкротству и арбитражным спорам"
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover object-top"
              />
            </motion.div>
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/55 to-transparent" />

            {/* Подпись-визитка внизу фото */}
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.9, ease }}
              className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-white/15 px-5 py-4 text-white backdrop-blur-xl md:inset-x-5 md:bottom-5"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[18px] font-semibold tracking-[-0.02em]">
                  {brand.name}
                  <SealCheck size={18} weight="fill" className="text-white" />
                </p>
                <p className="truncate text-[14px] text-white/80">Юрист · банкротство и арбитраж</p>
              </div>
              <span className="shrink-0 rounded-full bg-white px-3 py-1 text-[13px] font-medium text-cobalt">
                {stats[0].value} практики
              </span>
            </motion.div>
          </div>

          {/* Плавающая плашка с результатом */}
          <motion.div style={{ y: cardY }} className="absolute -left-3 top-[14%] sm:-left-8">
            <motion.div
              initial={reduce ? false : { opacity: 0, x: -20, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.9, delay: 1.2, ease }}
            >
              <motion.div
                {...float(8, 6)}
                className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/85 py-3 pl-3 pr-5 shadow-[0_24px_50px_-24px_rgba(22,58,158,0.55)] backdrop-blur-xl"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-cobalt text-white">
                  <TrendDown size={20} weight="bold" />
                </span>
                <span>
                  <span className="block text-[20px] font-semibold leading-none tracking-[-0.03em] text-ink">
                    {highlightStat.value}
                  </span>
                  <span className="mt-1 block text-[13px] text-muted-foreground">{highlightStat.label}</span>
                </span>
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
