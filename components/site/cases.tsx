import { StaggerTestimonials } from "@/components/ui/stagger-testimonials";
import { WordPullUp } from "@/components/ui/word-pull-up";
import { reviews } from "@/lib/content";
import { Reveal } from "./reveal";

export function Cases() {
  return (
    <section id="cases" className="scroll-mt-20 bg-white/70 py-20 backdrop-blur-md md:py-28">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <WordPullUp
          words="Результаты, которые можно проверить"
          className="max-w-[18ch] text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink"
        />
      </div>
      <Reveal className="mt-6 md:mt-10">
        <StaggerTestimonials items={reviews} />
      </Reveal>
    </section>
  );
}
