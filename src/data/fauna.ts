// v0.67–v0.68: the animals of each real starting place. `meat` scales what a hunter brings home, by the
// usable meat of the grazer against a red deer (~60 kg): a bison gives far more, a gazelle far less;
// hunters also take more small game where the big game is scarce, so the spread is softened.
export interface Fauna { grazer: string; grazerName: string; small: string; meat: number }
export const FAUNA: Record<string, Fauna> = {
  thames: { grazer: "deer", grazerName: "red deer", small: "hare", meat: 1 },
  aegean: { grazer: "goat", grazerName: "wild goat", small: "hare", meat: 1 },
  nile: { grazer: "gazelle", grazerName: "dorcas gazelle", small: "hare", meat: 0.8 },
  rift: { grazer: "zebra", grazerName: "zebra", small: "hare", meat: 1.15 },
  amazon: { grazer: "capybara", grazerName: "capybara", small: "agouti", meat: 0.9 },
  plains: { grazer: "bison", grazerName: "bison", small: "prairiedog", meat: 1.3 },
  kyoto: { grazer: "sika", grazerName: "sika deer", small: "hare", meat: 0.95 },
  andes: { grazer: "vicuna", grazerName: "vicuña", small: "viscacha", meat: 0.85 },
  outback: { grazer: "kangaroo", grazerName: "red kangaroo", small: "hare", meat: 1 },
  taiga: { grazer: "reindeer", grazerName: "reindeer", small: "snowhare", meat: 1.15 },
};
export const faunaOf = (loc?: string) => FAUNA[loc ?? ""] ?? FAUNA.thames;

/** v0.70: the wild food plant of each place, which stands in for the berry bush */
export interface Flora { name: string; form: "bush" | "palm" | "tuber" | "low"; fruit: string; note: string }
export const FLORA: Record<string, Flora> = {
  thames: { name: "Bramble", form: "bush", fruit: "#2a1830", note: "blackberries in late summer, hazelnuts nearby" },
  aegean: { name: "Wild fig", form: "bush", fruit: "#6a3a5a", note: "figs twice a year, wild olives in autumn" },
  nile: { name: "Date palm", form: "palm", fruit: "#9a5a1a", note: "dates ripen at the end of summer" },
  rift: { name: "Sycamore fig", form: "bush", fruit: "#c08a3a", note: "fruits on and off all year" },
  amazon: { name: "Açaí palm", form: "palm", fruit: "#3a1a4a", note: "berries in the dry season" },
  plains: { name: "Chokecherry", form: "bush", fruit: "#4a0a1a", note: "dried and pounded into pemmican" },
  kyoto: { name: "Wild raspberry", form: "bush", fruit: "#e04a2a", note: "berries in early summer" },
  andes: { name: "Wild potato", form: "tuber", fruit: "#c9a46a", note: "tubers dug after the rains" },
  outback: { name: "Bush tomato", form: "low", fruit: "#d0a020", note: "small dried fruit, best after rain" },
  taiga: { name: "Lingonberry", form: "low", fruit: "#c8202a", note: "berries keep through the winter under snow" },
};
export const floraOf = (loc?: string) => FLORA[loc ?? ""] ?? FLORA.thames;

/** v0.122: the nut trees of each place, gathered in autumn and stored for the winter */
export interface NutTree { name: string; nut: string; shell: string; note: string }
export const NUTS: Record<string, NutTree> = {
  thames: { name: "Hazel", nut: "hazelnuts", shell: "#a0703a", note: "hazelnuts in September and October, roasted by the thousand by Mesolithic foragers" },
  aegean: { name: "Wild almond", nut: "almonds", shell: "#c09a6a", note: "wild almonds and pistachios (Franchthi Cave, 11,000 years ago); the bitter ones need leaching" },
  nile: { name: "Doum palm", nut: "doum nuts", shell: "#8a5a2a", note: "doum palm fruit and nuts, found in Predynastic graves" },
  rift: { name: "Marula", nut: "marula kernels", shell: "#c8b070", note: "marula fruit and kernels, eaten in East Africa for at least 10,000 years" },
  amazon: { name: "Brazil nut", nut: "Brazil nuts", shell: "#6a4a2a", note: "Brazil nuts fall in their hard pods in the wet season" },
  plains: { name: "Black walnut", nut: "walnuts", shell: "#5a4028", note: "black walnuts and hickory nuts in the river woods" },
  kyoto: { name: "Chestnut", nut: "chestnuts", shell: "#8a4a2a", note: "chestnuts and horse chestnuts, stored in Jōmon pits for the winter" },
  andes: { name: "Andean walnut", nut: "walnuts", shell: "#6a4a2e", note: "the Andean walnut (nogal) of the valley forests" },
  outback: { name: "Wattle", nut: "wattle seed", shell: "#a08040", note: "wattle seed, roasted and ground into flour, eaten across Australia" },
  taiga: { name: "Siberian pine", nut: "pine nuts", shell: "#7a5a3a", note: "Siberian pine nuts in August and September, cached against the winter" },
};
export const nutsOf = (loc?: string) => NUTS[loc ?? ""] ?? NUTS.thames;

