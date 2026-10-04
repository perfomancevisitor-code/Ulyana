"use client";

import { ArrowUp } from "@phosphor-icons/react";
import type { Ref } from "react";
import { maskPhone } from "@/lib/anketa";
import { cn } from "@/lib/utils";

/*
  Поле телефона для анкеты. «+7» стоит слева отдельным неизменным значком,
  справа вводятся только 10 цифр. Шаблон (___) ___-__-__ виден сразу и заполняется по мере ввода:
  скобки, пробел и дефисы появляются сами. Вид совпадает с полем PromptInput.
  Значение value хранится уже в маске «(916) 555-12-34», без «+7».
*/

const TEMPLATE = "(___) ___-__-__";

export function PhoneInput({
  value,
  onChange,
  onSubmit,
  ref,
  className,
}: {
  value: string;
  onChange: (masked: string) => void;
  onSubmit: (masked: string) => void;
  ref?: Ref<HTMLDivElement>;
  className?: string;
}) {
  const rest = TEMPLATE.slice(value.length);

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex h-[78px] w-full max-w-[560px] items-center gap-3 rounded-3xl border border-border bg-card px-4 shadow-[0_18px_40px_-24px_rgba(22,58,158,0.35)] transition-colors focus-within:border-cobalt/40 focus-within:ring-2 focus-within:ring-ring",
        className
      )}
    >
      <span
        aria-hidden
        className="select-none rounded-2xl bg-cobalt-soft px-4 py-2.5 text-[22px] font-semibold tracking-[-0.01em] text-cobalt"
      >
        +7
      </span>

      <div className="relative min-w-0 flex-1">
        {/* Шаблон под вводом: уже набранная часть невидима и держит место, остаток серым */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center whitespace-pre text-[24px] font-medium tracking-[-0.01em]"
        >
          <span className="invisible">{value}</span>
          <span className="text-muted-foreground/45">{rest}</span>
        </div>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          aria-label="Телефон: 10 цифр после +7"
          value={value}
          onChange={(e) => onChange(maskPhone(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSubmit(value);
            }
          }}
          className="relative h-12 w-full bg-transparent text-[24px] font-medium tracking-[-0.01em] text-foreground outline-none"
        />
      </div>

      <button
        type="button"
        onClick={() => onSubmit(value)}
        aria-label="Отправить"
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-all duration-200 hover:scale-105 active:scale-95",
          value ? "opacity-100" : "opacity-40"
        )}
      >
        <ArrowUp size={18} weight="bold" />
      </button>
    </div>
  );
}
