"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";
import { steps } from "@/lib/content";
import { TextEffect } from "@/components/ui/text-effect";

// Линия прогресса слева от шагов заполняется по мере прокрутки:
// показывает, что этапы идут последовательно.
export function Process() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  return (
    <section id="process" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 md:px-8 lg:grid-cols-[420px_1fr] lg:gap-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <TextEffect
            as="h2"
            per="char"
            preset="rise"
            className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
          >
            Как строится работа
          </TextEffect>
          <TextEffect
            delay={0.55}
            className="mt-5 max-w-[38ch] text-[17px] leading-relaxed text-muted-foreground"
          >
            Понятный план, фиксированная стоимость и отчёт после каждого заседания.
          </TextEffect>
        </div>

        <div ref={ref} className="relative">
          <div aria-hidden className="absolute bottom-8 left-[21px] top-8 w-px bg-line" />
          <motion.div
            aria-hidden
            style={{ scaleY: reduce ? 1 : scaleY }}
            className="absolute bottom-8 left-[21px] top-8 w-px origin-top bg-cobalt"
          />
          <ol>
            {steps.map((s, i) => (
              <motion.li
                key={s.title}
                initial={reduce ? false : { opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex gap-7 py-7"
              >
                <span className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full border border-line bg-paper text-[16px] font-semibold text-ink">
                  {i + 1}
                </span>
                <div className="pt-1.5">
                  <h3 className="text-[21px] font-semibold tracking-[-0.02em] text-ink md:text-[22px]">{s.title}</h3>
                  <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
