import { Fragment } from "react";

/**
 * Renders copy with `*marked words*` set in the italic serif accent: the same
 * League Spartan + Instrument Serif italic contrast Devang shipped on Moki.
 * Keeps the words in site.ts, the markup out of it.
 */
export default function Accent({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/).map((part, index) =>
        part.startsWith("*") && part.endsWith("*") ? (
          <em className="accent" key={index}>{part.slice(1, -1)}</em>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
