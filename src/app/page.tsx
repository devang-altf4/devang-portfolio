import { caseStudies, frontendWork, readora } from "@/content/site";
import ChromeStage3D from "@/components/ChromeStage3D";
import Hero from "@/components/Hero";
import Capabilities from "@/components/Capabilities";
import ProjectDeck from "@/components/ProjectDeck";
import Contact from "@/components/Contact";

/**
 * Minimalist Scrollytelling Architectural Portfolio (EDL-inspired).
 *
 * A single uninterrupted scroll-scrubbed 3D architectural flythrough canvas
 * (`ChromeStage3D`) paired with radical typographic restraint:
 *  - Hero: Pure centered wordmark + quiet scroll cue over the twilight pavilion.
 *  - Approach (`Capabilities`): Frameless 2-column floating statement over the atrium.
 *  - Selected Work (`ProjectDeck`): Spacious floating smoked-glass title slabs that
 *    expand cleanly on click/tap without cluttering the background journey.
 *  - Contact: Quiet `SAY HELLO` floating finale over the infinity pool terrace.
 */
export default function Page() {
  return (
    <main className="relative">
      <ChromeStage3D />
      <Hero />
      <Capabilities />
      <ProjectDeck cases={caseStudies} works={frontendWork} readora={readora} />
      <Contact />
    </main>
  );
}
