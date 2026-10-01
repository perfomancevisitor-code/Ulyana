import type { CSSProperties, ReactNode } from "react";

/*
  Юридические 3D-объекты из CSS (без WebGL) в стилистике «синее стекло».
  Каждый объект живёт в своём маленьком 3D-контексте (perspective), поэтому
  его грани собираются в объём независимо от основной сцены.
*/

// ---------------------------------------------------------------------------
// Материалы

const rim = "1px solid rgba(255,255,255,.65)";

const tone = {
  cobalt: { background: "linear-gradient(150deg, rgba(150,185,255,.85), rgba(31,79,216,.82))", border: rim },
  deep: { background: "linear-gradient(150deg, rgba(60,105,230,.85), rgba(15,40,125,.92))", border: rim },
  ink: { background: "linear-gradient(150deg, rgba(96,108,140,.9), rgba(14,17,22,.95))", border: "1px solid rgba(255,255,255,.35)" },
  sky: { background: "linear-gradient(150deg, rgba(235,243,255,.92), rgba(120,165,250,.7))", border: rim },
  glass: {
    background: "linear-gradient(140deg, rgba(255,255,255,.85), rgba(255,255,255,.2) 58%, rgba(150,185,255,.42))",
    border: "1px solid rgba(255,255,255,.9)",
  },
} satisfies Record<string, CSSProperties>;

const pages: CSSProperties = {
  background:
    "repeating-linear-gradient(0deg, rgba(255,255,255,.98) 0 2px, rgba(196,213,248,.95) 2px 3px)",
  border: "1px solid rgba(255,255,255,.8)",
};
const pagesV: CSSProperties = {
  background:
    "repeating-linear-gradient(90deg, rgba(255,255,255,.98) 0 2px, rgba(196,213,248,.95) 2px 3px)",
  border: "1px solid rgba(255,255,255,.8)",
};

// ---------------------------------------------------------------------------
// Параллелепипед из шести граней

type FaceName = "front" | "back" | "left" | "right" | "top" | "bottom";
type Face = { style?: CSSProperties; children?: ReactNode };

function Box({
  w,
  h,
  d,
  faces,
  style,
}: {
  w: number;
  h: number;
  d: number;
  faces: Partial<Record<FaceName, Face>>;
  style?: CSSProperties;
}) {
  const base: CSSProperties = { position: "absolute", borderRadius: 4, boxSizing: "border-box" };
  const layout: Record<FaceName, CSSProperties> = {
    front: { width: w, height: h, left: 0, top: 0, transform: `translateZ(${d / 2}px)` },
    back: { width: w, height: h, left: 0, top: 0, transform: `rotateY(180deg) translateZ(${d / 2}px)` },
    right: { width: d, height: h, left: (w - d) / 2, top: 0, transform: `rotateY(90deg) translateZ(${w / 2}px)` },
    left: { width: d, height: h, left: (w - d) / 2, top: 0, transform: `rotateY(-90deg) translateZ(${w / 2}px)` },
    top: { width: w, height: d, left: 0, top: (h - d) / 2, transform: `rotateX(90deg) translateZ(${h / 2}px)` },
    bottom: { width: w, height: d, left: 0, top: (h - d) / 2, transform: `rotateX(-90deg) translateZ(${h / 2}px)` },
  };
  return (
    <div style={{ position: "relative", width: w, height: h, transformStyle: "preserve-3d", ...style }}>
      {(Object.keys(layout) as FaceName[]).map((name) => {
        const f = faces[name];
        return (
          <div key={name} style={{ ...base, ...layout[name], ...f?.style }}>
            {f?.children}
          </div>
        );
      })}
    </div>
  );
}

/** Маленькая 3D-сцена: своя перспектива и поворот группы. */
function Scene({ w, h, rotate, children }: { w: number; h: number; rotate: string; children: ReactNode }) {
  return (
    <div style={{ width: w, height: h, perspective: 1000 }}>
      <div style={{ position: "relative", width: w, height: h, transformStyle: "preserve-3d", transform: rotate }}>
        {children}
      </div>
    </div>
  );
}

