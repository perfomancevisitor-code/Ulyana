import Image from "next/image";
import {
  Bank,
  Buildings,
  FileText,
  Gavel,
  Scales,
} from "@phosphor-icons/react/dist/ssr";
import { images, services, specializations } from "@/lib/content";
import { cn } from "@/lib/utils";
import { TextMorphing } from "@/components/ui/text-morphing";
import { Reveal } from "./reveal";

const icons = {
  personal: Scales,
  company: Buildings,
  arbitration: Gavel,
  claims: FileText,
  motions: Bank,
} as const;

// Бенто: 5 услуг = 5 ячеек. Ряд 1: 4 + 2 колонки, ряд 2: 2 + 2 + 2.
const layout: Record<string, string> = {
  personal: "lg:col-span-4 min-h-[360px] text-white",
  company: "lg:col-span-2 min-h-[360px] bg-cobalt text-white",
  arbitration: "lg:col-span-2 min-h-[280px] bg-white border border-line text-ink",
  claims: "lg:col-span-2 min-h-[280px] bg-white border border-line text-ink",
  motions: "lg:col-span-2 min-h-[280px] bg-ink text-white",
};

const bodyTone: Record<string, string> = {
  personal: "text-white/80",
  company: "text-cobalt-soft",
  arbitration: "text-muted-foreground",
  claims: "text-muted-foreground",
  motions: "text-white/70",
};

export function Services() {
  return (
    <section id="services" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <Reveal>
          <h2 className="text-[clamp(2rem,4.2vw,3.25rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-ink">
            <span className="sr-only">Наша специализация: {specializations.join(", ")}</span>
            <span aria-hidden className="block">
              <span className="block">Наша специализация</span>
              <TextMorphing texts={specializations} textClassName="text-cobalt" />
            </span>
          </h2>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-4 md:mt-12 md:grid-cols-2 lg:grid-cols-6">
          {services.map((s, i) => {
            const Icon = icons[s.key];
            const isImage = s.key === "personal";
            return (
              <Reveal
                key={s.key}
                delay={i * 0.06}
                className={cn(
                  "group relative flex flex-col justify-end overflow-hidden rounded-2xl p-7 md:p-8",
                  isImage && "md:col-span-2",
                  layout[s.key]
                )}
              >
                {isImage && (
                  <>
                    <Image
                      src={images.signing}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 60vw, 100vw"
                      className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/45 to-ink/5" />
                  </>
                )}
                <div className="relative">
                  <span
                    className={cn(
                      "mb-auto grid size-11 place-items-center rounded-xl",
                      s.key === "arbitration" || s.key === "claims"
                        ? "bg-cobalt-soft text-cobalt"
                        : "bg-white/12 text-white backdrop-blur"
                    )}
                  >
                    <Icon size={22} weight="regular" />
                  </span>
                  <h3 className="mt-6 text-[24px] font-semibold leading-tight tracking-[-0.02em] md:text-[26px]">
                    {s.title}
                  </h3>
                  <p className={cn("mt-3 max-w-[42ch] text-[16px] leading-relaxed", bodyTone[s.key])}>
                    {s.body}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
