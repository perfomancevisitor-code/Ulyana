"use client";

import { cn } from "@/lib/utils";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import React, { useEffect, useRef, useState } from "react";

type HighlightDirection = "left" | "right" | "top" | "bottom";

interface TactileHighlightProps {
  children: React.ReactNode;
  className?: string;
  direction?: HighlightDirection;
  delay?: number;
  trigger?: "auto" | "hover" | "inView";
  tone?: "ink" | "cobalt";
}

/**
 * TactileHighlight: текст, под который «выезжает» тёмный блок.
 *
 * Оригинальный компонент (21st.dev) красит текст через mix-blend-difference, что даёт
 * правильные цвета только на белом фоне. На цветном/градиентном фоне сайта текст
 * получился бы коричневатым, поэтому здесь два слоя:
 *   1) основной текст тёмного цвета;
 *   2) белая копия текста, которую открывает clip-path синхронно с блоком.
 * Контраст всегда верный: тёмный на светлом, белый на тёмном блоке.
 */
export const TactileHighlight = ({
  children,
  className,
  direction = "left",
  delay = 0.1,
  trigger = "inView",
  tone = "ink",
}: TactileHighlightProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  // once: false, чтобы анимация красиво проигрывалась снова при возврате к блоку
  const isInView = useInView(ref, { once: false, margin: "-10%" });
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const active = trigger === "auto" || (trigger === "inView" && isInView) || (trigger === "hover" && hovered);

  // p: прогресс заливки 0..1, им управляются и блок, и белая копия текста
  const p = useMotionValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      p.set(1);
      return;
    }
    const controls = animate(
      p,
      active ? 1 : 0,
      active
        ? { type: "spring", damping: 22, stiffness: 130, mass: 0.8, delay }
        : { duration: 0.35, ease: [0.4, 0, 1, 1] }
    );
    return () => controls.stop();
  }, [active, delay, p, reduce]);

  const horizontal = direction === "left" || direction === "right";
  const originX = direction === "left" ? 0 : direction === "right" ? 1 : 0.5;
  const originY = direction === "top" ? 0 : direction === "bottom" ? 1 : 0.5;

  const borderRadius = useTransform(p, [0, 1], [12, 4]); // сначала круглый, затем «щёлкает» в острые углы
  // Края глифов (например, хвост «у») выступают за рамку текста. Белая копия обрезается с запасом
  // (-20%) по всем сторонам, кроме движущейся, а тёмный текст обрезается зеркально:
  // иначе в углах букв остаются тёмные «заусенцы», когда блок уже залит.
  const clipPath = useTransform(p, (v) => {
    const r = Math.min(100, Math.max(0, 1 - v) * 100);
    const e = r < 0.01 ? -20 : r; // полностью залито: открываем и выступающие края
    if (direction === "left") return `inset(-20% ${e}% -20% -20%)`;
    if (direction === "right") return `inset(-20% -20% -20% ${e}%)`;
    if (direction === "top") return `inset(-20% -20% ${e}% -20%)`;
    return `inset(${e}% -20% -20% -20%)`;
  });
  const darkClip = useTransform(p, (v) => {
    const r = Math.min(100, Math.max(0, 1 - v) * 100);
    const s = 100 - r; // ширина залитой части
    if (direction === "left") return `inset(-20% -20% -20% ${s}%)`;
    if (direction === "right") return `inset(-20% ${s}% -20% -20%)`;
    if (direction === "top") return `inset(${s}% -20% -20% -20%)`;
    return `inset(-20% -20% ${s}% -20%)`;
  });

  return (
    <span
      ref={ref}
      className={cn("relative inline-block cursor-default whitespace-nowrap", className)}
      style={{ padding: "0 0.15em", margin: "0 -0.15em" }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <motion.span
        className="relative inline-block"
        whileHover={
          trigger === "hover" || reduce
            ? undefined
            : {
                scale: 1.04,
                rotate: direction === "left" ? -1.2 : direction === "right" ? 1.2 : 0,
                transition: { type: "spring", damping: 15, stiffness: 400 },
              }
        }
      >
        {/* Тёмный блок */}
        <motion.span
          aria-hidden
          className={cn("absolute -inset-x-[0.15em] inset-y-0 z-0 shadow-xl", tone === "cobalt" ? "bg-cobalt" : "bg-ink")}
          style={{
            scaleX: horizontal ? p : 1,
            scaleY: horizontal ? 1 : p,
            originX,
            originY,
            borderRadius,
          }}
        />
        {/* Основной текст */}
        <motion.span className="relative z-10 text-ink" style={{ clipPath: darkClip }}>
          {children}
        </motion.span>
        {/* Белая копия поверх блока: открывается вместе с ним */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 text-white"
          style={{ clipPath }}
        >
          {children}
        </motion.span>
      </motion.span>
    </span>
  );
};

export default TactileHighlight;
