import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "The Standard Book of Spells — A Practical Grimoire",
  description:
    "Every spell worth knowing, with its colour, its incantation and its wand movement. Draw the movement yourself and see if the magic takes.",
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
