"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { BookRow, BookStack, Column, Gavel, Scales, Temple } from "./legal-objects";

/*
  Сине-белый 3D-фон всей главной страницы, без WebGL.
  1) Canvas-меш из больших мягких пятен, очень медленно дрейфует.
  2) CSS 3D-сцена: колонны, здание суда, кодексы, судейский молоток и весы.
     Каждый объект на своей глубине и плывёт с своей скоростью при прокрутке (параллакс),
     вся сцена мягко наклоняется за курсором.
  Слой fixed, под контентом; секции полупрозрачные, поэтому графика видна на всей странице.
*/

type Blob = { rgb: string; a: number; r: number; ox: number; oy: number; sx: number; sy: number; p: number };

const BLOBS: Blob[] = [
  { rgb: "31,79,216", a: 0.42, r: 0.55, ox: 0.88, oy: 0.2, sx: 0.00021, sy: 0.00017, p: 0 },
  { rgb: "96,165,250", a: 0.42, r: 0.5, ox: 0.62, oy: 0.9, sx: 0.00017, sy: 0.00023, p: 2 },
  { rgb: "22,58,158", a: 0.2, r: 0.42, ox: 1.0, oy: 0.8, sx: 0.00019, sy: 0.00015, p: 4 },
  { rgb: "186,210,255", a: 0.6, r: 0.6, ox: 0.12, oy: 0.9, sx: 0.00015, sy: 0.00019, p: 1 },
  { rgb: "96,165,250", a: 0.3, r: 0.45, ox: 0.1, oy: 0.15, sx: 0.00018, sy: 0.00013, p: 5 },
  { rgb: "255,255,255", a: 0.95, r: 0.55, ox: 0.4, oy: 0.45, sx: 0.00013, sy: 0.00021, p: 3 },
];

