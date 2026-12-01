import { copy, timeline } from "@/content/site";
import CareerGraph from "./CareerGraph";

function shortHash(text: string) {
  let hash = 2166136261;
  for (const character of text) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

export default function Career() {
  return (
    <section id="log" className="career shell" aria-labelledby="log-title" data-turn>
      <h2 className="display section-title" id="log-title">{copy.career.heading}</h2>
      <CareerGraph>
        <ol className="commit-list">
          {timeline.map((commit, index) => {
            const marker = "marker" in commit ? commit.marker : null;
            const hash = shortHash(`${commit.when}/${commit.title}/${commit.where}`);
            const tag = marker === "employee" ? copy.career.employeeTag : marker === "hackathon" ? copy.career.hackathonTag : null;
            const heading = (
              <div className="commit-heading">
                <div className="commit-meta">
                  <code>{hash}</code>
                  {index === 0 && <span className="commit-head">{copy.career.head}</span>}
                  {tag && <span className="commit-tag">{tag}</span>}
                </div>
                <div className="commit-message">
                  <h3>{commit.title}</h3>
                  <p>{commit.where}</p>
                </div>
                <span className="commit-date">{commit.when}</span>
                {commit.bullets.length > 0 && <span className="commit-chevron" aria-hidden="true" />}
              </div>
            );

            return (
              <li className="commit" key={hash} data-branch={marker === "branch" ? "true" : undefined} data-tag={tag ? "true" : undefined}>
                {commit.bullets.length ? (
                  <details>
                    <summary>{heading}</summary>
                    <ul className="commit-bullets">
                      {commit.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  </details>
                ) : heading}
              </li>
            );
          })}
        </ol>
      </CareerGraph>
    </section>
  );
}
