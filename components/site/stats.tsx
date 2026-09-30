import { stats } from "@/lib/content";
import { Reveal } from "./reveal";

export function Stats() {
  return (
    <section className="border-y border-line bg-white/60 backdrop-blur-md">
      <div className="mx-auto grid max-w-7xl grid-cols-2 px-4 md:px-8 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal
            key={s.label}
            delay={i * 0.07}
            className={[
              "py-8 md:py-12",
              i % 2 === 1 ? "border-l border-line pl-5 md:pl-8" : "",
              i === 2 ? "border-t border-line lg:border-l lg:border-t-0 lg:pl-8" : "",
              i === 3 ? "border-t border-line lg:border-t-0" : "",
            ].join(" ")}
          >
            <p className="text-[clamp(1.9rem,3.4vw,2.75rem)] font-semibold leading-none tracking-[-0.035em] text-ink">
              {s.value}
            </p>
            <p className="mt-3 text-[15px] leading-snug text-muted-foreground">{s.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
