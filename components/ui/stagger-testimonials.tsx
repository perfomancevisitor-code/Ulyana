"use client";

import { CaretLeft, CaretRight, Quotes } from "@phosphor-icons/react";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { OriginButton } from "@/components/ui/origin-button";
import { cn } from "@/lib/utils";

/*
  Карусель отзывов «шахматкой» (по мотивам stagger-testimonials с 21st.dev):
  карточки лежат внахлёст, центральная выделена и крупнее, по клику на соседнюю
  (или стрелкам, или сама каждые несколько секунд) карусель прокручивается.
  Оформлено под наш стиль: скруглённые карточки, кобальт в центре, фото клиента.
*/

export type TestimonialItem = {
  id: string;
  quote: string;
  name: string;
  role: string;
  photo: string;
  result?: { value: string; caption: string };
};

type Entry = TestimonialItem & { key: string };

const AUTOPLAY_MS = 6500;

function Card({
  item,
  position,
  w,
  h,
  onPick,
}: {
  item: TestimonialItem;
  position: number;
  w: number;
  h: number;
  onPick: (steps: number) => void;
}) {
  const center = position === 0;
  const visible = Math.abs(position) <= 2;
  const tilt = center ? 0 : position % 2 ? 2.2 : -2.2;
  const lift = center ? -26 : position % 2 ? 16 : -10;

  const body = (
    <>
      <div className="flex items-center gap-3.5">
        <Image
          src={item.photo}
          alt={`Фото: ${item.name}`}
          width={112}
          height={112}
          className={cn("size-14 shrink-0 rounded-2xl object-cover", center ? "ring-2 ring-white/50" : "ring-1 ring-line")}
        />
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold tracking-[-0.01em]">{item.name}</p>
          <p className={cn("truncate text-[14px]", center ? "text-white/75" : "text-muted-foreground")}>{item.role}</p>
        </div>
      </div>

      <p className="relative mt-5 text-[17px] font-medium leading-relaxed sm:text-[18px]">
        <Quotes
          size={26}
          weight="fill"
          aria-hidden
          className={cn("mb-1 block", center ? "text-white/35" : "text-cobalt/30")}
        />
        {item.quote}
      </p>

      {item.result && (
        <div
          className={cn(
            "mt-auto flex items-baseline gap-2 rounded-xl px-4 py-3",
            center ? "bg-white/15" : "bg-cobalt-soft"
          )}
        >
          <span className={cn("whitespace-nowrap text-[22px] font-semibold tracking-[-0.03em]", center ? "text-white" : "text-cobalt-deep")}>
            {item.result.value}
          </span>
          <span className={cn("text-[14px]", center ? "text-white/80" : "text-ink-2")}>{item.result.caption}</span>
        </div>
      )}
    </>
  );

  const common = cn(
    "absolute left-1/2 top-1/2 flex flex-col rounded-[22px] p-6 text-left transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-7",
    center
      ? "z-10 bg-cobalt text-white shadow-[0_40px_70px_-34px_rgba(22,58,158,0.8)]"
      : "z-0 cursor-pointer border border-line bg-white text-ink shadow-[0_24px_50px_-36px_rgba(22,58,158,0.45)] hover:border-cobalt/40",
    !visible && "pointer-events-none"
  );
  const style = {
    width: w,
    height: h,
    opacity: visible ? 1 : 0,
    transform: `translate(-50%, -50%) translateX(${(w / 1.42) * position}px) translateY(${lift}px) rotate(${tilt}deg) scale(${center ? 1 : 0.94})`,
  };

  if (center) {
    return (
      <article className={common} style={style} aria-current="true">
        {body}
      </article>
    );
  }
  return (
    <div
      role="button"
      tabIndex={visible ? 0 : -1}
      aria-label={`Показать отзыв: ${item.name}`}
      aria-hidden={!visible}
      onClick={() => onPick(position)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick(position);
        }
      }}
      className={cn(common, "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}
      style={style}
    >
      {body}
    </div>
  );
}

export function StaggerTestimonials({ items }: { items: TestimonialItem[] }) {
  const reduce = useReducedMotion();
  const [list, setList] = useState<Entry[]>(() => items.map((i) => ({ ...i, key: i.id })));
  const [size, setSize] = useState({ w: 360, h: 420, box: 620 });
  const paused = useRef(false);
  const counter = useRef(0);

  const move = useCallback((steps: number) => {
    setList((prev) => {
      const next = [...prev];
      if (steps > 0) {
        for (let i = 0; i < steps; i++) {
          const first = next.shift();
          if (first) next.push({ ...first, key: `${first.id}-${++counter.current}` });
        }
      } else {
        for (let i = 0; i < -steps; i++) {
          const last = next.pop();
          if (last) next.unshift({ ...last, key: `${last.id}-${++counter.current}` });
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const update = () => {
      const wide = window.matchMedia("(min-width: 640px)").matches;
      setSize(wide ? { w: 360, h: 420, box: 620 } : { w: 282, h: 410, box: 590 });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Автопрокрутка: стоит на паузе, пока курсор или фокус внутри, и выключена при reduced-motion.
  useEffect(() => {
    if (reduce || items.length < 2) return;
    const id = window.setInterval(() => {
      if (!paused.current && !document.hidden) move(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [reduce, items.length, move]);

  const half = list.length / 2;
  return (
    <div
      role="region"
      aria-roledescription="карусель"
      aria-label="Отзывы клиентов"
      className="relative w-full overflow-hidden"
      style={{ height: size.box }}
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
      onFocusCapture={() => (paused.current = true)}
      onBlurCapture={() => (paused.current = false)}
    >
      {list.map((entry, index) => {
        const position = list.length % 2 ? index - (list.length + 1) / 2 : index - half;
        return <Card key={entry.key} item={entry} position={position} w={size.w} h={size.h} onPick={move} />;
      })}

      <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 gap-3">
        <OriginButton onClick={() => move(-1)} aria-label="Предыдущий отзыв" className="size-12 rounded-full px-0">
          <CaretLeft size={18} weight="bold" />
        </OriginButton>
        <OriginButton onClick={() => move(1)} aria-label="Следующий отзыв" className="size-12 rounded-full px-0">
          <CaretRight size={18} weight="bold" />
        </OriginButton>
      </div>
    </div>
  );
}

export default StaggerTestimonials;
