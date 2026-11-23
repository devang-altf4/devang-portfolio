import type { Metadata } from "next";
import { Chakra_Petch, Syne } from "next/font/google";
import { profile } from "@/content/site";
import SmoothScroll from "@/components/SmoothScroll";
import Nav from "@/components/Nav";
import Loader from "@/components/Loader";
import "./globals.css";

/*
 * Syne (bold geometric display) + Chakra Petch (kinetic tech mono/kickers) via next/font;
 * Switzer (clean body) via Fontshare.
 */
const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
});

const chakra = Chakra_Petch({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-chakra",
});

const FONTSHARE = "https://api.fontshare.com/v2/css?f[]=switzer@400,500,600&display=swap";

const DESCRIPTION = `${profile.name}, ${profile.role.toLowerCase()} in Mumbai. Cinematic frontends, real-time voice AI and multi-agent products.`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.site),
  title: `${profile.name} — ${profile.role}`,
  description: DESCRIPTION,
  openGraph: {
    title: `${profile.name} — ${profile.role}`,
    description: DESCRIPTION,
    url: profile.site,
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: profile.site },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${chakra.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTSHARE} />
      </head>
      <body className="bg-ink text-paper">
        <Loader />
        <SmoothScroll>
          <Nav />
          {children}
        </SmoothScroll>
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
