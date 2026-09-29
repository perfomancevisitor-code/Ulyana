"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";

/*
  3D-фон первого экрана: без WebGL.
  1) Canvas-меш из больших мягких пятен (синий, голубой, белый), дрейфует очень медленно.
  2) CSS 3D-сцена: кольцо, стеклянная плита, глянцевые сферы на разной глубине.
     Сцена мягко наклоняется за курсором, слои смещаются по-разному (параллакс).
  Слои: back (под контентом) и front (над контентом, без pointer-events).
*/

type Blob = { rgb: string; a: number; r: number; ox: number; oy: number; sx: number; sy: number; p: number };

const BLOBS: Blob[] = [
  { rgb: "31,79,216", a: 0.6, r: 0.58, ox: 0.86, oy: 0.22, sx: 0.00021, sy: 0.00017, p: 0 },
  { rgb: "96,165,250", a: 0.55, r: 0.52, ox: 0.66, oy: 0.88, sx: 0.00017, sy: 0.00023, p: 2 },
  { rgb: "22,58,158", a: 0.34, r: 0.42, ox: 0.98, oy: 0.78, sx: 0.00019, sy: 0.00015, p: 4 },
  { rgb: "186,210,255", a: 0.7, r: 0.6, ox: 0.16, oy: 0.92, sx: 0.00015, sy: 0.00019, p: 1 },
  { rgb: "255,255,255", a: 0.95, r: 0.55, ox: 0.3, oy: 0.4, sx: 0.00013, sy: 0.00021, p: 3 },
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
    let visible = true;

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
        const rad = b.r * Math.max(w, h);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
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
      if (running || reduce || !visible || document.hidden) return;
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
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduce]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="absolute inset-[-8%] size-[116%] max-w-none scale-105 blur-[26px] saturate-[1.15]"
    />
  );
}

// ---------------------------------------------------------------------------
// 3D-объекты

type FloatVars = CSSProperties & Record<`--${string}`, string>;

const floatStyle = (dur: number, delay: number, dx: number, dy: number, rot: number): FloatVars => ({
  "--dur": `${dur}s`,
  "--delay": `${delay}s`,
  "--dx": `${dx}px`,
  "--dy": `${dy}px`,
  "--rot": `${rot}deg`,
});

function Sphere({
  size,
  variant,
  blur = 0,
  opacity = 1,
}: {
  size: number;
  variant: "cobalt" | "ink" | "glass";
  blur?: number;
  opacity?: number;
}) {
  const skin = {
    cobalt: {
      background:
        "radial-gradient(circle at 32% 26%, #ffffff 0%, #d6e4ff 9%, #7fa4f6 30%, #2a5be0 58%, #12318f 100%)",
      boxShadow:
        "inset -12px -16px 28px rgba(8,26,100,.5), inset 8px 10px 16px rgba(255,255,255,.45), 0 34px 50px -22px rgba(31,79,216,.55)",
    },
    ink: {
      background:
        "radial-gradient(circle at 32% 26%, #9aa6c0 0%, #4a5670 14%, #1a2130 46%, #0a0d14 100%)",
      boxShadow:
        "inset -8px -10px 18px rgba(0,0,0,.6), inset 6px 8px 12px rgba(255,255,255,.22), 0 28px 40px -20px rgba(14,17,22,.6)",
    },
    glass: {
      background:
        "radial-gradient(circle at 30% 24%, rgba(255,255,255,.95) 0%, rgba(214,228,255,.55) 22%, rgba(140,175,250,.28) 60%, rgba(96,140,240,.4) 100%)",
      boxShadow:
        "inset -10px -14px 26px rgba(31,79,216,.28), inset 6px 8px 14px rgba(255,255,255,.8), 0 30px 46px -24px rgba(31,79,216,.4)",
      backdropFilter: "blur(6px)",
      border: "1px solid rgba(255,255,255,.7)",
    },
  }[variant];

  return (
    <div
      className="rounded-full"
      style={{ width: size, height: size, opacity, filter: blur ? `blur(${blur}px)` : undefined, ...skin }}
    />
  );
}

function Layer({
  z,
  className,
  float,
  children,
}: {
  z: number;
  className: string;
  float: FloatVars;
  children: React.ReactNode;
}) {
  return (
    <div className={`absolute ${className}`} style={{ transform: `translateZ(${z}px)`, transformStyle: "preserve-3d" }}>
      <div className="f3d" style={float}>
        {children}
      </div>
    </div>
  );
}

