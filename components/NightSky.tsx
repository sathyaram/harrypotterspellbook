"use client";

import { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  r: number;
  base: number;
  phase: number;
  speed: number;
};

type Mote = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  /** Which pre-baked ember sprite this one blits. */
  sprite: number;
  life: number;
  /** Per-ember flicker speed, so they don't all pulse together. */
  flicker: number;
};

type Shooter = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  len: number;
};

/**
 * The drifting star field and floating candle-motes behind the whole page.
 * Plain 2D canvas on purpose — WebGL is reserved for the practice scene.
 */
export default function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let motes: Mote[] = [];
    let shooters: Shooter[] = [];
    let raf = 0;

    /**
     * Ember glows, baked once into small offscreen canvases and then blitted.
     * Building a CanvasGradient per ember per frame was the single most
     * expensive thing on the page: ~140 gradient objects allocated and
     * rasterised every frame, purely to draw the same handful of shapes.
     */
    const emberSprites: HTMLCanvasElement[] = [];
    const SPRITE_PX = 48;
    const HUE_BUCKETS = 5;
    for (let i = 0; i < HUE_BUCKETS; i++) {
      const hue = 18 + (30 * i) / (HUE_BUCKETS - 1);
      const s = document.createElement("canvas");
      s.width = s.height = SPRITE_PX;
      const sc = s.getContext("2d")!;
      const g = sc.createRadialGradient(
        SPRITE_PX / 2, SPRITE_PX / 2, 0,
        SPRITE_PX / 2, SPRITE_PX / 2, SPRITE_PX / 2,
      );
      g.addColorStop(0, `hsla(${hue + 14}, 100%, 82%, 1)`);
      g.addColorStop(0.16, `hsla(${hue}, 96%, 70%, 0.55)`);
      g.addColorStop(0.45, `hsla(${hue - 8}, 95%, 55%, 0.16)`);
      g.addColorStop(1, `hsla(${hue - 12}, 90%, 45%, 0)`);
      sc.fillStyle = g;
      sc.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
      emberSprites.push(s);
    }

    const resize = () => {
      // 1.5 is plenty for a diffuse star field; 2 doubles the fill cost for
      // detail nobody can resolve on dots this small.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const density = Math.round((width * height) / 5200);
      stars = Array.from({ length: density }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.1 + 0.25,
        base: Math.random() * 0.5 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.8 + 0.25,
      }));

      // Embers rising off the hearth: warm, uneven, a few brighter than the rest.
      motes = Array.from({ length: Math.round(density / 5) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 0.7,
        vy: -(Math.random() * 0.34 + 0.07),
        vx: (Math.random() - 0.5) * 0.18,
        sprite: Math.floor(Math.random() * HUE_BUCKETS),
        life: Math.random(),
        flicker: Math.random() * 3 + 1.5,
      }));

      shooters = [];
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const time = t / 1000;

      // fillRect rather than arc+fill: at these radii the shape is a pixel or
      // two either way, and a rect skips path construction entirely.
      ctx.fillStyle = "#ffffff";
      for (const s of stars) {
        const twinkle = reduced
          ? s.base + 0.25
          : s.base + Math.sin(time * s.speed + s.phase) * 0.35;
        ctx.globalAlpha = twinkle < 0.04 ? 0.04 : twinkle > 1 ? 1 : twinkle;
        const d = s.r * 2;
        ctx.fillRect(s.x - s.r, s.y - s.r, d, d);
      }

      // Embers burn brighter as they climb, then gutter out near the top.
      ctx.globalCompositeOperation = "lighter";
      for (const m of motes) {
        if (!reduced) {
          m.y += m.vy;
          m.x += m.vx + Math.sin(time * 0.5 + m.life * 10) * 0.14;
          if (m.y < -12) {
            m.y = height + 12;
            m.x = Math.random() * width;
          }
        }
        const flicker = 0.55 + Math.sin(time * m.flicker + m.life * 12) * 0.35;
        const fade = Math.min(1, m.y / height + 0.15); // dimmer the higher it gets

        // One blit of a pre-baked sprite, instead of building and rasterising
        // a gradient. The core is already painted into the sprite.
        ctx.globalAlpha = Math.max(0, flicker * fade);
        const size = m.r * 14;
        ctx.drawImage(emberSprites[m.sprite], m.x - size / 2, m.y - size / 2, size, size);
      }

      // Every so often, something crosses the sky.
      if (!reduced && Math.random() < 0.0022 && shooters.length < 2) {
        shooters.push({
          x: Math.random() * width * 0.7,
          y: Math.random() * height * 0.4,
          vx: 5 + Math.random() * 4,
          vy: 1.6 + Math.random() * 1.6,
          life: 1,
          len: 90 + Math.random() * 70,
        });
      }

      for (let i = shooters.length - 1; i >= 0; i--) {
        const s = shooters[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.012;
        if (s.life <= 0 || s.x > width + 120) {
          shooters.splice(i, 1);
          continue;
        }
        const norm = Math.hypot(s.vx, s.vy);
        const tailX = s.x - (s.vx / norm) * s.len;
        const tailY = s.y - (s.vy / norm) * s.len;
        const trail = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        trail.addColorStop(0, `rgba(255, 246, 216, ${0.9 * s.life})`);
        trail.addColorStop(1, "rgba(255, 246, 216, 0)");
        ctx.strokeStyle = trail;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    resize();
    raf = requestAnimationFrame(draw);

    // Resize reallocates every star and ember, so don't do it on every one of
    // the dozens of events a single window drag emits.
    let resizeTimer = 0;
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      // Mobile browsers fire resize every time the URL bar slides in or out.
      // Rebuilding the whole field for that shows up as a visible shudder, so
      // only react to a real width change or a large height change (rotation).
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < 140) return;
      lastW = w;
      lastH = h;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };

    // The practice overlay covers this canvas with an opaque backdrop. Carrying
    // on drawing underneath it is pure waste, and it competes with the WebGL
    // scene for exactly the frames that matter most.
    const onOverlay = (e: Event) => {
      const open = (e as CustomEvent<{ open: boolean }>).detail?.open;
      if (open) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        raf = requestAnimationFrame(draw);
      }
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("grimoire:overlay", onOverlay);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("grimoire:overlay", onOverlay);
    };
  }, []);

  // The gradient sky, the drifting light and the star canvas share one fixed
  // layer at z-0; page content sits above it at z-10. No negative z-indexes,
  // which would fall behind the root background colour and vanish.
  return (
    <div aria-hidden className="sky pointer-events-none fixed inset-0 z-0">
      <div className="aurora absolute inset-0 overflow-hidden">
        <span />
        <span />
        <span />
      </div>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
