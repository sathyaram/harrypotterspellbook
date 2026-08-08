import AmbientScore from "@/components/AmbientScore";
import Hero from "@/components/Hero";
import NightSky from "@/components/NightSky";
import SpellGrid from "@/components/SpellGrid";
import { SPELLS } from "@/lib/spells";

export default function Home() {
  return (
    <main className="grain relative z-10">
      <NightSky />
      <AmbientScore />
      <Hero count={SPELLS.length} />
      <SpellGrid />

      <footer className="border-t border-white/5 px-6 py-12 text-center">
        <p className="font-display text-[0.6rem] uppercase tracking-[0.3em] text-parchment/25">
          A fan-made grimoire · Wandwork at your own risk
        </p>
      </footer>
    </main>
  );
}
