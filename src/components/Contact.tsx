import { profile } from "@/content/site";

/**
 * Quiet Floating Contact Finale (EDL `SAY HELLO` aesthetic).
 *
 * Sits cleanly in the lower third over the unobstructed twilight infinity
 * reflection pool horizon — zero card walls, zero cluttered footer bars.
 */
export default function Contact() {
  return (
    <section
      id="contact"
      aria-label="Contact"
      className="relative z-10 flex h-[100svh] w-full flex-col items-center justify-end px-6 pb-[13svh] text-center"
    >
      <div className="flex flex-col items-center">
        <h2 className="display chrome-text text-[clamp(1.65rem,4.2vw,2.6rem)] tracking-[0.32em]">
          Say Hello
        </h2>

        <a
          href={profile.emailHref}
          className="mt-4 text-xs tracking-[0.2em] text-paper/90 uppercase transition-colors hover:text-amber sm:text-[13px]"
        >
          {profile.email}
        </a>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] tracking-[0.22em] text-muted uppercase">
          <a
            href={profile.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-amber"
          >
            Résumé
          </a>
          <span aria-hidden className="text-purple/60">·</span>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-amber"
          >
            LinkedIn
          </a>
          <span aria-hidden className="text-purple/60">·</span>
          <a
            href={profile.github}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-amber"
          >
            GitHub
          </a>
        </div>

        <a
          href={profile.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="pill-cta mt-7"
        >
          Start a conversation
        </a>
      </div>
    </section>
  );
}
