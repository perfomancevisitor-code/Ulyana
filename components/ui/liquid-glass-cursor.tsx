"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";

/*
  Курсор «жидкое стекло» (по мотивам Liquid Glass Button с 21st.dev, написан с нуля).
  За курсором с лёгкой пружинной задержкой следует стеклянная линза: она размывает и
  преломляет то, что под ней (SVG-фильтр feTurbulence + feDisplacementMap через backdrop-filter),
  а над кнопками и ссылками раздувается. Обычный курсор остаётся: линза только украшает.
  Работает только на устройствах с мышью; на телефонах и при reduced-motion не показывается.
  Преломление через url(#filter) поддерживает Chromium; в Safari/Firefox остаётся мягкое матовое стекло.
*/

const SIZE = 44;
const INTERACTIVE = "a, button, [role='button'], input, textarea, select, label, summary";

export function LiquidGlassCursor() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [down, setDown] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 520, damping: 38, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 520, damping: 38, mass: 0.6 });

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled || reduce) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const t = e.target as Element | null;
      setHover(!!t?.closest?.(INTERACTIVE));
    };
    const leave = () => setVisible(false);
    const press = () => setDown(true);
    const release = () => setDown(false);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
    };
  }, [enabled, reduce, x, y]);

  if (!enabled || reduce) return null;

  const scale = down ? 0.85 : hover ? 1.75 : 1;

  return (
    <>
      <svg aria-hidden className="pointer-events-none absolute size-0" focusable="false">
        <defs>
          <filter id="liquid-glass-cursor" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.05 0.05" numOctaves="1" seed="2" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
            <feDisplacementMap in="SourceGraphic" in2="soft" scale="38" xChannelSelector="R" yChannelSelector="B" result="warp" />
            <feGaussianBlur in="warp" stdDeviation="0.6" />
          </filter>
        </defs>
      </svg>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[100]"
        style={{ x: sx, y: sy }}
      >
        <motion.div
          className="relative -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ width: SIZE, height: SIZE }}
          animate={{ scale, opacity: visible ? 1 : 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 26 }}
        >
          {/* Преломление фона */}
          <div
            className="absolute inset-0 overflow-hidden rounded-full"
            style={{
              backdropFilter: 'url("#liquid-glass-cursor") blur(1.5px) saturate(1.6)',
              WebkitBackdropFilter: "blur(4px) saturate(1.6)",
            }}
          />
          {/* Блики и объём стекла */}
          <div className="absolute inset-0 rounded-full border border-white/60 bg-white/10 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),inset_0_-6px_10px_rgba(31,79,216,0.18),0_8px_24px_-8px_rgba(22,58,158,0.45)]" />
          <div className="absolute left-[18%] top-[12%] h-[28%] w-[42%] rounded-full bg-gradient-to-b from-white/80 to-white/0 blur-[1px]" />
        </motion.div>
      </motion.div>
    </>
  );
}
