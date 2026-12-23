import { hero, REST } from "@/content/walk";
import { profile } from "@/content/site";
import { Hanko } from "./paper";

/** The seal, and a strip of paper that unfolds into the menu. */
export default function Nav() {
  return (
    <header className="nav">
      <a className="nav-seal" href="#top" data-go={REST.top} aria-label="Devang Gupta, back to the start"><Hanko /></a>
      <nav aria-label="Main">
        <ul className="strip">
          <li><a href="#starz" data-go={REST.starz} data-part="2 7">Work</a></li>
          <li><a href="#career" data-go={REST.career} data-part="7 8">Career</a></li>
          <li><a href={profile.resume} target="_blank" rel="noopener noreferrer">{hero.resume}</a></li>
          <li><a href={profile.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Contact Devang on WhatsApp">Contact</a></li>
        </ul>
      </nav>
    </header>
  );
}
