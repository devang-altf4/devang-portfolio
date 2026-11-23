import { marquee } from "@/content/site";
import Marquee from "./Marquee";

/**
 * 3D Perspective Kinetic Typography Ribbon suspended over the WebGL stage.
 */
export default function KineticBand() {
  return (
    <section
      className="relative z-10 overflow-hidden bg-transparent py-[8svh]"
      aria-label="Cinematic frontends, voice AI, multi-agent systems, mobile apps"
    >
      <div className="[transform:perspective(1200px)_rotateX(8deg)_rotateZ(-1.5deg)]">
        <Marquee
          items={marquee.craft}
          className="chrome-text text-[calc(15vw*var(--ds))] leading-[1.05] lg:text-[calc(9.5vw*var(--ds))]"
        />
        <Marquee
          items={marquee.self}
          reverse
          outline
          speed={55}
          className="mt-2 text-[calc(15vw*var(--ds))] leading-[1.05] text-paper/80 lg:text-[calc(9.5vw*var(--ds))]"
        />
      </div>
    </section>
  );
}
