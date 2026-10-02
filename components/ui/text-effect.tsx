"use client";

import { motion, useReducedMotion, type TargetAndTransition, type Variants } from "motion/react";
import { Fragment } from "react";

/*
  Появление текста по словам или буквам (по мотивам Text Effect от ibelick на 21st.dev, написан с нуля).
  Каждое слово (или буква) выплывает из размытия со сдвигом, по очереди, и «встаёт» на место.
  Пресеты:
    fade-in-blur: слово поднимается снизу и проявляется из размытия (для абзацев);
    rise:         буквы вылетают снизу с наклоном и размытием, как волна (для заголовков).
  Срабатывает один раз, когда текст попадает в экран. Для скринридера текст целиком в aria-label.
*/

type Preset = "fade-in-blur" | "rise";

const presets: Record<Preset, { hidden: TargetAndTransition; visible: TargetAndTransition }> = {
  "fade-in-blur": {
    hidden: { opacity: 0, y: 14, filter: "blur(10px)" },
    visible: { opacity: 1, y: 0, filter: "blur(0px)" },
  },
  rise: {
    hidden: { opacity: 0, y: "0.6em", rotate: 8, filter: "blur(6px)" },
    visible: { opacity: 1, y: 0, rotate: 0, filter: "blur(0px)" },
  },
};

const tags = { p: motion.p, h2: motion.h2, h3: motion.h3, span: motion.span, div: motion.div };

type TextEffectProps = {
  children: string;
  per?: "word" | "char";
  preset?: Preset;
  as?: keyof typeof tags;
  className?: string;
  /** Задержка перед началом, секунды */
  delay?: number;
  /** Интервал между соседними словами/буквами, секунды */
  stagger?: number;
};

export function TextEffect({
  children,
  per = "word",
  preset = "fade-in-blur",
  as = "p",
  className,
  delay = 0,
  stagger,
}: TextEffectProps) {
  const reduce = useReducedMotion();
  const MotionTag = tags[as];
  const step = stagger ?? (per === "char" ? 0.03 : 0.05);
  const words = children.split(" ");

  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }

  const container: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: step, delayChildren: delay } },
  };
  const item: Variants = {
    hidden: presets[preset].hidden,
    visible: { ...presets[preset].visible, transition: { duration: preset === "rise" ? 0.7 : 0.6, ease: [0.16, 1, 0.3, 1] } },
  };

  return (
    <MotionTag
      className={className}
      aria-label={children}
      variants={container}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
    >
      {words.map((word, wi) => (
        <Fragment key={wi}>
          {per === "word" ? (
            <motion.span aria-hidden variants={item} className="inline-block">
              {word}
            </motion.span>
          ) : (
            // Буквы одного слова держим вместе, чтобы слово не рвалось при переносе
            <span aria-hidden className="inline-block whitespace-nowrap">
              {Array.from(word).map((ch, ci) => (
                <motion.span key={ci} variants={item} className="inline-block">
                  {ch}
                </motion.span>
              ))}
            </span>
          )}
          {wi < words.length - 1 && " "}
        </Fragment>
      ))}
    </MotionTag>
  );
}