/** v0.71: which trees grow at each place, as cumulative shares (the rest is the last kind) */
export const TREES: Record<string, [string, number][]> = {
  thames: [["pine", 0.3], ["birch", 0.42], ["oak", 1]],
  aegean: [["olive", 0.4], ["cypress", 0.6], ["pine", 0.8], ["oak", 1]],
  nile: [["palm", 0.7], ["acacia", 1]],
  rift: [["acacia", 0.6], ["oak", 1]],
  amazon: [["jungle", 0.75], ["palm", 1]],
  plains: [["pine", 0.2], ["birch", 0.3], ["oak", 1]],
  kyoto: [["pine", 0.35], ["cypress", 0.65], ["oak", 1]],
  andes: [["cypress", 0.4], ["oak", 1]],
  outback: [["eucalyptus", 0.6], ["acacia", 1]],
  taiga: [["larch", 0.6], ["pine", 0.85], ["birch", 1]],
};
export const treesOf = (loc?: string) => TREES[loc ?? ""] ?? TREES.thames;

/** v0.76: how people at each place build their first houses */
export const HUTS: Record<string, { style: string; name: string }> = {
  thames: { style: "roundhouse", name: "wattle-and-daub roundhouse" }, aegean: { style: "stone", name: "stone-walled hut" },
  nile: { style: "mudflat", name: "flat-roofed mud house" }, rift: { style: "dome", name: "domed grass hut" },
  amazon: { style: "stilt", name: "palm-thatch house on stilts" }, plains: { style: "tipi", name: "hide tipi" },
  kyoto: { style: "pit", name: "pit dwelling (tateana)" }, andes: { style: "stone", name: "stone house thatched with ichu grass" },
  outback: { style: "gunyah", name: "bark gunyah" }, taiga: { style: "chum", name: "bark-and-hide chum" },
};
export const hutOf = (loc?: string) => HUTS[loc ?? ""] ?? HUTS.thames;

/** v0.78: the herd animals first tamed near each place. `milk` scales a herder's milk against cattle; llamas and
 * alpacas were never milked, so Andean herders bring in wool instead. Where nothing was tamed (bison, kangaroos and
 * capybaras never were) the pasture stays empty until animals come by trade (Crops and herds from afar). Sakha mare's
 * milk: about 1,000 L a mare a season against 2,000–3,000 L for a pre-modern cow (Zeder 2008; Gregory 1996). */
export interface Herd { animal: string; name: string; milk: number; wool?: number; note: string }
export const HERDS: Record<string, Herd> = {
  aegean: { animal: "sheep", name: "sheep and goats", milk: 1, note: "tamed in the Zagros hills 11,000 years ago, in Greece by 8,500" },
  thames: { animal: "cattle", name: "cattle", milk: 1, note: "aurochs tamed in the Near East, brought to Britain by the first farmers" },
  nile: { animal: "cattle", name: "cattle", milk: 1, note: "herded on the green Sahara before the Nile was farmed" },
  rift: { animal: "zebu", name: "zebu cattle", milk: 0.85, note: "humped cattle that shrug off heat and ticks" },
  taiga: { animal: "horse", name: "Yakut horses", milk: 0.5, note: "shaggy horses that dig through snow for grass; their milk becomes kumis" },
  andes: { animal: "llama", name: "llamas and alpacas", milk: 0, wool: 0.03, note: "never milked: kept for wool, meat, dung and to carry loads" },
};
export const CATTLE: Herd = { animal: "cattle", name: "cattle", milk: 1, note: "brought by trade" };
/** The herd on this place's pastures, or none until animals come from elsewhere. */
export const herdOf = (loc: string | undefined, traded: boolean): Herd | undefined => HERDS[loc ?? ""] ?? (traded ? CATTLE : undefined);
