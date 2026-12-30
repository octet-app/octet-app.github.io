import type { Metadata } from "next";
import { Anuphan } from "next/font/google";
import type { ReactNode } from "react";
import { asset } from "@/lib/site.ts";
import "./globals.css";

// The page is set in Segoe UI like the app; Anuphan is for Thai, and for everything where there is no Segoe UI (Mac, phones).
const anuphan = Anuphan({ subsets: ["thai"], variable: "--font-anuphan", display: "swap", preload: false });

// The page's name in search results says what Octet is, for people who've never heard the name.
const site = "https://octet-app.github.io/";
const title = "Octet: free, open-source IP and DNS changer for Windows and macOS";
const description = "Switch static IP, DHCP and DNS in seconds, then see who else is on the network. A fast, modern take on Simple IP Config for Windows and macOS, written in Rust. No installer, no telemetry.";
const share = { url: "share.jpg", width: 1200, height: 630, alt: "Octet, with the window open on the IP & DNS tab" };
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  alternates: { canonical: site },
  openGraph: { type: "website", url: site, siteName: "Octet", title, description, images: [share] },
  twitter: { card: "summary_large_image", title, description, images: [share] },
};

// Google's site name above the result: without this it shows "GitHub" for a github.io address.
const siteName = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "Octet", url: site });

// Before first paint: the saved language or the browser's, the saved theme or the system's, and whether this is a Mac
// (an iPad says "Mac" too, but has touch). Everything on the page follows these three through CSS.
const pick = `{let d=document.documentElement,s={};try{s=localStorage}catch(e){}
d.lang=s.lang==="th"||s.lang==="en"?s.lang:/^th\\b/i.test(navigator.language)?"th":"en";
d.dataset.t=s["site-theme"]==="dark"||s["site-theme"]==="light"?s["site-theme"]:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
if(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints<2)d.dataset.mac=""}`;
const walls = `:root{--wall:url("${asset("/pics/wall-light.webp")}")}:root[data-t=dark]{--wall:url("${asset("/pics/wall-dark.webp")}")}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={anuphan.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: pick }} />
        <style dangerouslySetInnerHTML={{ __html: walls }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteName }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
