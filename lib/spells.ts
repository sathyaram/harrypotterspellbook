import type { GestureKey } from "./gestures";

export type SpellType =
  | "Charm"
  | "Curse"
  | "Jinx"
  | "Hex"
  | "Transfiguration"
  | "Counter-Spell"
  | "Healing"
  | "Dark Arts";

/**
 * Where a spell actually appears. Plenty of the best-known incantations were
 * never written by Rowling — Arania Exumai and Everte Statum come from the
 * films, Flipendo and Skurge from the games — so they're worth separating
 * rather than passing off as book canon.
 *
 * Attribution has genuinely fuzzy edges: sometimes the *effect* is in a novel
 * while the *incantation* was invented later for a game (Depulso is the clear
 * case — Flitwick teaches the Banishing Charm in Goblet of Fire, but that word
 * for it comes from the games). Those are filed under where the incantation
 * comes from.
 */
export type SpellSource = "Books" | "Films" | "Games";

export type Spell = {
  id: string;
  incantation: string;
  /** What the spell actually does, as a short title. */
  effect: string;
  type: SpellType;
  /** Hex colour of the light the spell throws. Drives the whole card + scene. */
  color: string;
  description: string;
  /** 1 = first year, 5 = wandwork for the very brave. */
  difficulty: 1 | 2 | 3 | 4 | 5;
  gesture: GestureKey;
  /** Omitted means the novels — the default, and the large majority. */
  source?: SpellSource;
};

export const SPELL_SOURCES: SpellSource[] = ["Books", "Films", "Games"];

export function sourceOf(spell: Spell): SpellSource {
  return spell.source ?? "Books";
}

