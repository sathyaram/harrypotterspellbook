import { ImageResponse } from "next/og";
import { SPELLS } from "@/lib/spells";

/*
 * SOURCE FOR public/og.png — not a live route.
 *
 * This deliberately does not live in app/ as `opengraph-image.tsx`. As a route
 * file, Next's file-based metadata wins over `openGraph.images`, and it emits
 * the card to `out/opengraph-image` with no file extension — which a static
 * host serves as application/octet-stream and every social scraper rejects.
 * There is no way to rename the emitted file and keep the generated URL
 * pointing at it, so the card ships as a committed PNG instead.
 *
 * To regenerate after changing anything below:
 *
 *   cp scripts/og-card.tsx app/opengraph-image.tsx
 *   npm run build
 *   cp out/opengraph-image public/og.png
 *   rm app/opengraph-image.tsx
 *
 * Uncomment the export below when it is temporarily in app/.
 */
// export const dynamic = "force-static";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
  "The Grimoire of Practical Wandwork, a spellbook you practise with";

/**
 * Composed entirely from primitives: gradients, a hand-placed wand, and dots of
 * real spell colour taken from the data. Nothing here derives from Harry Potter
 * artwork or lettering, for the same reason as the favicon.
 *
 * Typeface is the renderer's default rather than Playfair. Shipping a font
 * binary purely for one image isn't worth it at the size a preview card is
 * actually seen.
 *
 * Satori requires an explicit `display` on any element with more than one
 * child, so every text block below sets it.
 */
export default function OpengraphImage() {
  const swatches = [
    "expelliarmus",
    "incendio",
    "aguamenti",
    "avada-kedavra",
    "expecto-patronum",
    "lumos",
    "imperio",
    "sectumsempra",
  ]
    .map((id) => SPELLS.find((s) => s.id === id)?.color)
    .filter(Boolean) as string[];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          position: "relative",
          background:
            "linear-gradient(160deg, #0a0718 0%, #05060c 45%, #120a06 100%)",
          fontFamily: "serif",
        }}
      >
        {/* Aurora overhead and hearth-light below, as on the site itself. */}
        <div
          style={{
            position: "absolute",
            top: -220,
            left: -120,
            width: 780,
            height: 780,
            borderRadius: 999,
            background:
              "radial-gradient(circle, rgba(140,78,255,0.30), rgba(140,78,255,0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -300,
            right: -80,
            width: 820,
            height: 820,
            borderRadius: 999,
            background:
              "radial-gradient(circle, rgba(255,122,26,0.26), rgba(255,90,0,0) 70%)",
          }}
        />

        {/* The wand, echoing the favicon. Bottom-right: the swatch row is
            centred, so this corner is the one piece of genuinely empty space. */}
        <div
          style={{
            position: "absolute",
            bottom: 74,
            right: 78,
            width: 208,
            height: 9,
            borderRadius: 999,
            transform: "rotate(-32deg)",
            background:
              "linear-gradient(90deg, #2a1c12 0%, #6b5124 55%, #c0983c 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 128,
            right: 34,
            width: 132,
            height: 132,
            borderRadius: 999,
            background:
              "radial-gradient(circle, rgba(255,251,232,0.95) 0%, rgba(231,210,154,0.40) 32%, rgba(192,152,60,0) 70%)",
          }}
        />

        <div
          style={{
            fontSize: 23,
            letterSpacing: 10,
            textTransform: "uppercase",
            color: "#c0983c",
            marginBottom: 26,
            display: "flex",
          }}
        >
          Grade One · Standard Book of Spells
        </div>

        <div
          style={{
            fontSize: 128,
            fontWeight: 700,
            letterSpacing: -2,
            color: "#e7d29a",
            lineHeight: 1,
            display: "flex",
          }}
        >
          The Grimoire
        </div>

        <div
          style={{
            fontSize: 46,
            fontStyle: "italic",
            color: "rgba(239,227,200,0.78)",
            marginTop: 18,
            display: "flex",
          }}
        >
          of Practical Wandwork
        </div>

        <div
          style={{
            width: 380,
            height: 1,
            marginTop: 40,
            background:
              "linear-gradient(90deg, transparent, rgba(192,152,60,0.75), transparent)",
          }}
        />

        <div
          style={{
            fontSize: 30,
            color: "rgba(239,227,200,0.68)",
            marginTop: 34,
            textAlign: "center",
            maxWidth: 780,
            display: "flex",
          }}
        >
          {`${SPELLS.length} spells. Trace the wand movement yourself. The wand knows whether you meant it.`}
        </div>

        <div style={{ display: "flex", gap: 16, marginTop: 46 }}>
          {swatches.map((c) => (
            <div
              key={c}
              style={{
                width: 20,
                height: 20,
                borderRadius: 999,
                background: c,
              }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
