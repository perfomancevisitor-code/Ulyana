import Link from "next/link";
import { brand } from "@/lib/content";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label={`${brand.name}, на главную`}>
      <span className="grid size-[34px] place-items-center rounded-[9px] bg-cobalt text-[18px] font-bold leading-none text-white">
        У
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[18px] font-semibold tracking-[-0.02em] text-ink">{brand.name}</span>
        <span className="mt-1 text-[11px] text-muted-foreground">{brand.descriptor}</span>
      </span>
    </Link>
  );
}
