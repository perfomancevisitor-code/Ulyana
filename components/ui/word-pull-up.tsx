"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";

/*
  Word Pull Up: слова поднимаются снизу по одному. Версия под проект: на motion/react, срабатывает,
  когда заголовок попадает в экран (а не при загрузке страницы), один раз. Для скринридера текст целиком в aria-label.
*/

const defaultWrapper: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.12 } },
};

const defaultWord: Variants = {
  hidden: { y: 24, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};

type WordPullUpProps = {
  words: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  wrapperFramerProps?: Variants;
  framerProps?: Variants;
  /** Задержка перед началом, секунды */
  delay?: number;
};

const tags = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p };

export function WordPullUp({
  words,
  as = "h2",
  className,
  wrapperFramerProps = defaultWrapper,
  framerProps = defaultWord,
  delay = 0,
}: WordPullUpProps) {
  const reduce = useReducedMotion();
  const Tag = tags[as];

  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{words}</Plain>;
  }

  const wrapper: Variants = {
    ...wrapperFramerProps,
    show: {
      ...(wrapperFramerProps.show as object),
      transition: { ...((wrapperFramerProps.show as { transition?: object })?.transition ?? {}), delayChildren: delay },
    },
  };

  return (
    <Tag
      aria-label={words}
      variants={wrapper}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
      className={cn(className)}
    >
      {words.split(" ").map((word, i) => (
        <motion.span key={i} aria-hidden variants={framerProps} className="inline-block pr-[0.25em]">
          {word === "" ? " " : word}
        </motion.span>
      ))}
    </Tag>
  );
}
