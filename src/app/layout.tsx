import type { Metadata } from "next";
import localFont from "next/font/local";
import { copy, profile } from "@/content/site";
import SmoothScroll from "@/components/SmoothScroll";
import Nav from "@/components/Nav";
import "./globals.css";

/*
 * League Spartan + Manrope (the pair Devang shipped on mokisystems.us), the
 * Instrument Serif italic accent and Chakra Petch for terminal labels.
 *
 * The latin woff2 files live in src/fonts rather than coming from Google at
 * build time: Google Fonts once served Vercel's builders a file URL without an
 * extension, which next/font/google can't parse, and the deploy failed. Local
 * files make every build independent of Google. The two variable fonts cover
 * their full weight range in one file each.
 */
// Registered as 700–900, as the Google version was: the 500 the CSS asks for
// then renders at 700, which is the weight Devang approved.
const spartan = localFont({ src: "../fonts/league-spartan-variable.woff2", weight: "700 900", variable: "--font-spartan" });
const serif = localFont({ src: "../fonts/instrument-serif-400-italic.woff2", weight: "400", style: "italic", variable: "--font-instrument" });
const manrope = localFont({ src: "../fonts/manrope-variable.woff2", weight: "200 800", variable: "--font-manrope" });
const chakra = localFont({
  src: [
    { path: "../fonts/chakra-petch-400.woff2", weight: "400" },
    { path: "../fonts/chakra-petch-500.woff2", weight: "500" },
    { path: "../fonts/chakra-petch-600.woff2", weight: "600" },
  ],
  variable: "--font-chakra",
});
const title = `${profile.name} — ${profile.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.site),
  title: { default: title, template: `%s | ${profile.name}` },
  description: copy.description,
  openGraph: { title, description: copy.description, url: profile.site, type: "website" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: profile.site },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spartan.variable} ${serif.variable} ${manrope.variable} ${chakra.variable}`}>
      <body>
        <SmoothScroll>
          <Nav />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
