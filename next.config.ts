import type { NextConfig } from "next";

/**
 * The spellbook ships two ways.
 *
 * On its own it builds as an ordinary static site at the root. Embedded, it is
 * exported and served out of sathyaram.com/harrypotterspellbook — which means
 * every asset URL it emits has to be prefixed, or the page loads and then
 * fetches its chunks from the portfolio's root and 404s.
 *
 * The prefix is env-driven rather than hardcoded so the standalone build stays
 * possible: `npm run build` is unchanged, and the embedded build is
 * `EMBED_BASE_PATH=/harrypotterspellbook npm run build`. If this ever gets its
 * own domain, nothing here needs to change — you just stop setting it.
 */
const basePath = process.env.EMBED_BASE_PATH;

const nextConfig: NextConfig = {
  // Static HTML/CSS/JS with no Node server behind it. Everything here is
  // client-side — the spell data is a module, the wand scene is three.js in
  // the browser, and there are no route handlers — so nothing is lost, and the
  // output can be dropped into another site's public directory.
  output: "export",
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  images: {
    // next/image's optimiser needs a running server, which an exported build
    // doesn't have. Set regardless of how it's built so the two outputs can't
    // diverge in behaviour.
    unoptimized: true,
  },
};

export default nextConfig;