const place = (x: number, y: number, extra = ""): CSSProperties => ({
  position: "absolute",
  left: 0,
  top: 0,
  transformStyle: "preserve-3d",
  transform: `translate3d(${x}px, ${y}px, 0) ${extra}`,
});

// ---------------------------------------------------------------------------
// Колонна

export function Column({ w, h }: { w: number; h: number }) {
  const slab = { ...tone.glass } satisfies CSSProperties;
  return (
    <div style={{ width: w, height: h }} className="flex flex-col items-center">
      <div className="h-[10px] rounded-md" style={{ width: w + 24, ...slab }} />
      <div className="mt-[3px] h-[6px] rounded-sm" style={{ width: w + 8, ...slab }} />
      <div
        className="mt-[3px] flex-1 rounded-[6px]"
        style={{
          width: w,
          background:
            "repeating-linear-gradient(90deg, rgba(255,255,255,.8) 0 5px, rgba(180,205,255,.38) 5px 9px, rgba(60,105,230,.34) 9px 12px), linear-gradient(180deg, rgba(255,255,255,.45), rgba(150,185,255,.28))",
          border: "1px solid rgba(255,255,255,.85)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,.9), 0 40px 60px -30px rgba(22,58,158,.45)",
        }}
      />
      <div className="mt-[3px] h-[8px] rounded-sm" style={{ width: w + 10, ...slab }} />
      <div className="mt-[3px] h-[14px] rounded-md" style={{ width: w + 30, ...slab }} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Здание суда: фронтон, колонны, ступени

export function Temple({ w = 380 }: { w?: number }) {
  const cols = 5;
  const colW = Math.round(w / 11);
  return (
    <Scene w={w + 60} h={330} rotate="rotateY(-16deg) rotateX(3deg)">
      <div style={{ position: "absolute", left: 30, top: 0, width: w }}>
        <div
          style={{
            width: w,
            height: 84,
            clipPath: "polygon(50% 0, 100% 100%, 0 100%)",
            background: "linear-gradient(160deg, rgba(255,255,255,.9), rgba(150,185,255,.45))",
          }}
        />
        <div style={{ width: w, height: 22, marginTop: 4, borderRadius: 6, ...tone.glass }} />
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 12px", marginTop: 6 }}>
          {Array.from({ length: cols }).map((_, i) => (
            <div
              key={i}
              style={{
                width: colW,
                height: 170,
                borderRadius: 5,
                background:
                  "repeating-linear-gradient(90deg, rgba(255,255,255,.85) 0 4px, rgba(180,205,255,.4) 4px 7px, rgba(60,105,230,.34) 7px 9px), linear-gradient(180deg, rgba(255,255,255,.45), rgba(150,185,255,.3))",
                border: "1px solid rgba(255,255,255,.85)",
              }}
            />
          ))}
        </div>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: w + 20 + i * 26,
              height: 12,
              marginTop: 4,
              marginLeft: -(10 + i * 13),
              borderRadius: 5,
              ...tone.glass,
              boxShadow: "0 18px 26px -18px rgba(22,58,158,.5)",
            }}
          />
        ))}
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Книги

function spineText(text: string, vertical: boolean, size: number): ReactNode {
  return (
    <span
      style={{
        color: "rgba(255,255,255,.95)",
        fontWeight: 600,
        fontSize: size,
        letterSpacing: ".1em",
        textShadow: "0 1px 2px rgba(10,25,90,.5)",
        ...(vertical ? { writingMode: "vertical-rl", transform: "rotate(180deg)" } : {}),
      }}
    >
      {text}
    </span>
  );
}

const centered: CSSProperties = { display: "grid", placeItems: "center" };

