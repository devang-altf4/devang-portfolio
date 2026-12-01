import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { copy, modules, routes } from "@/content/site";
import ReleaseBlock from "@/components/ReleaseBlock";
import ReleaseLog from "@/components/ReleaseLog";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return modules.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = modules.find((candidate) => candidate.slug === slug);
  if (!entry) notFound();
  const url = routes.work(entry.slug);
  return {
    title: entry.label,
    description: entry.intro,
    alternates: { canonical: url },
    openGraph: { title: entry.label, description: entry.intro, url },
  };
}

export default async function WorkPage({ params }: Props) {
  const { slug } = await params;
  const index = modules.findIndex((module) => module.slug === slug);
  if (index < 0) notFound();
  const entry = modules[index];
  const next = modules[(index + 1) % modules.length];

  return (
    <main className="work-page" style={{ "--module": entry.color } as CSSProperties}>
      <header className="work-intro">
        <div className="work-header-trace" aria-hidden="true" />
        <div className="shell work-shell">
          <Link className="work-back eyebrow" href={routes.module(entry.slug)}>{copy.work.back}</Link>
          <div className="work-name">
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <rect x="7" y="7" width="22" height="22" rx="3" />
              <rect x="12" y="12" width="12" height="12" rx="1" />
              <path d="M12 7V2m6 5V2m6 5V2M12 34v-5m6 5v-5m6 5v-5M7 12H2m5 6H2m5 6H2m32-12h-5m5 6h-5m5 6h-5" />
            </svg>
            <h1 className="display">{entry.label}</h1>
          </div>
          <p>{entry.intro}</p>
        </div>
      </header>
      <div className="shell work-shell">
        <ReleaseLog>
          {entry.projects.map((project, index) => <ReleaseBlock key={project.data.name} project={project} first={index === 0} />)}
        </ReleaseLog>
        <footer className="work-footer">
          <Link className="work-back eyebrow" href={routes.module(entry.slug)}>{copy.work.back}</Link>
          <Link className="work-next" href={routes.work(next.slug)} style={{ "--next": next.color } as CSSProperties}>
            <span className="eyebrow">{copy.work.next}</span>
            <strong className="display">{next.label}</strong>
          </Link>
        </footer>
      </div>
    </main>
  );
}
