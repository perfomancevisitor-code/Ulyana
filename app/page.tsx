import { Nav } from "@/components/site/nav";
import { Site3D } from "@/components/site/site-3d";
import { Hero } from "@/components/site/hero";
import { Stats } from "@/components/site/stats";
import { Services } from "@/components/site/services";
import { Cases } from "@/components/site/cases";
import { Process } from "@/components/site/process";
import { About } from "@/components/site/about";
import { Faq } from "@/components/site/faq";
import { FinalCta } from "@/components/site/final-cta";
import { Footer } from "@/components/site/footer";

export default function Home() {
  return (
    <>
      <Site3D />
      <Nav />
      <main className="flex-1">
        <Hero />
        <Stats />
        <Services />
        <Cases />
        <Process />
        <About />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
