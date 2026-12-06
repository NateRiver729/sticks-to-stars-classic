// What the colony knows of the sky. You start blind: the Sun, the Moon and the stars are all anyone has.
// The planets are wandering lights until someone watches the sky, the map of the solar system only makes
// sense once astronomy puts the Sun in the middle, and the far worlds wait for better telescopes, in the
// order they were really found.
import type { Game } from "./game";

/** the technology that reveals each body (none: always known) and the year it was really found */
export const FOUND_BY: Record<string, { tech?: string; year: string; how: string }> = {
  sun: { year: "always", how: "It rises every morning." },
  earth: { year: "always", how: "Home." },
  moon: { year: "always", how: "It crosses the night sky every month." },
  mercury: { tech: "sky_watching", year: "prehistory", how: "A wandering light low in the twilight." },
  venus: { tech: "sky_watching", year: "prehistory", how: "The morning and evening star." },
  mars: { tech: "sky_watching", year: "prehistory", how: "The red wanderer." },
  jupiter: { tech: "sky_watching", year: "prehistory", how: "A bright, slow wanderer." },
  saturn: { tech: "sky_watching", year: "prehistory", how: "The slowest wanderer the eye can see." },
  halley: { tech: "astronomy", year: "1705 (Halley)", how: "The same comet, coming back every 76 years." },
  io: { tech: "lenses", year: "1610 (Galileo)", how: "Four little stars that follow Jupiter." },
  europa: { tech: "lenses", year: "1610 (Galileo)", how: "Four little stars that follow Jupiter." },
  ganymede: { tech: "lenses", year: "1610 (Galileo)", how: "Four little stars that follow Jupiter." },
  callisto: { tech: "lenses", year: "1610 (Galileo)", how: "Four little stars that follow Jupiter." },
  titan: { tech: "lenses", year: "1655 (Huygens)", how: "A moon of Saturn, seen with a long telescope." },
  uranus: { tech: "reflecting_telescope", year: "1781 (Herschel)", how: "A 'star' that showed a disc and moved." },
  titania: { tech: "reflecting_telescope", year: "1787 (Herschel)", how: "A faint moon of the new planet." },
  enceladus: { tech: "reflecting_telescope", year: "1789 (Herschel)", how: "A small, bright moon of Saturn." },
  ceres: { tech: "great_refractors", year: "1801 (Piazzi)", how: "A tiny world in the gap between Mars and Jupiter." },
  vesta: { tech: "great_refractors", year: "1807 (Olbers)", how: "Another small world in the gap." },
  psyche: { tech: "great_refractors", year: "1852 (de Gasparis)", how: "A metal-rich world in the belt." },
  neptune: { tech: "great_refractors", year: "1846 (Le Verrier, Galle)", how: "Found by mathematics first: something was pulling Uranus." },
  triton: { tech: "great_refractors", year: "1846 (Lassell)", how: "Neptune's big moon, going the wrong way round." },
  phobos: { tech: "great_refractors", year: "1877 (Hall)", how: "A tiny moon hugging Mars." },
  deimos: { tech: "great_refractors", year: "1877 (Hall)", how: "A tiny moon hugging Mars." },
  pluto: { tech: "astrophotography", year: "1930 (Tombaugh)", how: "A dot that moved between two photographs." },
  charon: { tech: "astrophotography", year: "1978 (Christy)", how: "A bump on Pluto's photograph." },
};

export const knownBody = (g: Game, id: string) => { const f = FOUND_BY[id]; return !f || !f.tech || g.has(f.tech); };
/** the solar system map makes sense only once the Sun is in the middle */
export const SKY_MAP_TECH = "astronomy";
export const skyMapOpen = (g: Game) => g.has(SKY_MAP_TECH);
export const bodiesKnown = (g: Game) => Object.keys(FOUND_BY).filter((id) => knownBody(g, id)).length;
