import type { Metadata } from "next";
import { Chakra_Petch, Instrument_Serif, League_Spartan, Manrope } from "next/font/google";
import { copy, profile } from "@/content/site";
import SmoothScroll from "@/components/SmoothScroll";
import Nav from "@/components/Nav";
import "./globals.css";

// League Spartan + Manrope, the pair Devang shipped on mokisystems.us. All three
// faces are self-hosted by next/font: no third-party stylesheet blocks first paint.
const spartan = League_Spartan({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-spartan" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-instrument" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-manrope" });
const chakra = Chakra_Petch({
  subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-chakra",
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
