import type { ReactNode } from "react";
import type { Turn } from "@/content/walk";

/**
 * Everything you read on this site is printed on folded paper, and only what you can press is stamped in red.
 * These are plain server components: the walk opens and closes them by adding a class.
 */
const PATHS = { out: "M7 17 17 7M9 7h8v8", down: "M12 5v14M6 13l6 6 6-6", back: "M19 12H5M11 6l-6 6 6 6", next: "M5 12h14M13 6l6 6-6 6" } as const;
export type Mark = keyof typeof PATHS;
export const Icon = ({ mark }: { mark: Mark }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[mark]} /></svg>
);

const ext = (href: string) => (/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {});
/** The main action of a sheet: a red stamp with its label beside it. */
export const Act = ({ href, children, mark = "out" }: { href: string; children: ReactNode; mark?: Mark }) => (
  <a className="act" href={href} {...ext(href)}><span className="stamp"><Icon mark={mark} /></span><span className="act-t">{children}</span></a>
);
/** Any other link. */
export const Ref = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="ref" href={href} {...ext(href)}>{children}</a>
);

/** A letter folded across. Each child is one panel, hinged to the one above it. */
export function Sheet({ on, off, offTall, className = "", label, children }: { on: number; off?: number; offTall?: number; className?: string; label?: string; children: ReactNode[] }) {
  const panels = children.filter(Boolean);
  const nest = (i: number): ReactNode => (
    <div className={`fold f${i + 1}`}>
      <div className="face">{panels[i]}</div>
      {i + 1 < panels.length ? nest(i + 1) : null}
    </div>
  );
  return <article className={`sheet ${className}`} data-on={on} data-off={off} data-off-tall={offTall} aria-label={label}>{nest(0)}</article>;
}

/** Paragraphs that share one place on the sheet; the walk turns to the right one. */
export const Turns = ({ items }: { items: Turn[] }) => (
  <div className="turns">
    {items.map((t) => <div className="turn" key={t.title} data-at={t.at} data-at-tall={t.tall}><h3>{t.title}</h3><p>{t.body}</p></div>)}
  </div>
);

export const Stack = ({ items }: { items: readonly string[] }) => <p className="stack"><span className="vh">Built with </span>{items.join(", ")}</p>;

/** Devang's seal, the way a letter is signed. */
export const Hanko = ({ className = "" }: { className?: string }) => (
  <svg className={`hanko ${className}`} viewBox="0 0 64 64" aria-hidden="true">
    <path fill="#d6342c" d="M8.6 3.4c8-.9 38-1.2 46.4-.2 3.5.4 5.300 2.200 5.700 5.500.9 9 .9 37.200.1 46-.3 3.700-2.400 5.700-6 6.100-8.800.8-37.600.7-46.200-.1-3.500-.4-5.400-2.300-5.800-5.800-.9-8.700-.8-37.200 0-45.700.3-3.500 2.300-5.400 5.800-5.800Z" />
    <g fill="#fffdfb"><path d="M10.500 17.500h11.200c6.600 0 10.400 5.300 10.400 14.500s-3.800 14.500-10.400 14.500H10.500Zm7.200 6.700v15.600h2.500c3 0 4.500-2.600 4.500-7.800s-1.500-7.800-4.500-7.800Z" fillRule="evenodd" /><path d="M54 27.600h-7.200c-.3-2.600-1.200-3.800-2.900-3.800-2.600 0-3.800 2.700-3.800 8.300 0 5.500 1.200 8 3.800 8 1.800 0 2.800-1.100 3-3.300h-3.400v-5.600H54v15.300h-4.600l-.6-2.700c-1.200 2.200-3.200 3.300-6 3.300-6.300 0-9.900-5.400-9.900-15 0-9.700 3.900-15.200 10.900-15.200 6 0 9.700 3.900 10.200 10.700Z" /></g>
  </svg>
);
