// v0.79: what each place writes on. Scribes at the library copy what is known onto the local medium; scholars
// with texts to read learn faster. Every medium decays at its own rate (`life`, game days, compressed from the real millennia to decades): fired clay lasts for ever, papyrus in
// a dry tomb for millennia but in damp air for decades, birch bark and hide less. Sources: Robinson, The Story of
// Writing (2007); Urton, Signs of the Inka Khipu (2003); Yanin, birch-bark letters of Novgorod (1953 on);
// Tsien, Written on Bamboo and Silk (2004); Mallery, Picture-Writing of the American Indians (1893, winter counts).
import type { Amounts } from "./types";

export interface Medium { name: string; uses: Amounts; life: number; note: string }
export const MEDIA: Record<string, Medium> = {
  aegean: { name: "clay tablets", uses: { clay: 0.2 }, life: 3000, note: "Linear B was scratched into wet clay; the palace fire at Pylos baked the tablets and kept them for 3,200 years" },
  nile: { name: "papyrus", uses: { fiber: 0.12 }, life: 600, note: "sedge pith laid in two crossed layers and beaten into sheets; in dry Egypt it survives thousands of years" },
  thames: { name: "wax tablets", uses: { wood: 0.06, fiber: 0.04 }, life: 90, note: "beeswax in a wooden frame, written with a stylus and smoothed to use again (the Vindolanda letters were ink on thin wood)" },
  rift: { name: "parchment", uses: { hides: 0.08 }, life: 500, note: "goatskin scraped and stretched thin; the Garima Gospels on it are 1,500 years old" },
  kyoto: { name: "bamboo slips", uses: { wood: 0.1 }, life: 400, note: "narrow strips tied in rolls with cord, the books of early China" },
  andes: { name: "khipu", uses: { fiber: 0.1 }, life: 250, note: "knotted cords, not writing: the place, kind and turn of each knot keep counts, tribute and calendars" },
  taiga: { name: "birch bark", uses: { wood: 0.07 }, life: 200, note: "scratched with a bone stylus, like the thousand letters dug up in Novgorod" },
  plains: { name: "painted hides", uses: { hides: 0.06 }, life: 250, note: "a winter count: one picture for each year, painted on a bison robe" },
  amazon: { name: "bark cloth", uses: { fiber: 0.1 }, life: 40, note: "beaten inner bark, painted; it rots fast in the wet heat" },
  outback: { name: "message sticks", uses: { wood: 0.05 }, life: 120, note: "carved marks on a stick that a messenger carries and explains" },
};
/** Paper: rags, bark and hemp beaten to pulp and laid on a screen (Cai Lun, 105 AD). Cheap, light and good everywhere. */
export const PAPER: Medium = { name: "paper", uses: { fiber: 0.05 }, life: 500, note: "rag pulp laid on a screen and dried: cheap enough for everything" };
export const mediumOf = (loc: string | undefined, paper: boolean) => (paper ? PAPER : MEDIA[loc ?? ""] ?? MEDIA.thames);
/** Texts each scholar needs on the shelf to work at the full bonus. */
export const TEXTS_PER_SCHOLAR = 20;
/** Scholars with a full shelf learn this much faster. */
export const TEXT_BONUS = 0.4;
