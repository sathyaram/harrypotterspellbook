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
  hue: number;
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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        hue: 18 + Math.random() * 30, // deep orange through to gold
        life: Math.random(),
        flicker: Math.random() * 3 + 1.5,
      }));

      shooters = [];
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const time = t / 1000;

      for (const s of stars) {
        const twinkle = reduced
          ? s.base + 0.25
          : s.base + Math.sin(time * s.speed + s.phase) * 0.35;
        ctx.globalAlpha = Math.max(0.04, Math.min(1, twinkle));
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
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
        const alpha = flicker * fade;

        const glow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 7);
        glow.addColorStop(0, `hsla(${m.hue}, 96%, 70%, ${0.5 * alpha})`);
        glow.addColorStop(0.4, `hsla(${m.hue - 8}, 95%, 55%, ${0.18 * alpha})`);
        glow.addColorStop(1, `hsla(${m.hue - 12}, 90%, 45%, 0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 7, 0, Math.PI * 2);
        ctx.fill();

        // The hot core.
        ctx.fillStyle = `hsla(${m.hue + 14}, 100%, 82%, ${0.85 * alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 0.5, 0, Math.PI * 2);
        ctx.fill();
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
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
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
