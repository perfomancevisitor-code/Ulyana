import Image from "next/image";
import { images, testimonial } from "@/lib/content";
import { Reveal } from "./reveal";

export function About() {
  return (
    <section className="bg-white/45 py-20 backdrop-blur-sm md:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 md:px-8 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative aspect-square overflow-hidden rounded-[20px] bg-line">
          <Image
            src={images.columns}
            alt="Колоннада здания суда"
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover grayscale"
          />
        </Reveal>

        <div>
          <Reveal>
            <h2 className="text-[clamp(2rem,3.8vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
              Каждое дело веду лично
            </h2>
            <p className="mt-6 max-w-[56ch] text-[18px] leading-relaxed text-ink-2">
              Работаю в арбитражных судах и судах общей юрисдикции с 2018 года. Специализируюсь на банкротстве и
              корпоративных спорах. Не передаю дела помощникам и всегда на связи.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <figure className="mt-10 rounded-2xl bg-white p-7 shadow-[0_24px_48px_-32px_rgba(22,58,158,0.35)]">
              <blockquote className="text-[18px] font-medium leading-relaxed text-ink">
                «{testimonial.quote}»
              </blockquote>
              <figcaption className="mt-4 text-[14px] text-muted-foreground">
                {testimonial.author}, {testimonial.role}
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
