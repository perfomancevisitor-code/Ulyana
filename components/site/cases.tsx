import { cases } from "@/lib/content";
import { Reveal } from "./reveal";

export function Cases() {
  return (
    <section id="cases" className="scroll-mt-20 bg-white/70 py-20 backdrop-blur-md md:py-28">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <Reveal>
          <h2 className="max-w-[18ch] text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
            Результаты, которые можно проверить
          </h2>
        </Reveal>

        <div className="mt-10 md:mt-14">
          {cases.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.05}>
              <article className="group grid gap-4 border-t border-line py-8 transition-colors duration-500 md:grid-cols-[220px_1fr_200px] md:items-center md:gap-10 md:py-9 lg:grid-cols-[260px_1fr_240px]">
                <div>
                  <span className="inline-flex rounded-full bg-cobalt-soft px-3 py-1.5 text-[13px] font-medium text-cobalt-deep">
                    {c.tag}
                  </span>
                </div>
                <div className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:group-hover:translate-x-1.5">
                  <h3 className="text-[21px] font-semibold leading-snug tracking-[-0.02em] text-ink md:text-[24px]">
                    {c.title}
                  </h3>
                  <p className="mt-2 max-w-[60ch] text-[16px] leading-relaxed text-muted-foreground">{c.body}</p>
                </div>
                <div className="md:text-right">
                  <p className="text-[30px] font-semibold leading-none tracking-[-0.03em] text-cobalt md:text-[34px]">
                    {c.value}
                  </p>
                  <p className="mt-2 text-[14px] text-muted-foreground">{c.caption}</p>
                </div>
              </article>
            </Reveal>
          ))}
          <p className="border-t border-line pt-6 text-[13px] text-muted-foreground">
            Кейсы приведены с согласия клиентов, данные обезличены.
          </p>
        </div>
      </div>
    </section>
  );
}