function MeshCanvas({ reduce }: { reduce: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;

    const resize = () => {
      const box = canvas.parentElement!.getBoundingClientRect();
      // низкое разрешение: мягкость меша даёт масштабирование и blur
      w = canvas.width = Math.max(120, Math.round(box.width / 6));
      h = canvas.height = Math.max(90, Math.round(box.height / 6));
    };

    const draw = (t: number) => {
      ctx.fillStyle = "#f6f9ff";
      ctx.fillRect(0, 0, w, h);
      for (const b of BLOBS) {
        const x = (b.ox + 0.2 * Math.sin(t * b.sx + b.p)) * w;
        const y = (b.oy + 0.18 * Math.cos(t * b.sy + b.p)) * h;
        const g = ctx.createRadialGradient(x, y, 0, x, y, b.r * Math.max(w, h));
        g.addColorStop(0, `rgba(${b.rgb},${b.a})`);
        g.addColorStop(1, `rgba(${b.rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reduce || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    draw(4200);
    start();

    const ro = new ResizeObserver(() => {
      resize();
      draw(4200);
    });
    ro.observe(canvas.parentElement!);
    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduce]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="absolute inset-[-8%] size-[116%] max-w-none scale-105 blur-[28px] saturate-[1.1]"
    />
  );
}

// ---------------------------------------------------------------------------
// Стеклянные 3D-объекты

type FloatVars = CSSProperties & Record<`--${string}`, string>;

type Obj = {
  id: string;
  left: string; // позиция по горизонтали в окне
  z: number; // глубина: дальше (минус) мельче и бледнее
  from: string; // где объект в начале страницы (vh от верха окна)
  to: string; // где в конце страницы
  blur?: number;
  opacity?: number;
  float: { dur: number; delay: number; dx: number; dy: number; rot: number };
  node: React.ReactNode;
};

const OBJECTS: Obj[] = [
  { id: "col-mid", left: "49.5%", z: -50, from: "6vh", to: "-130vh", opacity: 0.85, float: { dur: 13, delay: 0.8, dx: 3, dy: -10, rot: 0.8 }, node: <Column w={50} h={330} /> },
  { id: "col-a", left: "88%", z: -60, from: "2vh", to: "-110vh", blur: 1, opacity: 0.9, float: { dur: 14, delay: 3.1, dx: 6, dy: -12, rot: 1 }, node: <Column w={54} h={360} /> },
  { id: "books-stack", left: "3%", z: 70, from: "118vh", to: "-175vh", opacity: 0.62, float: { dur: 12, delay: 0, dx: 6, dy: -12, rot: 1.5 }, node: <BookStack /> },
  { id: "scales", left: "72%", z: 20, from: "92vh", to: "-200vh", opacity: 0.7, float: { dur: 11, delay: 1.7, dx: -8, dy: -14, rot: 1.5 }, node: <Scales /> },
  { id: "gavel", left: "4%", z: 100, from: "185vh", to: "-125vh", opacity: 0.62, float: { dur: 9, delay: 4.3, dx: 8, dy: -14, rot: 2 }, node: <Gavel /> },
  { id: "temple", left: "52%", z: -150, from: "150vh", to: "-60vh", blur: 1.2, opacity: 0.7, float: { dur: 15, delay: 2.2, dx: -6, dy: -10, rot: 0.8 }, node: <Temple /> },
  { id: "book-row", left: "84%", z: 90, from: "125vh", to: "-230vh", opacity: 0.68, float: { dur: 10, delay: 5.2, dx: -6, dy: -12, rot: 1 }, node: <BookRow /> },
  { id: "col-b", left: "21%", z: -110, from: "165vh", to: "-70vh", blur: 1, opacity: 0.6, float: { dur: 13, delay: 6.1, dx: -5, dy: -14, rot: 1 }, node: <Column w={42} h={300} /> },
  { id: "col-c", left: "68%", z: -180, from: "135vh", to: "-95vh", blur: 1.8, opacity: 0.5, float: { dur: 16, delay: 7.4, dx: 5, dy: -10, rot: 0.6 }, node: <Column w={34} h={240} /> },
];

function Floating({ o, progress }: { o: Obj; progress: MotionValue<number> }) {
  const y = useTransform(progress, [0, 1], [o.from, o.to]);
  const f = o.float;
  const vars: FloatVars = {
    "--dur": `${f.dur}s`,
    "--delay": `${f.delay}s`,
    "--dx": `${f.dx}px`,
    "--dy": `${f.dy}px`,
    "--rot": `${f.rot}deg`,
  };
  return (
    <motion.div
      className="absolute top-0"
      style={{ left: o.left, y, transform: undefined, transformStyle: "preserve-3d" }}
    >
      <div style={{ transform: `translateZ(${o.z}px)`, transformStyle: "preserve-3d" }}>
        <div
          className="f3d"
          style={{ ...vars, opacity: o.opacity, filter: o.blur ? `blur(${o.blur}px)` : undefined }}
        >
          {o.node}
        </div>
      </div>
    </motion.div>
  );
}

export function Site3D() {
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 40, damping: 16, mass: 1.2 });
  const sry = useSpring(ry, { stiffness: 40, damping: 16, mass: 1.2 });

  // Наклон сцены за курсором: motion values, без ререндеров React.
  useEffect(() => {
    if (reduce) return;
    const move = (e: PointerEvent) => {
      ry.set((e.clientX / window.innerWidth - 0.5) * 9);
      rx.set(-(e.clientY / window.innerHeight - 0.5) * 7);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce, rx, ry]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <MeshCanvas reduce={reduce} />
      <div
        className="absolute inset-0 hidden md:block"
        style={{ perspective: 1400, perspectiveOrigin: "55% 40%" }}
      >
        <motion.div className="absolute inset-0" style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }}>
          {OBJECTS.map((o) => (
            <Floating key={o.id} o={o} progress={scrollYProgress} />
          ))}
        </motion.div>
      </div>
    </div>
  );
}
