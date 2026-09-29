"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { OriginButton } from "@/components/ui/origin-button";
import { Reveal } from "./reveal";

export function FinalCta() {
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
            Ответьте на несколько вопросов, и Ульяна свяжется с вами в течение рабочего дня.
          </p>
          <div className="relative mt-10 flex justify-center">
            <OriginButton
              href="/anketa"
              variant="primary"
              className="h-13 px-9 text-[16px] shadow-[0_14px_30px_-16px_rgba(31,79,216,0.7)]"
            >
              Заполнить анкету
              <ArrowRight size={16} weight="bold" />
            </OriginButton>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