export function Hero3D() {
  const reduce = useReducedMotion() ?? false;
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 40, damping: 16, mass: 1.2 });
  const sry = useSpring(ry, { stiffness: 40, damping: 16, mass: 1.2 });
  const host = useRef<HTMLDivElement>(null);

  // Наклон сцены за курсором: motion values, без ререндеров React.
  useEffect(() => {
    if (reduce) return;
    const section = host.current?.parentElement;
    if (!section) return;
    const move = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      ry.set(nx * 9);
      rx.set(-ny * 7);
    };
    const leave = () => {
      rx.set(0);
      ry.set(0);
    };
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", leave);
    return () => {
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
    };
  }, [reduce, rx, ry]);

  const scene = { rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" as const };

  return (
    <div ref={host} aria-hidden className="pointer-events-none absolute inset-0">
      {/* Фон: меш-градиент */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <MeshCanvas reduce={reduce} />
        {/* Читаемость текста слева и плавный выход в следующую секцию */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(251,252,254,0.85)_0%,rgba(251,252,254,0.35)_38%,rgba(251,252,254,0)_65%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-white" />
      </div>

      {/* Сцена под контентом */}
      <div className="absolute inset-0 z-0 hidden overflow-hidden md:block" style={{ perspective: 1300, perspectiveOrigin: "60% 40%" }}>
        <motion.div className="absolute inset-0" style={scene}>
          {/* кольцо, как орбита */}
          <Layer z={-90} className="right-[3%] top-[6%]" float={floatStyle(13, 0, 10, -14, 3)}>
            <div style={{ transform: "rotateX(66deg) rotateY(-12deg)" }}>
              <div
                className="spin3d size-[420px] rounded-full"
                style={{
                  background: "conic-gradient(from 0deg, #1f4fd8, #9db8f5, #ffffff, #4f7be8, #163a9e, #1f4fd8)",
                  WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 26px), #000 calc(100% - 25px))",
                  mask: "radial-gradient(farthest-side, transparent calc(100% - 26px), #000 calc(100% - 25px))",
                  filter: "drop-shadow(0 20px 24px rgba(31,79,216,.35))",
                }}
              />
            </div>
          </Layer>

          {/* стеклянная плита */}
          <Layer z={-30} className="left-[47%] top-[58%] hidden xl:block" float={floatStyle(11, 1.7, -8, -16, 2)}>
            <div
              className="h-[250px] w-[170px] rounded-[28px]"
              style={{
                transform: "rotateY(-28deg) rotateX(10deg) rotateZ(6deg)",
                background: "linear-gradient(140deg, rgba(255,255,255,.85), rgba(255,255,255,.18) 60%, rgba(160,190,255,.35))",
                border: "1px solid rgba(255,255,255,.9)",
                backdropFilter: "blur(14px)",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,.95), 0 40px 60px -28px rgba(22,58,158,.5), 0 0 0 1px rgba(31,79,216,.06)",
              }}
            />
          </Layer>

          {/* дальняя сфера в дымке */}
          <Layer z={-160} className="left-[43%] top-[9%]" float={floatStyle(9, 3.1, 6, -12, 0)}>
            <Sphere size={54} variant="cobalt" blur={1.5} opacity={0.75} />
          </Layer>
        </motion.div>
      </div>

      {/* Сцена над контентом: маленькие объекты по краям, текст не перекрывают */}
      <div className="absolute inset-0 z-20 hidden overflow-hidden lg:block" style={{ perspective: 1300, perspectiveOrigin: "60% 40%" }}>
        <motion.div className="absolute inset-0" style={scene}>
          <Layer z={110} className="left-[41%] bottom-[10%] hidden xl:block" float={floatStyle(8, 0.6, 8, -18, 5)}>
            <Sphere size={132} variant="cobalt" />
          </Layer>
          <Layer z={150} className="right-[2%] top-[20%]" float={floatStyle(7, 2.3, -6, -14, 4)}>
            <Sphere size={46} variant="ink" />
          </Layer>
          <Layer z={60} className="right-[27%] top-[4%]" float={floatStyle(10, 4.3, 10, -12, 3)}>
            <Sphere size={86} variant="glass" />
          </Layer>
        </motion.div>
      </div>
    </div>
  );
}
