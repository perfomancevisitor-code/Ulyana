"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/*
  Заголовок с меняющимся словом (по мотивам animated-hero с 21st.dev).
  Верхняя строка постоянная, нижняя прокручивается: слова по очереди выезжают
  снизу и уходят вверх на пружине. Берём только механику смены слов: кнопки и
  иконки из исходного примера не нужны, на сайте свои.
*/

type RotatingWordsProps = {
  prefix: string;
  words: string[];
  interval?: number; // мс на одно слово
  className?: string;
  wordClassName?: string;
};

export function RotatingWords({ prefix, words, interval = 2400, className, wordClassName }: RotatingWordsProps) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");

  useEffect(() => {
    if (reduce || words.length < 2) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearTimeout(id);
  }, [index, interval, reduce, words.length]);

  return (
    <span className={cn("block", className)}>
      {/* Для скринридеров и поисковиков: весь смысл сразу, без анимации */}
      <span className="sr-only">
        {prefix}: {words.join(", ")}
      </span>

      <span aria-hidden className="block">
        <span className="block">{prefix}</span>
        <span className="relative block overflow-x-visible overflow-y-clip pb-[0.14em] pt-[0.04em]">
          {/* Невидимое самое длинное слово держит высоту и ширину блока */}
          <span className="invisible block whitespace-nowrap">{longest}</span>
          {words.map((word, i) => (
            <motion.span
              key={word}
              className={cn("absolute left-0 top-[0.04em] whitespace-nowrap", wordClassName)}
              initial={false}
              transition={{ type: "spring", stiffness: 50, damping: 14 }}
              animate={
                index === i
                  ? { y: "0%", opacity: 1 }
                  : { y: index > i ? "-130%" : "130%", opacity: 0 }
              }
            >
              {word}
            </motion.span>
          ))}
        </span>
      </span>
    </span>
  );
}
