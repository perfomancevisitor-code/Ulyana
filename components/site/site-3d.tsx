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

/*
  Сине-белый 3D-фон всей главной страницы, без WebGL.
  1) Canvas-меш из больших мягких пятен, очень медленно дрейфует.
  2) CSS 3D-сцена: стеклянные плиты, кубы и колонны (намёк на здание суда).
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

const glass = {
  background: "linear-gradient(140deg, rgba(255,255,255,.82), rgba(255,255,255,.16) 58%, rgba(150,185,255,.38))",
  border: "1px solid rgba(255,255,255,.9)",
  backdropFilter: "blur(12px)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,.95), 0 40px 60px -30px rgba(22,58,158,.5), 0 0 0 1px rgba(31,79,216,.05)",
} satisfies CSSProperties;

function Slab({ w, h, tilt }: { w: number; h: number; tilt: string }) {
  return <div className="rounded-[28px]" style={{ width: w, height: h, transform: tilt, ...glass }} />;
}

function Cube({ size }: { size: number }) {
  const half = size / 2;
  const face = (t: string): CSSProperties => ({
    position: "absolute",
    inset: 0,
    transform: `${t} translateZ(${half}px)`,
    background: "linear-gradient(145deg, rgba(255,255,255,.7), rgba(120,160,250,.28) 60%, rgba(31,79,216,.32))",
    border: "1px solid rgba(255,255,255,.85)",
    borderRadius: 10,
    boxShadow: "inset 0 0 22px rgba(255,255,255,.55)",
  });
  return (
    <div style={{ width: size, height: size, perspective: 900 }}>
      <div className="cube-spin relative size-full" style={{ transformStyle: "preserve-3d" }}>
        {["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(270deg)", "rotateX(90deg)", "rotateX(-90deg)"].map(
          (t) => (
            <div key={t} style={face(t)} />
          )
        )}
      </div>
    </div>
  );
}

function Column({ w, h }: { w: number; h: number }) {
  return (
    <div style={{ width: w, height: h }} className="flex flex-col items-center">
      <div className="h-[10px] rounded-md" style={{ width: w + 22, ...glass, backdropFilter: undefined }} />
      <div
        className="mt-[3px] flex-1 rounded-[6px]"
        style={{
          width: w,
          background:
            "repeating-linear-gradient(90deg, rgba(255,255,255,.75) 0 5px, rgba(180,205,255,.35) 5px 9px, rgba(60,105,230,.32) 9px 12px), linear-gradient(180deg, rgba(255,255,255,.4), rgba(150,185,255,.25))",
          border: "1px solid rgba(255,255,255,.85)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,.9), 0 40px 60px -30px rgba(22,58,158,.45)",
        }}
      />
      <div className="mt-[3px] h-[12px] rounded-md" style={{ width: w + 26, ...glass, backdropFilter: undefined }} />
    </div>
  );
}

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
  { id: "slab-a", left: "5%", z: 40, from: "22vh", to: "-160vh", float: { dur: 12, delay: 0, dx: 8, dy: -14, rot: 2 }, node: <Slab w={210} h={290} tilt="rotateY(28deg) rotateX(8deg) rotateZ(-5deg)" /> },
  { id: "cube-b", left: "88%", z: 110, from: "70vh", to: "-230vh", float: { dur: 9, delay: 1.7, dx: -8, dy: -16, rot: 4 }, node: <Cube size={96} /> },
  { id: "col-c", left: "80%", z: -70, from: "6vh", to: "-110vh", blur: 1.2, opacity: 0.85, float: { dur: 14, delay: 3.1, dx: 6, dy: -12, rot: 1 }, node: <Column w={54} h={360} /> },
  { id: "slab-d", left: "64%", z: -10, from: "120vh", to: "-150vh", float: { dur: 11, delay: 4.3, dx: -10, dy: -18, rot: 3 }, node: <Slab w={180} h={240} tilt="rotateY(-30deg) rotateX(10deg) rotateZ(6deg)" /> },
  { id: "cube-e", left: "3%", z: -130, from: "80vh", to: "-90vh", blur: 1.6, opacity: 0.8, float: { dur: 10, delay: 2.2, dx: 6, dy: -10, rot: 3 }, node: <Cube size={62} /> },
  { id: "col-f", left: "24%", z: -110, from: "140vh", to: "-60vh", blur: 1, opacity: 0.75, float: { dur: 13, delay: 5.2, dx: -5, dy: -14, rot: 1 }, node: <Column w={42} h={300} /> },
  { id: "slab-g", left: "42%", z: -60, from: "190vh", to: "-30vh", opacity: 0.8, float: { dur: 12, delay: 6.1, dx: 8, dy: -12, rot: 2 }, node: <Slab w={150} h={200} tilt="rotateY(24deg) rotateX(-8deg) rotateZ(-4deg)" /> },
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
