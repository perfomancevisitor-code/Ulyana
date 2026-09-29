"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { faq } from "@/lib/content";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-4xl px-4 md:px-8">
        <Reveal>
          <h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
            Частые вопросы
          </h2>
        </Reveal>

        <div className="mt-10 flex flex-col gap-3 md:mt-12">
          {faq.map((item, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={item.q} delay={i * 0.04} y={16}>
                <div
                  className={cn(
                    "rounded-2xl border border-line transition-colors duration-300",
                    isOpen ? "bg-white shadow-[0_18px_40px_-30px_rgba(22,58,158,0.4)]" : "bg-paper hover:bg-white"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left md:px-7"
                  >
                    <span className="text-[17px] font-medium tracking-[-0.01em] text-ink md:text-[19px]">{item.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ type: "spring", stiffness: 260, damping: 20 }}
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-cobalt-soft text-cobalt"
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
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[65ch] px-6 pb-6 text-[16px] leading-relaxed text-muted-foreground md:px-7">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
