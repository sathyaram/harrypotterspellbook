import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Playfair_Display, Tangerine } from "next/font/google";
import "./globals.css";

// High-contrast Didone. Unlike IM Fell it carries a real 900, so the big
// display type can actually go heavy instead of faking it.
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

// Used sparingly — subtitles and accents only.
const tangerine = Tangerine({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-tangerine",
  display: "swap",
});

/**
 * Absolute URLs for the social card. Env-driven for the same reason as the
 * base path: standalone and embedded builds shouldn't need different code.
 * Without this, Next resolves OG image URLs against localhost and the preview
 * silently breaks once deployed.
 */
const siteUrl =
  process.env.SITE_URL ?? "https://sathyaram.com/harrypotterspellbook";

const title = "The Grimoire of Practical Wandwork";
const description =
  "88 spells, each with its incantation, its colour and the movement of the wand that carries it. Trace the movement yourself — the wand knows whether you meant it.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: `%s · ${title}`,
  },
  description,
  applicationName: "The Grimoire",
  authors: [{ name: "Sathya Ram" }],
  keywords: [
    "spellbook",
    "wand movements",
    "three.js",
    "gesture recognition",
    "interactive",
  ],
  // Absolute, and a real .png. Next's generated opengraph-image route writes a
  // file with no extension, which a static host serves as octet-stream and
  // every scraper then rejects — so the card is a committed asset instead.
  // Spelled out in full rather than as "/og.png": resolving a root-relative
  // path against the base URL would drop the /harrypotterspellbook segment.
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "The Grimoire",
    title,
    description,
    images: [
      { url: `${siteUrl}/og.png`, width: 1200, height: 630, alt: title },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [`${siteUrl}/og.png`],
  },
  // A fan project, and not one that wants to be mistaken for an official site.
  other: {
    "designed-by": "Sathya Ram",
  },
};

export const viewport: Viewport = {
  themeColor: "#05060c",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${cormorant.variable} ${tangerine.variable}`}
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
