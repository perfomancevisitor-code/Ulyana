"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { MeshGradient } from "@paper-design/shaders-react";
import { useReducedMotion } from "motion/react";
import { OriginButton } from "@/components/ui/origin-button";
import { Reveal } from "./reveal";

// Глубокие сине-индиго оттенки из референса: рамка получается контрастной к светлому фону сайта.
const COLORS = ["hsl(216, 90%, 27%)", "hsl(243, 68%, 36%)", "hsl(205, 91%, 64%)", "hsl(211, 61%, 57%)"];

export function FinalCta() {
  const reduce = useReducedMotion() ?? false;
  return (
    <section id="contact" className="scroll-mt-20 px-4 pb-20 md:px-8 md:pb-28">
      <Reveal className="mx-auto max-w-[1216px]">
        <div className="relative isolate overflow-hidden rounded-3xl bg-[hsl(216,90%,27%)] px-6 py-16 text-center md:px-16 md:py-24">
          <MeshGradient
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ width: "100%", height: "100%" }}
            colors={COLORS}
            distortion={0.8}
            swirl={0.1}
            speed={reduce ? 0 : 1}
            minPixelRatio={1}
            maxPixelCount={1216 * 600}
          />
          <h2 className="relative mx-auto max-w-[24ch] text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white drop-shadow-2xl">
            Расскажите о своей ситуации
          </h2>
          <p className="relative mx-auto mt-5 max-w-[52ch] text-[17px] leading-relaxed text-white/85 md:text-[18px]">
            Ответьте на несколько вопросов, и Ульяна свяжется с вами в течение рабочего дня.
          </p>
          <div className="relative mt-10 flex justify-center">
            <OriginButton
              href="/anketa"
              className="h-13 px-9 text-[16px] shadow-[0_14px_30px_-16px_rgba(0,0,0,0.6)]"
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
