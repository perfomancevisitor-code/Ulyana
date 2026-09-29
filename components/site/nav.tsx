"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { List, X } from "@phosphor-icons/react";
import { useState } from "react";
import { nav } from "@/lib/content";
import { Logo } from "./logo";

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 md:px-8">
        <Logo />

        <nav className="hidden items-center gap-9 md:flex" aria-label="Разделы">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[15px] font-medium text-ink-2 transition-colors hover:text-cobalt"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/anketa"
            className="hidden h-11 items-center rounded-xl bg-ink px-5 text-[15px] font-medium tracking-[-0.01em] text-white transition-[background-color,transform] duration-300 hover:bg-cobalt active:scale-[0.98] sm:inline-flex"
          >
            Заполнить анкету
          </Link>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-xl border border-line bg-white text-ink md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
          >
            {open ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-line bg-paper md:hidden"
            aria-label="Разделы"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 text-[17px] font-medium text-ink hover:bg-surface"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/anketa"
                className="mt-2 inline-flex h-12 items-center justify-center rounded-xl bg-cobalt text-[15px] font-medium text-white"
              >
                Заполнить анкету
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
