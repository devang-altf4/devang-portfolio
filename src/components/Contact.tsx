import { copy, profile } from "@/content/site";
import DeployButton from "./DeployButton";
import MumbaiClock from "./MumbaiClock";
import Accent from "./Accent";

const channels = [
  { label: copy.contact.whatsapp, href: profile.whatsapp },
  { label: copy.contact.email, href: profile.emailHref },
  { label: copy.contact.resume, href: profile.resume },
  { label: copy.contact.linkedin, href: profile.linkedin },
  { label: copy.contact.github, href: profile.github },
];

export default function Contact() {
  return (
    <section id="contact" className="contact" aria-labelledby="contact-heading" data-turn>
      <div className="shell contact-body">
        <h2 className="display section-title" id="contact-heading"><Accent text={copy.contact.heading} /></h2>
        <DeployButton />
        <div className="contact-channels">
          {channels.map(({ label, href }, index) => (
            <a
              className={`button${index === 0 ? " button-volt" : ""}`}
              href={href} key={href} target={index === 1 ? undefined : "_blank"} rel={index === 1 ? undefined : "noreferrer"}
            >
              {label}<span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
      <footer className="contact-footer">
        <div className="shell eyebrow">
          <span><i className="status-dot" aria-hidden="true" />{copy.contact.status}</span>
          <span aria-hidden="true">·</span><MumbaiClock /><span aria-hidden="true">·</span>
          <span>{copy.contact.workMode}</span>
        </div>
      </footer>
    </section>
  );
}