function StandingBook({
  t,
  H,
  D,
  skin,
  title,
}: {
  t: number;
  H: number;
  D: number;
  skin: CSSProperties;
  title: string;
}) {
  const band: CSSProperties = {
    backgroundImage:
      "linear-gradient(rgba(255,255,255,.55), rgba(255,255,255,.55)), linear-gradient(rgba(255,255,255,.55), rgba(255,255,255,.55))",
    backgroundSize: "100% 2px, 100% 2px",
    backgroundPosition: "0 12px, 0 calc(100% - 12px)",
    backgroundRepeat: "no-repeat",
  };
  return (
    <Box
      w={t}
      h={H}
      d={D}
      faces={{
        front: { style: { ...skin, ...band, ...centered }, children: spineText(title, true, 11) },
        back: { style: pagesV },
        left: { style: skin },
        right: { style: skin },
        top: { style: pages },
        bottom: { style: pages },
      }}
    />
  );
}

/** Ряд кодексов на полке. */
export function BookRow() {
  const books: { t: number; H: number; skin: CSSProperties; title: string }[] = [
    { t: 34, H: 190, skin: tone.deep, title: "ГК РФ" },
    { t: 40, H: 172, skin: tone.cobalt, title: "АПК РФ" },
    { t: 30, H: 200, skin: tone.ink, title: "ЗАКОН" },
    { t: 38, H: 180, skin: tone.sky, title: "ГПК РФ" },
    { t: 34, H: 165, skin: tone.deep, title: "УК РФ" },
  ];
  let x = 0;
  const D = 120;
  const total = books.reduce((s, b) => s + b.t + 3, 0);
  return (
    <Scene w={total + 20} h={236} rotate="rotateX(-10deg) rotateY(-32deg)">
      {books.map((b) => {
        const left = x;
        x += b.t + 3;
        return (
          <div key={b.title} style={place(left, 210 - b.H)}>
            <StandingBook t={b.t} H={b.H} D={D} skin={b.skin} title={b.title} />
          </div>
        );
      })}
      <div style={{ ...place(-10, 214), width: total + 20, height: 12, borderRadius: 6, ...tone.glass }} />
    </Scene>
  );
}

function LyingBook({ w, d, skin, title }: { w: number; d: number; skin: CSSProperties; title: string }) {
  const h = 30;
  return (
    <Box
      w={w}
      h={h}
      d={d}
      faces={{
        front: {
          style: { ...skin, ...centered },
          children: spineText(title, false, 11),
        },
        right: { style: pagesV },
        back: { style: pages },
        left: { style: skin },
        top: {
          style: {
            ...skin,
            backgroundImage: "linear-gradient(rgba(255,255,255,.0), rgba(255,255,255,.0))",
            boxShadow: "inset 0 0 0 5px rgba(255,255,255,.18), inset 0 0 0 6px rgba(255,255,255,.55)",
          },
        },
        bottom: { style: skin },
      }}
    />
  );
}

