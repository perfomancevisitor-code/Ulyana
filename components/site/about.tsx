"use client";

import Image from "next/image";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  Bank,
  ChatCircleText,
  Gavel,
  Globe,
  LockSimple,
  Scales,
  SealCheck,
  User,
} from "@phosphor-icons/react";
import { useRef } from "react";
import { aboutPrinciples, courts, images, testimonial } from "@/lib/content";
import { TextEffect } from "@/components/ui/text-effect";
import { Reveal } from "./reveal";

/*
  «Обо мне» по макету из Claude Design.
  Фото колоннады раскрывается шторкой снизу вверх (clip-path) с лёгким отъездом масштаба,
  справа принципы работы карточками и суды, где ведём дела, чипами.
*/

const ease = [0.16, 1, 0.3, 1] as const;
const icons = {
  user: User,
  chat: ChatCircleText,
  scales: Scales,
  lock: LockSimple,
  bank: Bank,
  gavel: Gavel,
  globe: Globe,
} as const;

export function About() {
  const reduce = useReducedMotion();
  // Следим за родителем, а не за самим обрезанным блоком: у полностью скрытого clip-path нулевая видимая площадь
  const photoBox = useRef<HTMLDivElement>(null);
  const photoIn = useInView(photoBox, { once: true, amount: 0.25 });
  const chipsBox = useRef<HTMLDivElement>(null);
  const chipsIn = useInView(chipsBox, { once: true, amount: 0.5 });
  const shown = reduce || photoIn;

  return (
    <section className="bg-white/45 py-20 backdrop-blur-sm md:py-28">
      <div className="mx-auto grid max-w-[1280px] items-start gap-12 px-4 md:px-8 lg:grid-cols-2 lg:gap-20">
        <div ref={photoBox} className="lg:sticky lg:top-28">
          <motion.div
            initial={false}
            animate={{ clipPath: shown ? "inset(0% 0% 0% 0% round 20px)" : "inset(100% 0% 0% 0% round 20px)" }}
            transition={{ duration: reduce ? 0 : 1.3, ease }}
            className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-line shadow-[0_40px_80px_-48px_rgba(22,58,158,0.55)] lg:aspect-[4/5]"
          >
            <motion.div
              initial={false}
              animate={{ scale: shown ? 1 : 1.18 }}
              transition={{ duration: reduce ? 0 : 1.8, ease }}
              className="absolute inset-0"
            >
              <Image
                src={images.office}
                alt="Ульяна в рабочем кабинете"
                fill
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="object-cover object-[50%_18%] lg:object-[40%_50%]"
              />
            </motion.div>
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-ink/60 to-transparent" />
            <motion.div
              initial={false}
              animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : 16 }}
              transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.7, ease }}
              className="absolute inset-x-5 bottom-5 flex items-center gap-3.5 rounded-2xl border border-white/25 bg-white/15 px-[18px] py-4 backdrop-blur-xl"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white">
                <Scales size={22} weight="bold" className="text-cobalt" />
              </span>
              <span>
                <span className="block text-[17px] font-semibold text-white">28 лет в судах</span>
                <span className="block text-[14px] text-white/80">арбитражных и общей юрисдикции</span>
              </span>
            </motion.div>
          </motion.div>
        </div>

        <div>
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-cobalt-soft px-3.5 text-[13px] font-semibold uppercase tracking-[0.06em] text-cobalt">
            <SealCheck size={15} weight="fill" />
            Обо мне
          </span>
          <TextEffect
            as="h2"
            per="char"
            preset="rise"
            className="mt-5 text-[clamp(2rem,3.8vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
          >
            Я и моя команда вам поможем
          </TextEffect>
          <TextEffect delay={0.35} stagger={0.03} className="mt-6 max-w-[56ch] text-[18px] leading-relaxed text-ink-2">
            28 лет я работаю в арбитражных судах и судах общей юрисдикции, специализируюсь на банкротстве и корпоративных спорах. С каждым клиентом знакомлюсь сама: разбираюсь в вашей истории, изучаю документы и вместе с вами решаю, как действовать. Дальше рядом со мной работают юристы моей команды, и мы вместе ведём ваше дело до результата. Я знаю, что с ним происходит на каждом этапе.
          </TextEffect>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {aboutPrinciples.map((p, i) => {
              const Icon = icons[p.icon];
              return (
                <Reveal key={p.title} delay={0.05 + i * 0.07}>
                  <div className="h-full rounded-2xl border border-line bg-white/80 p-[22px] transition-all duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:border-cobalt/30 hover:shadow-[0_24px_48px_-32px_rgba(22,58,158,0.45)]">
                    <span className="grid size-10 place-items-center rounded-xl bg-cobalt-soft">
                      <Icon size={20} weight="duotone" className="text-cobalt" />
                    </span>
                    <h3 className="mt-4 text-[17px] font-semibold text-ink">{p.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-[1.55] text-muted-foreground">{p.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <div ref={chipsBox} className="mt-9">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Где ведём дела</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {courts.map((c, i) => {
                const Icon = icons[c.icon];
                const on = reduce || chipsIn;
                return (
                  <li
                    key={c.text}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[14px] text-ink-2 transition-all duration-[600ms]"
                    style={{
                      opacity: on ? 1 : 0,
                      transform: on ? "none" : "translateY(10px) scale(.96)",
                      transitionTimingFunction: "cubic-bezier(.34,1.56,.64,1)",
                      transitionDelay: reduce ? "0s" : `${0.25 + i * 0.07}s`,
                    }}
                  >
                    <Icon size={16} className="text-cobalt" />
                    {c.text}
                  </li>
                );
              })}
            </ul>
          </div>

          <Reveal delay={0.1}>
            <figure className="mt-10 rounded-2xl bg-white p-7 shadow-[0_24px_48px_-32px_rgba(22,58,158,0.35)]">
              <blockquote className="text-[18px] font-medium leading-relaxed text-ink">«{testimonial.quote}»</blockquote>
              <figcaption className="mt-4 text-[14px] text-muted-foreground">
                {testimonial.author}, {testimonial.role}
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
