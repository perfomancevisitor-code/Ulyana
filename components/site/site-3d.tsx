"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/*
  Сине-белый 3D-фон всей главной страницы: большие мягкие пятна (кобальт, голубой, белый)
  на низкоразрешённом canvas с размытием, очень медленно дрейфуют и дают объёмный
  «меш-градиент». Слой fixed, под контентом; секции полупрозрачные, поэтому фон
  виден на всей странице. Никаких моделей и тяжёлого WebGL.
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


export function Site3D() {
  const reduce = useReducedMotion() ?? false;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <MeshCanvas reduce={reduce} />
    </div>
  );
}
