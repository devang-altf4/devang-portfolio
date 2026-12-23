import type { Metadata } from "next";
import localFont from "next/font/local";
import { copy, profile } from "@/content/site";
import "./globals.css";

/*
 * Dela Gothic One for anything big, Zen Kaku Gothic New for anything you read. Both are Latin subsets kept in
 * src/fonts: the build must never depend on Google Fonts answering (it once broke a deploy).
 */
const display = localFont({ src: "../fonts/DelaGothicOne.woff2", weight: "400", variable: "--font-display", display: "swap" });
const body = localFont({
  src: [
    { path: "../fonts/ZenKaku-400.woff2", weight: "400" },
    { path: "../fonts/ZenKaku-500.woff2", weight: "500" },
    { path: "../fonts/ZenKaku-700.woff2", weight: "700" },
  ],
  variable: "--font-body",
  display: "swap",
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

/**
 * Decides before the first paint whether this visit walks through the forest or reads the ordinary page. If the site's
 * code has not woken up after ten seconds it goes back to the ordinary page: a visitor on a bad line still gets every word
 * and link. Data savers and 2G get the ordinary page straight away.
 */
const MODE = `(function(){var d=document.documentElement,q=new URLSearchParams(location.search),n=navigator.connection||{};try{
if(q.has("still")||n.saveData||/2g/.test(n.effectiveType||"")||matchMedia("(prefers-reduced-motion: reduce)").matches||!document.createElement("canvas").getContext("webgl2"))return;
d.dataset.mode="walk";setTimeout(function(){if(!("awake" in d.dataset))d.dataset.mode="still"},10000)
}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-mode="still" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: MODE }} /></head>
      <body>{children}</body>
    </html>
  );
}
