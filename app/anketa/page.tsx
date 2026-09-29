import type { Metadata } from "next";
import { AnketaChat } from "@/components/anketa/anketa-chat";

export const metadata: Metadata = {
  title: "Анкета. Ульяна, юрист по банкротству и арбитражу",
  description: "Ответьте на несколько вопросов, и Ульяна свяжется с вами в течение рабочего дня.",
};

export default async function AnketaPage(props: PageProps<"/anketa">) {
  const { goal } = await props.searchParams;
  return <AnketaChat goal={goal === "consult" ? "consult" : "form"} />;
}
