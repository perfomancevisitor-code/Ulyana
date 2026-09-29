"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight } from "@phosphor-icons/react";
import { useRef } from "react";
import { images } from "@/lib/content";

const ease = [0.16, 1, 0.3, 1] as const;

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
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 md:px-8 md:pb-24 md:pt-16 lg:min-h-[calc(100dvh-68px)] lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-12">
        <div className="flex flex-col items-start">
          <motion.p {...item(0)} className="text-[13px] font-medium uppercase tracking-[0.08em] text-cobalt">
            Юрист по банкротству и арбитражу
          </motion.p>
          <motion.h1
            {...item(1)}
            className="mt-6 text-[clamp(2.15rem,5.2vw,4.1rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
          >
            Решаю долговые и арбитражные споры до результата
          </motion.h1>
          <motion.p {...item(2)} className="mt-6 max-w-[34rem] text-[18px] leading-relaxed text-muted-foreground md:text-[19px]">
            Банкротство граждан и компаний, иски, ходатайства и защита в арбитраже. Первичный разбор ситуации бесплатно.
          </motion.p>
          <motion.div {...item(3)} className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/anketa"
              className="group inline-flex h-12 items-center gap-2 rounded-xl bg-cobalt px-7 text-[15px] font-medium tracking-[-0.01em] text-white shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)] transition-[background-color,transform] duration-300 hover:bg-cobalt-deep active:scale-[0.98]"
            >
              Заполнить анкету
              <ArrowRight size={16} weight="bold" className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#cases"
              className="inline-flex h-12 items-center rounded-xl border border-line bg-white px-7 text-[15px] font-medium tracking-[-0.01em] text-ink transition-colors duration-300 hover:border-ink/20 active:scale-[0.98]"
            >
              Смотреть кейсы
            </a>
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
          <div aria-hidden className="absolute -bottom-5 -left-5 -z-10 hidden size-40 rounded-[20px] bg-cobalt-soft lg:block" />
        </motion.div>
      </div>
    </section>
  );
}
