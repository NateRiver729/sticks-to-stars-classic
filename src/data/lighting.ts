// v0.94: street lights. Lamps stand along the made roads (gravel, paved, asphalt, concrete and the stone and
// steel bridges) about every 40 m, which is how far apart nineteenth-century lamplighters' posts stood.
// Each age lit them differently:
// - Gas: Pall Mall, London, 1807. A flat-flame burner took about 5 cubic feet (0.14 m³) of coal gas an hour for
//   12–16 candlepower; coal gas weighs about 0.5 kg/m³ (Williams, A History of Light and Lighting, 1999).
// - Incandescent electric: tungsten filament lamps on the street from the 1900s, about 100 W for 1,200 lumens.
// - Low-pressure sodium: Philips, 1932. Monochrome orange at 589 nm, the most lumens per watt of any lamp for
//   decades (about 150 lm/W against 12 for tungsten).
// - LED: white LEDs from blue gallium nitride chips (Nakamura, 1993) plus a phosphor; 100+ lm/W in any colour.
export interface Lamp { id: string; name: string; requires: string; /** kg of gas an hour */ gasKgH?: number; /** watts */ watts?: number; lumens: number; glow: [number, number, number]; note: string }
export const LAMPS: Lamp[] = [
  { id: "gas", name: "Gas lamp", requires: "gas_lighting", gasKgH: 0.07, lumens: 180, glow: [255, 186, 92], note: "A flat flame of coal gas in a glass lantern on an iron post, lit at dusk by a lamplighter." },
  { id: "tungsten", name: "Electric lamp", requires: "incandescent_lamp", watts: 100, lumens: 1200, glow: [255, 214, 160], note: "A tungsten filament bulb under a shade on a bracket arm." },
  { id: "sodium", name: "Sodium lamp", requires: "sodium_lamps", watts: 90, lumens: 13500, glow: [255, 150, 44], note: "Sodium vapour glowing orange at 589 nm: colourless streets, but ten times the light of a filament for the power." },
  { id: "led", name: "LED lamp", requires: "led_lighting", watts: 60, lumens: 7800, glow: [228, 238, 255], note: "Blue gallium nitride chips under a yellow phosphor: white light at over a hundred lumens a watt." },
];
/** the best street lamp known */
export function lampFor(has: (t: string) => boolean) { let best: Lamp | undefined; for (const l of LAMPS) if (has(l.requires)) best = l; return best; }
/** road kinds that get lamps (made roads and fixed bridges, not footpaths, rails or canals) */
export const LIT_ROADS = new Set(["gravel", "paved", "asphalt", "concrete", "bridge_stone", "bridge_steel"]);
/** one lamp every few tiles along a road (a steady pattern, so they stand still) */
export const lampAt = (x: number, y: number) => ((x * 7 + y * 13) % 4 + 4) % 4 === 0;
