import Career from "@/components/Career";
import Contact from "@/components/Contact";
import CurrentCursor from "@/components/CurrentCursor";
import Hero from "@/components/Hero";
import Loader from "@/components/Loader";
import Pipeline from "@/components/Pipeline";
import Reel from "@/components/Reel";
import Turns from "@/components/Turns";

export default function Page() {
  return (
    <main>
      <Loader />
      <Hero />
      <Reel />
      <Pipeline />
      <Career />
      <Contact />
      <CurrentCursor />
      <Turns />
    </main>
  );
}