export const SPELLS: Spell[] = [
  {
    id: "wingardium-leviosa",
    incantation: "Wingardium Leviosa",
    effect: "Levitation Charm",
    type: "Charm",
    color: "#bcd8ff",
    description:
      "Lifts an object into the air and holds it at the caster's will. It's LeviOsa, not LevioSA.",
    difficulty: 1,
    gesture: "swishFlick",
  },
  {
    id: "lumos",
    incantation: "Lumos",
    effect: "Wand-Lighting Charm",
    type: "Charm",
    color: "#fff3c4",
    description:
      "Kindles a steady white light at the wand tip — the first friend of anyone lost in a dark corridor.",
    difficulty: 1,
    gesture: "thrust",
  },
  {
    id: "nox",
    incantation: "Nox",
    effect: "Wand-Extinguishing Charm",
    type: "Counter-Spell",
    color: "#4c4a7a",
    description:
      "Snuffs out the light of Lumos, returning the wand to darkness in a single beat.",
    difficulty: 1,
    gesture: "hook",
  },
  {
    id: "alohomora",
    incantation: "Alohomora",
    effect: "Unlocking Charm",
    type: "Charm",
    color: "#f0b45c",
    description:
      "Slides back bolts and turns tumblers. Useless against doors sealed by stronger magic.",
    difficulty: 1,
    gesture: "ess",
  },
  {
    id: "colloportus",
    incantation: "Colloportus",
    effect: "Locking Spell",
    type: "Charm",
    color: "#8a7fd4",
    description:
      "Seals a door with a soft, unpleasant squelch — the sound of a lock that does not want to be picked.",
    difficulty: 2,
    gesture: "spiralIn",
  },
  {
    id: "accio",
    incantation: "Accio",
    effect: "Summoning Charm",
    type: "Charm",
    color: "#ffc46b",
    description:
      "Calls an object across a room, a castle, or a Quidditch pitch straight into the caster's hand.",
    difficulty: 2,
    gesture: "hook",
  },
  {
    id: "depulso",
    incantation: "Depulso",
    effect: "Banishing Charm",
    type: "Charm",
    color: "#8fd7ff",
    description:
      "The exact opposite of Accio — hurls an object firmly away from the caster.",
    difficulty: 2,
    gesture: "thrust",
    source: "Games",
  },
  {
    id: "expelliarmus",
    incantation: "Expelliarmus",
    effect: "Disarming Charm",
    type: "Charm",
    color: "#ff5a4d",
    description:
      "Rips the wand from an opponent's grip in a jet of scarlet light. The signature spell of Harry Potter.",
    difficulty: 3,
    gesture: "flick",
  },
  {
    id: "stupefy",
    incantation: "Stupefy",
    effect: "Stunning Spell",
    type: "Charm",
    color: "#ff3b3b",
    description:
      "Knocks a target unconscious where they stand. The workhorse of every duel and every Auror.",
    difficulty: 3,
    gesture: "flick",
  },
  {
    id: "rennervate",
    incantation: "Rennervate",
    effect: "Reviving Spell",
    type: "Counter-Spell",
    color: "#ff9ea6",
    description:
      "Wakes a stunned witch or wizard, undoing the work of Stupefy.",
    difficulty: 3,
    gesture: "arc",
  },
  {
    id: "protego",
    incantation: "Protego",
    effect: "Shield Charm",
    type: "Charm",
    color: "#a9e8ff",
    description:
      "Throws up an invisible barrier that rebounds minor jinxes back at whoever cast them.",
    difficulty: 3,
    gesture: "arc",
  },
  {
    id: "protego-totalum",
    incantation: "Protego Totalum",
    effect: "Area Shield",
    type: "Charm",
    color: "#7fd3f0",
    description:
      "Extends a shield over a whole area rather than a single body — the first spell you cast around a campsite.",
    difficulty: 4,
    gesture: "circle",
  },
  {
    id: "expecto-patronum",
    incantation: "Expecto Patronum",
    effect: "Patronus Charm",
    type: "Charm",
    color: "#c8f2ff",
    description:
      "Summons a guardian of pure silver light from a single happy memory. The only true defence against Dementors.",
    difficulty: 5,
    gesture: "star",
  },
  {
    id: "riddikulus",
    incantation: "Riddikulus",
    effect: "Boggart-Banishing Spell",
    type: "Charm",
    color: "#ff9d4d",
    description:
      "Forces a Boggart into a shape you find funny. Laughter finishes what the wand starts.",
    difficulty: 2,
    gesture: "wave",
  },
  {
    id: "petrificus-totalus",
    incantation: "Petrificus Totalus",
    effect: "Full Body-Bind Curse",
    type: "Curse",
    color: "#9fb6d0",
    description:
      "Locks every limb rigid. The victim topples like a felled tree, entirely aware and entirely stuck.",
    difficulty: 2,
    gesture: "square",
  },
  {
    id: "immobulus",
    incantation: "Immobulus",
    effect: "Freezing Charm",
    type: "Charm",
    color: "#b8e6f5",
    description:
      "Stops moving objects and creatures dead in the air — the answer to a room full of loosed pixies.",
    difficulty: 2,
    gesture: "square",
  },
  {
    id: "incendio",
    incantation: "Incendio",
    effect: "Fire-Making Spell",
    type: "Charm",
    color: "#ff7a1a",
    description:
      "Conjures a jet of flame, from a hearth-warming crackle to something considerably less polite.",
    difficulty: 2,
    gesture: "zigzag",
  },
  {
    id: "aguamenti",
    incantation: "Aguamenti",
    effect: "Water-Making Spell",
    type: "Charm",
    color: "#4fd6e8",
    description:
      "Produces a clean jet of water from the wand tip. Drinkable, and excellent against Incendio.",
    difficulty: 2,
    gesture: "wave",
  },
  {
    id: "glacius",
    incantation: "Glacius",
    effect: "Freezing Spell",
    type: "Charm",
    color: "#a7e8ff",
    description: "Chills the air to ice, frosting whatever it touches solid.",
    difficulty: 3,
    gesture: "peak",
    source: "Games",
  },
  {
    id: "reducto",
    incantation: "Reducto",
    effect: "Reductor Curse",
    type: "Curse",
    color: "#4f9dff",
    description:
      "Blasts a solid obstacle into fragments. Enormously satisfying, enormously ill-advised indoors.",
    difficulty: 4,
    gesture: "bolt",
  },
  {
    id: "bombarda",
    incantation: "Bombarda",
    effect: "Exploding Charm",
    type: "Charm",
    color: "#ff8c42",
    description:
      "Produces a small, extremely loud explosion. Bombarda Maxima removes an entire wall.",
    difficulty: 4,
    gesture: "bolt",
    source: "Films",
  },
  {
    id: "confringo",
    incantation: "Confringo",
    effect: "Blasting Curse",
    type: "Curse",
    color: "#ff5e1f",
    description:
      "Sets the target ablaze on impact before blowing it apart. There is rarely anything left to repair.",
    difficulty: 4,
    gesture: "zigzag",
  },
  {
    id: "diffindo",
    incantation: "Diffindo",
    effect: "Severing Charm",
    type: "Charm",
    color: "#c6d4e8",
    description:
      "Slices cleanly through rope, cloth, or anything else with the precision of a blade.",
    difficulty: 2,
    gesture: "slashDown",
  },
  {
    id: "reparo",
    incantation: "Reparo",
    effect: "Mending Charm",
    type: "Charm",
    color: "#ffe08a",
    description:
      "Draws the shards of a broken thing back together as though it never fell.",
    difficulty: 2,
    gesture: "spiralIn",
  },
  {
    id: "engorgio",
    incantation: "Engorgio",
    effect: "Engorgement Charm",
    type: "Charm",
    color: "#96e06b",
    description: "Swells the target to many times its natural size.",
    difficulty: 2,
    gesture: "spiral",
  },
  {
    id: "reducio",
    incantation: "Reducio",
    effect: "Shrinking Charm",
    type: "Charm",
    color: "#6bc9a0",
    description: "Shrinks an engorged object neatly back down to where it began.",
    difficulty: 2,
    gesture: "spiralIn",
  },
  {
    id: "geminio",
    incantation: "Geminio",
    effect: "Doubling Charm",
    type: "Charm",
    color: "#b58cf0",
    description:
      "Creates a worthless copy of an object. Guard a vault with it and the copies never stop coming.",
    difficulty: 3,
    gesture: "figureEight",
  },
  {
    id: "evanesco",
    incantation: "Evanesco",
    effect: "Vanishing Spell",
    type: "Transfiguration",
    color: "#7a7fa8",
    description:
      "Sends the target into non-being — that is to say, into everything. O.W.L. standard.",
    difficulty: 4,
    gesture: "spiralIn",
  },
  {
    id: "avifors",
    incantation: "Avifors",
    effect: "Bird-Conjuring Spell",
    type: "Transfiguration",
    color: "#8fe3c4",
    description: "Turns a small object into a bird and sends it flapping away.",
    difficulty: 3,
    gesture: "peak",
    source: "Games",
  },
  {
    id: "avis",
    incantation: "Avis",
    effect: "Bird-Conjuring Charm",
    type: "Charm",
    color: "#d9f0a3",
    description:
      "Conjures a flock of small birds from the wand tip with a soft report like a gunshot.",
    difficulty: 3,
    gesture: "wave",
  },
  {
    id: "oppugno",
    incantation: "Oppugno",
    effect: "Attacking Jinx",
    type: "Jinx",
    color: "#ffd166",
    description:
      "Directs conjured creatures to attack a chosen target. Devastating when paired with Avis.",
    difficulty: 3,
    gesture: "flick",
  },
  {
    id: "serpensortia",
    incantation: "Serpensortia",
    effect: "Snake Summons",
    type: "Transfiguration",
    color: "#5fbf6a",
    description: "Casts a live serpent out of the end of the wand.",
    difficulty: 3,
    gesture: "ess",
  },
  {
    id: "orchideous",
    incantation: "Orchideous",
    effect: "Flower Conjuration",
    type: "Charm",
    color: "#ff9ecf",
    description:
      "Produces a bouquet of flowers from the wand tip. Chiefly of use to wandmakers and romantics.",
    difficulty: 1,
    gesture: "spiral",
  },
  {
    id: "rictusempra",
    incantation: "Rictusempra",
    effect: "Tickling Charm",
    type: "Charm",
    color: "#d8d8f0",
    description:
      "Doubles the target over with helpless laughter — a duelling spell that wins by exhaustion.",
    difficulty: 2,
    gesture: "helix",
  },
  {
    id: "tarantallegra",
    incantation: "Tarantallegra",
    effect: "Dancing Feet Spell",
    type: "Jinx",
    color: "#ff5fd2",
    description:
      "Sets the victim's legs jerking into an uncontrollable dance they cannot stop.",
    difficulty: 2,
    gesture: "zigzag",
  },
  {
    id: "levicorpus",
    incantation: "Levicorpus",
    effect: "Hanging Jinx",
    type: "Jinx",
    color: "#ffe9a8",
    description:
      "Hoists the victim into the air by the ankle. Best cast non-verbally, as its inventor intended.",
    difficulty: 3,
    gesture: "vee",
  },
  {
    id: "liberacorpus",
    incantation: "Liberacorpus",
    effect: "Counter-Jinx",
    type: "Counter-Spell",
    color: "#ffd9a0",
    description: "Drops whoever is dangling from Levicorpus back to the ground.",
    difficulty: 3,
    gesture: "peak",
  },
  {
    id: "impedimenta",
    incantation: "Impedimenta",
    effect: "Impediment Jinx",
    type: "Jinx",
    color: "#7fe0c8",
    description:
      "Slows an oncoming attacker to a crawl, or stops them outright. Buys the seconds that matter.",
    difficulty: 3,
    gesture: "cutThrough",
  },
  {
    id: "locomotor-mortis",
    incantation: "Locomotor Mortis",
    effect: "Leg-Locker Curse",
    type: "Curse",
    color: "#9a86b8",
    description: "Binds the victim's legs together so they can only hop.",
    difficulty: 2,
    gesture: "tapTap",
  },
  {
    id: "densaugeo",
    incantation: "Densaugeo",
    effect: "Tooth-Growing Hex",
    type: "Hex",
    color: "#f5f0d8",
    description:
      "Grows the target's front teeth at alarming speed. Madam Pomfrey has seen it all before.",
    difficulty: 2,
    gesture: "peak",
  },
  {
    id: "furnunculus",
    incantation: "Furnunculus",
    effect: "Pimple Jinx",
    type: "Jinx",
    color: "#c2e05a",
    description: "Covers the victim in boils. Unpleasant, undignified, non-fatal.",
    difficulty: 2,
    gesture: "circle",
  },
  {
    id: "langlock",
    incantation: "Langlock",
    effect: "Tongue-Tying Jinx",
    type: "Jinx",
    color: "#e07fa8",
    description:
      "Glues the victim's tongue to the roof of their mouth. Another of the Half-Blood Prince's inventions.",
    difficulty: 3,
    gesture: "hook",
  },
  {
    id: "silencio",
    incantation: "Silencio",
    effect: "Silencing Charm",
    type: "Charm",
    color: "#a8b0c8",
    description:
      "Robs the target of all sound. A silenced opponent cannot cast a spell aloud.",
    difficulty: 3,
    gesture: "slashDown",
  },
  {
    id: "muffliato",
    incantation: "Muffliato",
    effect: "Eavesdropping Charm",
    type: "Charm",
    color: "#9a8fc0",
    description:
      "Fills nearby ears with an indistinct buzzing so a conversation can go unheard.",
    difficulty: 3,
    gesture: "helix",
  },
  {
    id: "sonorus",
    incantation: "Sonorus",
    effect: "Amplifying Charm",
    type: "Charm",
    color: "#ffcf70",
    description: "Magnifies the caster's voice to fill an entire stadium.",
    difficulty: 2,
    gesture: "vee",
  },
  {
    id: "quietus",
    incantation: "Quietus",
    effect: "Voice-Lowering Charm",
    type: "Counter-Spell",
    color: "#8fa0b8",
    description: "Returns an amplified voice to its normal volume.",
    difficulty: 2,
    gesture: "peak",
  },
  {
    id: "confundo",
    incantation: "Confundo",
    effect: "Confundus Charm",
    type: "Charm",
    color: "#c49bf0",
    description:
      "Muddles the target's mind until they will believe almost anything you tell them.",
    difficulty: 4,
    gesture: "figureEight",
  },
  {
    id: "obliviate",
    incantation: "Obliviate",
    effect: "Memory Charm",
    type: "Charm",
    color: "#b7a6e8",
    description:
      "Erases specific memories. Cast badly, it erases considerably more than intended.",
    difficulty: 5,
    gesture: "spiralIn",
  },
  {
    id: "legilimens",
    incantation: "Legilimens",
    effect: "Mind-Reading Spell",
    type: "Charm",
    color: "#8fb8ff",
    description:
      "Opens the target's memories to the caster. The mind is not a book to be read at leisure.",
    difficulty: 5,
    gesture: "ess",
  },
  {
    id: "homenum-revelio",
    incantation: "Homenum Revelio",
    effect: "Human-Presence Revealing",
    type: "Charm",
    color: "#ffe6a8",
    description:
      "Reveals every human hidden nearby, invisible or otherwise. You feel it pass over you like a shadow.",
    difficulty: 4,
    gesture: "circle",
  },
  {
    id: "specialis-revelio",
    incantation: "Specialis Revelio",
    effect: "Revealing Charm",
    type: "Charm",
    color: "#ffd98f",
    description:
      "Exposes hidden enchantments and the true ingredients of a suspicious potion.",
    difficulty: 3,
    gesture: "crescent",
  },
  {
    id: "point-me",
    incantation: "Point Me",
    effect: "Four-Point Spell",
    type: "Charm",
    color: "#8fe0d0",
    description:
      "Balances the wand on the palm, where it spins to point unerringly north.",
    difficulty: 2,
    gesture: "circle",
  },
  {
    id: "scourgify",
    incantation: "Scourgify",
    effect: "Scouring Charm",
    type: "Charm",
    color: "#a8f0e0",
    description:
      "Scrubs a surface — or a mouth — thoroughly clean. Not gentle when used on a person.",
    difficulty: 1,
    gesture: "square",
  },
  {
    id: "tergeo",
    incantation: "Tergeo",
    effect: "Siphoning Charm",
    type: "Charm",
    color: "#bfe8f0",
    description: "Siphons liquid neatly off a surface, leaving it dry.",
    difficulty: 1,
    gesture: "arc",
  },
  {
    id: "ferula",
    incantation: "Ferula",
    effect: "Bandaging Spell",
    type: "Healing",
    color: "#f0e2c8",
    description: "Conjures bandages and a splint that wrap a wound of their own accord.",
    difficulty: 3,
    gesture: "helix",
  },
  {
    id: "episkey",
    incantation: "Episkey",
    effect: "Healing Charm",
    type: "Healing",
    color: "#ffb3c1",
    description:
      "Mends minor injuries — a broken nose clicks straight with a flash of heat, then cold.",
    difficulty: 3,
    gesture: "crescent",
  },
  {
    id: "anapneo",
    incantation: "Anapneo",
    effect: "Airway-Clearing Spell",
    type: "Healing",
    color: "#a8dff0",
    description: "Clears a blocked windpipe instantly. Slughorn's party trick.",
    difficulty: 2,
    gesture: "thrust",
  },
  {
    id: "vulnera-sanentur",
    incantation: "Vulnera Sanentur",
    effect: "Wound-Healing Song",
    type: "Healing",
    color: "#ffc9d4",
    description:
      "Sung rather than spoken, three times over, to close deep wounds and call the blood back.",
    difficulty: 5,
    gesture: "figureEight",
  },
  {
    id: "finite-incantatem",
    incantation: "Finite Incantatem",
    effect: "General Counter-Spell",
    type: "Counter-Spell",
    color: "#ffffff",
    description:
      "Ends spell effects in the area. The universal off switch, and every duelling instructor's favourite.",
    difficulty: 3,
    gesture: "cutThrough",
  },
  {
    id: "salvio-hexia",
    incantation: "Salvio Hexia",
    effect: "Hex-Deflection",
    type: "Charm",
    color: "#9ad8e8",
    description: "Wards a space against incoming hexes before they can land.",
    difficulty: 4,
    gesture: "triangle",
  },
  {
    id: "repello-muggletum",
    incantation: "Repello Muggletum",
    effect: "Muggle-Repelling Charm",
    type: "Charm",
    color: "#8fc8a8",
    description:
      "Makes Muggles suddenly remember an urgent appointment elsewhere. Hogwarts is wrapped in it.",
    difficulty: 4,
    gesture: "triangle",
  },
  {
    id: "riddikulus-obscuro",
    incantation: "Obscuro",
    effect: "Blindfolding Spell",
    type: "Charm",
    color: "#6b6b8a",
    description: "Conjures a blindfold over the target's eyes out of thin air.",
    difficulty: 2,
    gesture: "slashDown",
  },
  {
    id: "incarcerous",
    incantation: "Incarcerous",
    effect: "Binding Spell",
    type: "Charm",
    color: "#c8a878",
    description: "Ropes snake out of the air and lash the target tight.",
    difficulty: 3,
    gesture: "spiral",
  },
  {
    id: "relashio",
    incantation: "Relashio",
    effect: "Revulsion Jinx",
    type: "Jinx",
    color: "#ffb84d",
    description:
      "Forces the target to release whatever it is holding — chains, ropes, or a grip on your ankle.",
    difficulty: 3,
    gesture: "flick",
  },
  {
    id: "mobilicorpus",
    incantation: "Mobilicorpus",
    effect: "Body-Moving Spell",
    type: "Charm",
    color: "#b8c8e0",
    description:
      "Lifts an unconscious body upright and walks it along like a grim marionette.",
    difficulty: 3,
    gesture: "vee",
  },
  {
    id: "flagrate",
    incantation: "Flagrate",
    effect: "Fiery Marking",
    type: "Charm",
    color: "#ff6b35",
    description:
      "Draws burning lines in the air that hang there — for marking a door you'll need to find again.",
    difficulty: 2,
    gesture: "crescent",
  },
  {
    id: "portus",
    incantation: "Portus",
    effect: "Portkey Creation",
    type: "Charm",
    color: "#7fd8ff",
    description:
      "Turns an ordinary object into a Portkey that yanks its holder across the country by the navel.",
    difficulty: 5,
    gesture: "spiral",
  },
  {
    id: "prior-incantato",
    incantation: "Prior Incantato",
    effect: "Reverse Spell Effect",
    type: "Charm",
    color: "#d0c8f0",
    description:
      "Forces a wand to show a ghostly echo of the last spell it performed.",
    difficulty: 4,
    gesture: "spiralIn",
  },
  {
    id: "sectumsempra",
    incantation: "Sectumsempra",
    effect: "For Enemies",
    type: "Dark Arts",
    color: "#c81e3a",
    description:
      "Slashes the victim open as though by an invisible sword. Only its inventor knows the counter-curse.",
    difficulty: 5,
    gesture: "slashDown",
  },
  {
    id: "morsmordre",
    incantation: "Morsmordre",
    effect: "Dark Mark",
    type: "Dark Arts",
    color: "#3fd15c",
    description:
      "Casts a colossal green skull into the sky above a place where a life has been taken.",
    difficulty: 5,
    gesture: "bolt",
  },
  {
    id: "fiendfyre",
    incantation: "Fiendfyre",
    effect: "Cursed Fire",
    type: "Dark Arts",
    color: "#ff4500",
    description:
      "Fire that thinks. It takes the shape of beasts, consumes anything, and obeys almost no one.",
    difficulty: 5,
    gesture: "spiral",
  },
  {
    id: "imperio",
    incantation: "Imperio",
    effect: "The Imperius Curse",
    type: "Dark Arts",
    color: "#9b5cff",
    description:
      "Takes total control of another person, wrapping them in a warm, floating, obedient calm. Unforgivable.",
    difficulty: 5,
    gesture: "figureEight",
  },
  {
    id: "crucio",
    incantation: "Crucio",
    effect: "The Cruciatus Curse",
    type: "Dark Arts",
    color: "#e03a1f",
    description:
      "Inflicts unbearable pain. You need to mean it — righteous anger won't do. Unforgivable.",
    difficulty: 5,
    gesture: "zigzag",
  },
  {
    id: "avada-kedavra",
    incantation: "Avada Kedavra",
    effect: "The Killing Curse",
    type: "Dark Arts",
    color: "#54ff3f",
    description:
      "A rush of green light and a sound like something huge rushing past. There is no counter-curse, and no shield. Unforgivable.",
    difficulty: 5,
    gesture: "bolt",
  },

  /* ---------------------------------------------------------------- */
  /* Film-only — spoken on screen, never written in the novels         */
  /* ---------------------------------------------------------------- */

  {
    id: "arania-exumai",
    incantation: "Arania Exumai",
    effect: "Spider-Repelling Spell",
    type: "Charm",
    color: "#ffe066",
    description:
      "Blasts a wall of light through advancing spiders. Lockhart never manages it; Harry does, in the Forbidden Forest, with Aragog's children closing in.",
    difficulty: 3,
    gesture: "bolt",
    source: "Films",
  },
  {
    id: "everte-statum",
    incantation: "Everte Statum",
    effect: "Throwing Jinx",
    type: "Jinx",
    color: "#b892ff",
    description:
      "Hurls the target backwards off their feet. Draco opens the duelling club with it, and Harry lands hard.",
    difficulty: 2,
    gesture: "thrust",
    source: "Films",
  },
  {
    id: "lumos-maxima",
    incantation: "Lumos Maxima",
    effect: "Bright Light Charm",
    type: "Charm",
    color: "#fff8dd",
    description:
      "Lumos taken to its limit — a blinding ball of light rather than a wand tip's glow.",
    difficulty: 2,
    gesture: "star",
    source: "Films",
  },
  {
    id: "bombarda-maxima",
    incantation: "Bombarda Maxima",
    effect: "Greater Exploding Charm",
    type: "Charm",
    color: "#ff6a2a",
    description:
      "Removes not a door but the entire wall it was set in. Umbridge uses it on the Room of Requirement.",
    difficulty: 5,
    gesture: "bolt",
    source: "Films",
  },
  {
    id: "protego-maxima",
    incantation: "Protego Maxima",
    effect: "Great Shield Charm",
    type: "Charm",
    color: "#9fe3ff",
    description:
      "A shield strong enough to be laid over a castle. Cast over Hogwarts before the final battle, it burns where it is struck.",
    difficulty: 5,
    gesture: "arc",
    source: "Films",
  },
  {
    id: "fianto-duri",
    incantation: "Fianto Duri",
    effect: "Shield-Hardening Charm",
    type: "Charm",
    color: "#d4af37",
    description:
      "Hardens a protective enchantment into something with weight, so it holds under assault. Spoken in the same breath as Protego Maxima.",
    difficulty: 5,
    gesture: "triangle",
    source: "Films",
  },
  {
    id: "repello-inimicum",
    incantation: "Repello Inimicum",
    effect: "Enemy-Repelling Charm",
    type: "Charm",
    color: "#7fd8c0",
    description:
      "Anything hostile that walks into the barrier is turned to dust. The third of the enchantments raised over Hogwarts.",
    difficulty: 5,
    gesture: "circle",
    source: "Films",
  },

  /* ---------------------------------------------------------------- */
  /* Game-only — invented for the video games                          */
  /* ---------------------------------------------------------------- */

  {
    id: "flipendo",
    incantation: "Flipendo",
    effect: "Knockback Jinx",
    type: "Jinx",
    color: "#6fd3ff",
    description:
      "Knocks a target backwards, or flips a crate onto its side. Anyone who grew up with the games cast this a thousand times.",
    difficulty: 1,
    gesture: "flick",
    source: "Games",
  },
  {
    id: "skurge",
    incantation: "Skurge",
    effect: "Scouring Charm",
    type: "Charm",
    color: "#b6f0d8",
    description:
      "Scrubs away ectoplasm — the residue a ghost leaves behind. Of no use whatsoever on anything living.",
    difficulty: 2,
    gesture: "cutThrough",
    source: "Games",
  },
  {
    id: "spongify",
    incantation: "Spongify",
    effect: "Softening Charm",
    type: "Charm",
    color: "#ffb3d9",
    description:
      "Turns a hard surface soft and springy, which makes a stone floor something you can safely fall onto.",
    difficulty: 2,
    gesture: "arc",
    source: "Games",
  },
  {
    id: "verdimillious",
    incantation: "Verdimillious",
    effect: "Green Sparks",
    type: "Charm",
    color: "#7fe05a",
    description:
      "Throws out green sparks that reveal hidden magic and hurt anything dark they touch.",
    difficulty: 2,
    gesture: "star",
    source: "Games",
  },
  {
    id: "herbivicus",
    incantation: "Herbivicus",
    effect: "Herbivicus Charm",
    type: "Charm",
    color: "#6fc46f",
    description:
      "Rushes a plant through a season of growth in seconds — bud to flower while you watch.",
    difficulty: 2,
    gesture: "spiral",
    source: "Games",
  },
  {
    id: "ventus",
    incantation: "Ventus",
    effect: "Wind Spell",
    type: "Charm",
    color: "#cfe8f5",
    description:
      "Drives a jet of wind from the wand tip, strong enough to push back what is coming at you.",
    difficulty: 2,
    gesture: "helix",
    source: "Games",
  },
  {
    id: "titillando",
    incantation: "Titillando",
    effect: "Tickling Jinx",
    type: "Jinx",
    color: "#ffd1e8",
    description:
      "Sets the target squirming and helpless with laughter — a gentler cousin of Rictusempra.",
    difficulty: 1,
    gesture: "zigzag",
    source: "Games",
  },
];

export const SPELL_TYPES: SpellType[] = [
  "Charm",
  "Curse",
  "Jinx",
  "Hex",
  "Transfiguration",
  "Counter-Spell",
  "Healing",
  "Dark Arts",
];

/** Human-readable name for each wand movement, shown in the practice overlay. */
export const GESTURE_LABELS: Record<string, string> = {
  flick: "Sharp diagonal flick",
  thrust: "Straight thrust forward",
  swishFlick: "Swish, and flick",
  zigzag: "Rapid zig-zag",
  bolt: "Jagged bolt",
  vee: "Down into a V",
  peak: "Up over a peak",
  triangle: "Closed triangle",
  square: "Closed square",
  hook: "Up and hook back",
  circle: "Full clockwise circle",
  spiral: "Spiral outward",
  spiralIn: "Spiral inward",
  figureEight: "Figure of eight",
  wave: "Rolling wave",
  arc: "Sweeping arc",
  ess: "Serpentine S",
  helix: "Tight helix",
  pigtail: "Draw and curl",
  star: "Five-pointed star",
  crescent: "Crescent sweep",
  slashDown: "Downward slash",
  cutThrough: "Cut across and back",
  tapTap: "Across, jab, across",
};