/** Стопка из трёх томов. */
export function BookStack() {
  return (
    <Scene w={230} h={190} rotate="rotateX(-24deg) rotateY(-30deg)">
      <div style={place(10, 128, "rotateY(2deg)")}>
        <LyingBook w={200} d={140} skin={tone.deep} title="ГРАЖДАНСКИЙ КОДЕКС" />
      </div>
      <div style={place(24, 94, "rotateY(-9deg)")}>
        <LyingBook w={178} d={128} skin={tone.cobalt} title="АРБИТРАЖНЫЙ ПРОЦЕСС" />
      </div>
      <div style={place(16, 60, "rotateY(7deg)")}>
        <LyingBook w={160} d={116} skin={tone.ink} title="ЗАКОН" />
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Судейский молоток с подставкой

export function Gavel() {
  return (
    <Scene w={250} h={250} rotate="rotateX(-20deg) rotateY(-24deg)">
      {/* подставка */}
      <div style={place(40, 196)}>
        <Box
          w={170}
          h={22}
          d={110}
          faces={{
            front: { style: tone.cobalt },
            back: { style: tone.cobalt },
            left: { style: tone.deep },
            right: { style: tone.deep },
            top: { style: { ...tone.sky } },
            bottom: { style: tone.deep },
          }}
        />
      </div>
      {/* молоток: голова + рукоять, наклон */}
      <div style={{ ...place(0, 0), transform: "translate3d(60px, 10px, 0) rotateZ(-34deg)", transformOrigin: "50% 100%" }}>
        <div style={place(0, 0)}>
          <Box
            w={130}
            h={58}
            d={58}
            faces={{
              front: { style: { ...tone.ink, borderRadius: 12 } },
              back: { style: { ...tone.ink, borderRadius: 12 } },
              left: { style: { ...tone.deep, borderRadius: 12 } },
              right: { style: { ...tone.deep, borderRadius: 12 } },
              top: { style: { ...tone.ink, borderRadius: 12 } },
              bottom: { style: { ...tone.ink, borderRadius: 12 } },
            }}
          />
        </div>
        {/* бандажи на голове */}
        {[16, 104].map((x) => (
          <div key={x} style={place(x, -2)}>
            <Box
              w={10}
              h={62}
              d={62}
              faces={{
                front: { style: tone.sky },
                back: { style: tone.sky },
                left: { style: tone.sky },
                right: { style: tone.sky },
                top: { style: tone.sky },
                bottom: { style: tone.sky },
              }}
            />
          </div>
        ))}
        <div style={place(58, 58)}>
          <Box
            w={16}
            h={150}
            d={16}
            faces={{
              front: { style: { ...tone.cobalt, borderRadius: 8 } },
              back: { style: { ...tone.cobalt, borderRadius: 8 } },
              left: { style: { ...tone.deep, borderRadius: 8 } },
              right: { style: { ...tone.deep, borderRadius: 8 } },
              top: { style: tone.sky },
              bottom: { style: tone.sky },
            }}
          />
        </div>
      </div>
    </Scene>
  );
}

// ---------------------------------------------------------------------------
// Весы Фемиды

export function Scales() {
  const chain: CSSProperties = {
    position: "absolute",
    top: 0,
    width: 70,
    height: 92,
    clipPath: "polygon(50% 0, 100% 100%, 0 100%, 50% 8%)",
    background: "linear-gradient(180deg, rgba(60,105,230,.8), rgba(150,185,255,.4))",
  };
  const pan = (left: number, top: number): CSSProperties => ({
    position: "absolute",
    left,
    top,
    width: 94,
    height: 40,
    borderRadius: "0 0 94px 94px / 0 0 40px 40px",
    ...tone.glass,
    boxShadow: "inset 0 -8px 14px rgba(31,79,216,.25), 0 24px 30px -20px rgba(22,58,158,.5)",
  });
  return (
    <Scene w={290} h={290} rotate="rotateY(-22deg) rotateX(4deg)">
      {/* основание и стойка */}
      <div style={{ position: "absolute", left: 70, bottom: 0, width: 150, height: 16, borderRadius: 8, ...tone.deep }} />
      <div style={{ position: "absolute", left: 82, bottom: 14, width: 126, height: 12, borderRadius: 6, ...tone.cobalt }} />
      <div
        style={{
          position: "absolute",
          left: 139,
          top: 22,
          width: 12,
          height: 248,
          borderRadius: 6,
          background: "linear-gradient(90deg, rgba(150,185,255,.9), rgba(31,79,216,.85), rgba(15,40,125,.9))",
          border: rim,
        }}
      />
      {/* коромысло, чуть наклонённое */}
      <div style={{ position: "absolute", left: 0, top: 18, width: 290, height: 120, transform: "rotateZ(-5deg)" }}>
        <div style={{ position: "absolute", left: 10, top: 0, width: 270, height: 10, borderRadius: 5, ...tone.deep }} />
        <div style={{ position: "absolute", left: 128, top: -8, width: 34, height: 26, borderRadius: 13, ...tone.sky }} />
        <div style={{ ...chain, left: 22, top: 10 }} />
        <div style={{ ...chain, left: 198, top: 10 }} />
        <div style={pan(10, 100)} />
        <div style={pan(186, 100)} />
      </div>
    </Scene>
  );
}
