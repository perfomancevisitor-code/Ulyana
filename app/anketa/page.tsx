import type { Metadata } from "next";
import { AnketaFlow } from "@/components/anketa/anketa-flow";

export const metadata: Metadata = {
  title: "Анкета. Ульяна, юрист по банкротству и арбитражу",
  description: "Ответьте на несколько вопросов, и Ульяна свяжется с вами в течение рабочего дня.",
};

export default function AnketaPage() {
  return <AnketaFlow />;
}
