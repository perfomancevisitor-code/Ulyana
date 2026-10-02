import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { LiquidGlassCursor } from "@/components/ui/liquid-glass-cursor";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Ульяна. Юрист по банкротству и арбитражу",
  description:
    "Банкротство граждан и компаний, арбитражные споры, исковые заявления и ходатайства. Первичный разбор ситуации бесплатно.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" data-scroll-behavior="smooth" className={`${onest.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <LiquidGlassCursor />
      </body>
    </html>
  );
}
