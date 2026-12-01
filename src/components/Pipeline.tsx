import Image from "next/image";
import type { CSSProperties } from "react";
import { copy, modules, routes } from "@/content/site";
import Accent from "./Accent";
import PipelineExperience from "./PipelineExperience";
import { previews } from "./pipelinePreviews";

export default function Pipeline() {
  return (
    <section id="pipeline" className="pipeline" aria-labelledby="pipeline-title">
      <PipelineExperience
        heading={
          <header className="pipeline-heading">
            <h2 id="pipeline-title" className="display section-title"><Accent text={copy.pipeline.heading} /></h2>
            <p>{copy.pipeline.subheading}</p>
          </header>
        }
      >
        <div className="module-grid" aria-label={copy.pipeline.modulesLabel}>
          {modules.map((module) => (
            <article id={`module-${module.slug}`} className="module-card" key={module.slug} style={{ "--module": module.color } as CSSProperties}>
              <div className="module-poster">
                <Image src={previews[module.slug].poster} alt={previews[module.slug].alt} fill sizes="(max-width: 680px) 92vw, 42vw" />
              </div>
              <div className="module-card-body">
                <h3 className="display">{module.label}</h3>
                <p>{module.tagline}</p>
                <ul className="module-bullets">{module.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
                <p className="module-projects"><span>{copy.pipeline.projects}</span> {module.projects.map(({ data }) => data.name).join(" · ")}</p>
                <a className="button button-module" href={routes.work(module.slug)}>{copy.pipeline.open}</a>
              </div>
            </article>
          ))}
        </div>
      </PipelineExperience>
    </section>
  );
}
