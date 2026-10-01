"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";
import { useRef } from "react";
import { TextMorphing } from "@/components/ui/text-morphing";
import { OriginButton } from "@/components/ui/origin-button";
import { images } from "@/lib/content";

const ease = [0.16, 1, 0.3, 1] as const;

// Слова под заголовком перетекают друг в друга. Длинные слова не добавлять: строка одна.
const SPECIALIZATIONS = ["банкротство", "арбитражные споры", "взыскание долгов", "исковые заявления", "защита бизнеса"];

export function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "8%"]);

  const item = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 28, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: 0.9, delay: 0.08 + i * 0.09, ease },
  });

  return (
    <section ref={ref} className="relative overflow-hidden">
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16 lg:min-h-[calc(100dvh-68px)] lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-12">
        <div className="flex flex-col items-start">
          <motion.p {...item(0)} className="text-[13px] font-medium uppercase tracking-[0.08em] text-cobalt">
            Юридическая практика
          </motion.p>
          <motion.h1
            {...item(1)}
            className="mt-6 text-[clamp(1.8rem,3.9vw,3.4rem)] font-semibold leading-[1.1] tracking-[-0.035em] text-ink"
          >
            <span className="sr-only">Моя специализация: {SPECIALIZATIONS.join(", ")}</span>
            <span aria-hidden className="block">
              <span className="block">Моя специализация</span>
              <TextMorphing texts={SPECIALIZATIONS} textClassName="text-cobalt" />
            </span>
          </motion.h1>
          <motion.p {...item(2)} className="mt-6 max-w-[34rem] text-[18px] leading-relaxed text-muted-foreground md:text-[19px]">
            Банкротство граждан и компаний, иски, ходатайства и защита в арбитраже. Первичный разбор ситуации бесплатно.
          </motion.p>
          <motion.div {...item(3)} className="mt-9 flex flex-wrap gap-3">
            <OriginButton
              href="/anketa"
              variant="primary"
              className="shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)]"
            >
              Заполнить анкету
              <ArrowRight size={16} weight="bold" />
            </OriginButton>
            <OriginButton href="#cases">Смотреть кейсы</OriginButton>
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.15, ease }}
          className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-surface lg:max-h-[calc(100dvh-160px)] lg:w-full">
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
          </div>
        </motion.div>
      </div>
    </section>
  );
}
