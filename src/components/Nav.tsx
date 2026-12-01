import Link from "next/link";
import { copy, profile, routes } from "@/content/site";
import MumbaiClock from "./MumbaiClock";

export default function Nav() {
  return (
    <header className="site-header">
      <nav className="site-nav shell" aria-label={copy.nav.label}>
        <Link className="brand" href={routes.top}><span className="brand-mark" aria-hidden="true" />{profile.name}</Link>
        <div className="nav-links">
          <Link href={routes.pipeline}>{copy.nav.pipeline}</Link>
          <Link href={routes.log}>{copy.nav.log}</Link>
          <Link href={routes.contact}>{copy.nav.contact}</Link>
          <a href={profile.resume} target="_blank" rel="noreferrer">{copy.nav.resume}</a>
        </div>
        <div className="nav-tools">
          <span className="nav-clock"><i className="status-dot" aria-hidden="true" /><span className="sr-only">{profile.availability}</span><MumbaiClock /></span>
          <a className="button nav-contact" href={profile.whatsapp} target="_blank" rel="noreferrer">{copy.nav.contact}<span aria-hidden="true">↗</span></a>
        </div>
      </nav>
    </header>
  );
}
