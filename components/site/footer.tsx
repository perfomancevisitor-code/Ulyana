import { brand } from "@/lib/content";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="border-t border-line bg-white/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <Logo />
        <div className="flex flex-col gap-2 text-[15px] text-ink-2 md:flex-row md:gap-8">
          <a href={brand.phoneHref} className="hover:text-cobalt">{brand.phone}</a>
          <a href={`mailto:${brand.email}`} className="hover:text-cobalt">{brand.email}</a>
          <span>{brand.city}</span>
        </div>
        <p className="text-[13px] text-muted-foreground">© 2026 {brand.name}, {brand.descriptor}</p>
      </div>
    </footer>
  );
}
