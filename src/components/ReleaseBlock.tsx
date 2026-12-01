import Image from "next/image";
import type { ReactNode } from "react";
import { copy, frontendDetails, media, type CaseStep, type FrontendWork, type ModuleProject } from "@/content/site";
import LazyVideo from "./LazyVideo";

/** `priority`: the first release on a page is its largest paint, so load it eagerly. */
function Screenshot({ step, priority = false }: { step: CaseStep; priority?: boolean }) {
  const [width, height] = step.aspect.split("/").map(Number);
  const framedWidth = width / height < 0.75 ? 310 : undefined;
  return (
    <figure className="release-screenshot">
      <div className="release-capture" style={{ maxWidth: framedWidth }}>
        <Image src={step.image} alt={step.alt} width={width} height={height} sizes="(max-width: 760px) 90vw, 65vw" priority={priority} />
        {step.redactions?.map((rect, index) => <span className="case-redaction" style={rect} key={index} aria-hidden="true" />)}
      </div>
      <figcaption>{step.title}</figcaption>
    </figure>
  );
}

function BrowserPreview({ project }: { project: FrontendWork }) {
  return (
    <div className="browser-frame" aria-label={copy.work.browser}>
      <div className="browser-bar">
        <span aria-hidden="true"><i /><i /><i /></span>
        <span>{new URL(project.url).hostname}</span>
      </div>
      {project.preview ? (
        <LazyVideo src={project.preview} poster={project.poster} label={project.name} />
      ) : (
        <Image src={project.poster} alt={project.name} width={1280} height={800} />
      )}
    </div>
  );
}

type Release = {
  name: string;
  kicker?: string;
  status: string;
  summary?: string;
  extra?: string;
  preview: ReactNode;
  otherCaptures?: ReactNode;
  changes: readonly string[];
  stack: readonly string[];
  links: { href: string; label: string }[];
};

function getRelease(project: ModuleProject, first: boolean): Release {
  switch (project.kind) {
    case "case": {
      const { data } = project;
      const [lead, ...rest] = data.steps;
      const seen = new Set([lead.image]);
      const unique = rest.filter((step) => {
        if (seen.has(step.image)) return false;
        seen.add(step.image);
        return true;
      });
      return {
        name: data.name, kicker: data.kicker, status: copy.work.shipped, summary: data.summary, extra: data.extra,
        preview: <Screenshot step={lead} priority={first} />,
        otherCaptures: unique.length > 0 && (
          <div className="release-captures">{unique.map((step) => <Screenshot key={step.title} step={step} />)}</div>
        ),
        changes: [
          ...data.steps.map(({ body }) => body),
          ...(data.highlights?.map(({ label, detail }) => `${label} — ${detail}`) ?? []),
        ],
        stack: data.stack, links: data.links,
      };
    }
    case "frontend": {
      const { data } = project;
      const details = frontendDetails[data.id];
      return {
        name: data.name, kicker: data.kicker, status: copy.work.live,
        preview: <BrowserPreview project={data} />,
        summary: data.line, changes: details?.highlights ?? [data.line], stack: details?.stack ?? [],
        links: [{ href: data.url, label: copy.work.liveSite }],
      };
    }
    case "readora": {
      const { data } = project;
      return {
        name: data.name, kicker: copy.work.mobileKicker, status: copy.work.shipped, summary: data.summary,
        preview: (
          <div className="phone-frame">
            <span aria-hidden="true" />
            <LazyVideo src={data.video} poster={media.readoraPoster} label={copy.work.footage} />
          </div>
        ),
        changes: data.highlights,
        stack: data.stack, links: [{ href: data.repo, label: copy.work.source }],
      };
    }
    case "starz-mobile": {
      const { data } = project;
      const mobile = data.steps[1];
      return {
        name: data.name, kicker: copy.work.starzMobileKicker, status: copy.work.shipped,
        preview: <Screenshot step={mobile} priority={first} />,
        changes: copy.work.starzMobileHighlights, stack: data.stack, links: data.links.slice(0, 1),
      };
    }
  }
}

export default function ReleaseBlock({ project, first = false }: { project: ModuleProject; first?: boolean }) {
  const release = getRelease(project, first);
  return (
    <article className="release-block">
      <header className="release-title">
        <p className="eyebrow release-tag"><i className="status-dot" aria-hidden="true" />{release.status}</p>
        <h2 className="display">
          <span data-release-name>{release.name}</span>
          <span data-release-scramble aria-hidden="true" />
        </h2>
        {release.kicker && <p className="eyebrow release-kicker">{release.kicker}</p>}
      </header>
      <div className="release-media">{release.preview}</div>
      <div className="release-details">
        {(release.summary || release.extra) && (
          <div className="release-summary">{release.summary && <p>{release.summary}</p>}{release.extra && <p>{release.extra}</p>}</div>
        )}
        <div className="changelog">
          <h3 className="eyebrow">{copy.work.changelog}</h3>
          <ul>
            {release.changes.map((change) => (
              <li className="changelog-line" key={change}>
                <span className="changelog-plus" aria-hidden="true">+</span>
                <span className="changelog-text"><span data-change>{change}</span><span data-typing aria-hidden="true" /></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="release-dependencies">
          <span className="eyebrow">{copy.work.dependencies}</span>
          <ul>{release.stack.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="release-links">
          {release.links.map(({ label, href }) => (
            <a className="button button-module" key={href} href={href} target="_blank" rel="noreferrer">{label}<span aria-hidden="true">↗</span></a>
          ))}
        </div>
      </div>
      {release.otherCaptures}
    </article>
  );
}
