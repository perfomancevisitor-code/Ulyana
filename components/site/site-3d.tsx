"use client";

import { MeshGradient } from "@paper-design/shaders-react";
import { useReducedMotion } from "motion/react";

/*
  Фон всей главной страницы: «переливающийся» меш-градиент на шейдере (Paper Shaders).
  Цветовые пятна плывут по своим траекториям и закручиваются, как в референсе с 21st.dev,
  но в нашей гамме: белый, ледяной голубой, кобальт. Один лёгкий фрагментный шейдер,
  без 3D-моделей. Шейдер сам замирает, когда вкладка скрыта; при reduced-motion стоит на месте.
  Слой fixed, под контентом; секции полупрозрачные, поэтому фон виден на всей странице.
*/

// Порядок важен: светлые цвета занимают большую часть площади, кобальт даёт глубину.
const COLORS = ["#f7faff", "#d6e3ff", "#6f97f5", "#1f4fd8", "#bcd0ff", "#ffffff"];

export function Site3D() {
  const reduce = useReducedMotion() ?? false;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[linear-gradient(135deg,#f7faff,#d6e3ff_55%,#bcd0ff)]"
    >
      <MeshGradient
        className="absolute inset-0"
        style={{ width: "100%", height: "100%" }}
        colors={COLORS}
        distortion={0.85}
        swirl={0.55}
        speed={reduce ? 0 : 0.35}
        // Рендерим в пониженном разрешении: градиент мягкий, разницы не видно, а видеокарте легче.
        minPixelRatio={1}
        maxPixelCount={1280 * 800}
      />
      {/* Лёгкая белая вуаль: текст поверх фона остаётся читаемым */}
      <div className="absolute inset-0 bg-white/20" />
    </div>
  );
}
