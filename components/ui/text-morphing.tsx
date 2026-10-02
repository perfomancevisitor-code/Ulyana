"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

/*
  «Жидкое» перетекание слов (эффект Text Morphing).
  Два слоя текста плавно меняются местами: уходящий размывается и гаснет, приходящий
  проявляется из размытия. Поверх обоих стоит SVG-фильтр с порогом по прозрачности,
  из-за чего размытие превращается в густую каплю, и слова будто переливаются друг в друга.
  Кадры считаются напрямую в DOM (без setState), поэтому React не перерисовывается.
  Эффект написан с нуля по описанию, а не скопирован с 21st.dev.
*/

type TextMorphingProps = {
  texts: string[];
  /** Секунд на само перетекание */
  morphTime?: number;
  /** Секунд, пока слово стоит неподвижно */
  hold?: number;
  className?: string;
  textClassName?: string;
};

export function TextMorphing({ texts, morphTime = 1.3, hold = 1.9, className, textClassName }: TextMorphingProps) {
  const fid = `morph-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const a = useRef<HTMLSpanElement>(null);
  const b = useRef<HTMLSpanElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const longest = texts.reduce((x, y) => (y.length > x.length ? y : x), "");

  useEffect(() => {
    const t1 = a.current;
    const t2 = b.current;
    const n = texts.length;
    if (!t1 || !t2 || n === 0) return;

    // Без анимации (или одно слово): просто показываем первое слово.
    if (reduce || n < 2) {
      t1.textContent = texts[0];
      t1.style.opacity = "1";
      t2.style.opacity = "0";
      return;
    }

    const show = (el: HTMLSpanElement, fraction: number) => {
      el.style.filter = `blur(${Math.min(8 / fraction - 8, 100)}px)`;
      el.style.opacity = `${Math.pow(fraction, 0.4) * 100}%`;
    };

    let index = n - 1; // первое показанное слово — texts[0] (слой b)
    let morph = 0;
    let cooldown = 0.2;
    let last = performance.now();
    let raf = 0;

    t1.textContent = texts[index % n];
    t2.textContent = texts[(index + 1) % n];

    // Фильтр с порогом нужен только пока слова перетекают. В покое он снимается,
    // и текст рисуется обычным браузерным рендером: чёткие края и субпиксельное сглаживание.
    const box = wrap.current;
    const setGoo = (on: boolean) => {
      if (box) box.style.filter = on ? `url(#${fid})` : "none";
    };

    const settle = () => {
      setGoo(false);
      morph = 0;
      t2.style.filter = "";
      t2.style.opacity = "100%";
      t1.style.filter = "";
      t1.style.opacity = "0%";
    };
    settle();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      const wasWaiting = cooldown > 0;
      cooldown -= dt;

      if (cooldown <= 0) {
        if (wasWaiting) {
          index++;
          t1.textContent = texts[index % n];
          t2.textContent = texts[(index + 1) % n];
        }
        morph -= cooldown;
        cooldown = 0;
        let fraction = morph / morphTime;
        if (fraction > 1) {
          cooldown = hold;
          fraction = 1;
        }
        if (fraction >= 1) {
          settle();
          return;
        }
        setGoo(true);
        show(t2, fraction);
        show(t1, 1 - fraction);
      } else {
        settle();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [texts, morphTime, hold, reduce, fid]);

  const layer = cn("absolute left-[0.15em] top-[0.15em] whitespace-nowrap", textClassName);

  return (
    <span aria-hidden className={cn("relative block", className)}>
      <svg className="pointer-events-none absolute size-0" focusable="false">
        <defs>
          <filter id={fid} x="-20%" y="-50%" width="140%" height="200%" colorInterpolationFilters="sRGB">
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" />
          </filter>
        </defs>
      </svg>
      {/* Поля вокруг текста оставляют место для размытия, отрицательный margin возвращает раскладку на место */}
      <span ref={wrap} className="relative -m-[0.15em] block p-[0.15em]">
        <span className={cn("invisible block whitespace-nowrap", textClassName)}>{longest}</span>
        <span ref={a} className={layer} />
        <span ref={b} className={layer} />
      </span>
    </span>
  );
}
