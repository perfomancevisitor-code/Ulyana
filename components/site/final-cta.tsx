"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, ArrowRight } from "@phosphor-icons/react";
import { OriginButton } from "@/components/ui/origin-button";
import { Reveal } from "./reveal";

export function FinalCta() {
  const router = useRouter();

  return (
    <section id="contact" className="scroll-mt-20 px-4 pb-20 md:px-8 md:pb-28">
      <Reveal className="mx-auto max-w-[1216px]">
        <div className="relative overflow-hidden rounded-3xl bg-cobalt-soft px-6 py-16 text-center md:px-16 md:py-24">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-cobalt/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-32 -left-16 size-80 rounded-full bg-white/70 blur-3xl"
          />
          <h2 className="relative mx-auto max-w-[24ch] text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            Расскажите о своей ситуации
          </h2>
          <p className="relative mx-auto mt-5 max-w-[52ch] text-[17px] leading-relaxed text-ink-2 md:text-[18px]">
            Ответьте на несколько вопросов в анкете или запишитесь на консультацию. Отвечу в течение рабочего дня.
          </p>
          <div className="relative mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <OriginButton
              className="h-13 w-full px-8 text-[16px] sm:w-auto"
              onClick={() => router.push("/anketa?goal=consult")}
            >
              <CalendarCheck size={18} weight="regular" />
              Записаться на консультацию
            </OriginButton>
            <Link
              href="/anketa"
              className="group inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-cobalt px-8 text-[16px] font-medium tracking-[-0.02em] text-white shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)] transition-[background-color,transform] duration-300 hover:bg-cobalt-deep active:scale-[0.98] sm:w-auto"
            >
              Заполнить анкету
              <ArrowRight size={16} weight="bold" className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
