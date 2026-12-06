// v0.161: the wild food plants a forager can know. Foraging is knowledge: a stranger starves in a country that feeds
// the people who grew up in it. Each plant a colony knows (and can prepare) adds its share to what foragers bring
// home. The common ones are taught by the elders (Foraging lore); the rest come in as samples foragers carry back,
// which a naturalist works out. Some need preparing before they are food at all: acorns leached of tannin, grass
// seed ground, roots and greens cooked.
//
// Shares are the extra food a forager finds once the plant is known, as a fraction of a forager's base take; about
// two thirds in all, in line with the gap between a naive and an expert forager measured among Hadza and !Kung
// children and adults (Blurton Jones and Marlowe, Human Nature 2002; Crittenden, Hadza foraging, 2016).

export interface WildPlant {
  id: string;
  name: string;
  latin: string;
  /** what it gives */
  part: "berries" | "nuts" | "roots" | "greens" | "seeds" | "fungi";
  /** extra share of a forager's take once known and prepared */
  share: number;
  /** a tech needed before it is worth eating (preparation), if any */
  needs?: string;
  /** taught by the elders with Foraging lore, rather than found as a sample */
  lore?: boolean;
  facts: string;
}

export const PLANTS: WildPlant[] = [
  { id: "bramble", name: "Blackberries", latin: "Rubus fruticosus", part: "berries", share: 0.05, lore: true, facts: "Eaten raw in late summer; seeds turn up in Mesolithic hearths across Europe." },
  { id: "hazel", name: "Hazelnuts", latin: "Corylus avellana", part: "nuts", share: 0.06, lore: true, facts: "Roasted by the hundred thousand at Staosnaig on Colonsay, about 7000 BC (Mithen et al. 2001): fat, protein and they keep all winter." },
  { id: "allium", name: "Wild garlic and onions", latin: "Allium ursinum", part: "greens", share: 0.03, lore: true, facts: "The first green leaves of spring, when stores run low." },
  { id: "typha", name: "Bulrush roots", latin: "Typha latifolia", part: "roots", share: 0.05, lore: true, needs: "cooking", facts: "The starchy rhizomes are roasted or pounded to flour; starch grains on 30,000-year-old grinding stones in Italy and Russia (Revedin et al., PNAS 2010)." },
  { id: "nettle", name: "Nettles", latin: "Urtica dioica", part: "greens", share: 0.03, lore: true, needs: "cooking", facts: "Boiled or wilted, the sting is gone: rich in protein and iron." },
  { id: "acorn", name: "Acorns", latin: "Quercus spp.", part: "nuts", share: 0.08, needs: "plant_lore", facts: "Too bitter with tannin to eat until shelled, ground and leached in running water; then a staple, as for the peoples of California." },
  { id: "einkorn", name: "Wild einkorn and barley", latin: "Triticum boeoticum, Hordeum spontaneum", part: "seeds", share: 0.07, needs: "seed_grinding", facts: "Gathered by the tonne in stands in the Fertile Crescent; at Ohalo II (23,000 years ago) ground on a basalt slab." },
  { id: "tigernut", name: "Tiger nut sedge", latin: "Cyperus esculentus", part: "roots", share: 0.05, needs: "digging_sticks", facts: "Sweet, oily tubers dug from damp ground; perhaps a mainstay of Paranthropus (Macho, PLoS ONE 2014)." },
  { id: "trapa", name: "Water chestnuts", latin: "Trapa natans", part: "nuts", share: 0.04, needs: "cooking", facts: "Spiny floating nuts gathered from still water and roasted; heaps of shells at Mesolithic lake sites." },
  { id: "pine", name: "Pine nuts", latin: "Pinus pinea, P. sibirica", part: "nuts", share: 0.04, facts: "Cones dried by the fire until they open." },
  { id: "rosehip", name: "Rose hips", latin: "Rosa canina", part: "berries", share: 0.03, facts: "Picked after the frost; more vitamin C than oranges." },
  { id: "sloe", name: "Sloes and wild cherries", latin: "Prunus spinosa, P. avium", part: "berries", share: 0.03, facts: "Sour until frosted; stones are common in Neolithic pits." },
  { id: "chenopod", name: "Fat hen", latin: "Chenopodium album", part: "seeds", share: 0.04, needs: "seed_grinding", facts: "Tiny seeds in great numbers; found in the stomach of the Tollund Man." },
  { id: "vetch", name: "Wild peas and vetches", latin: "Vicia, Lathyrus spp.", part: "seeds", share: 0.03, needs: "cooking", facts: "Pulses that must be cooked to be safe; gathered long before lentils were sown." },
  { id: "bolete", name: "Penny buns", latin: "Boletus edulis", part: "fungi", share: 0.03, facts: "Worth knowing exactly: the deadly ones look much like the good ones." },
];
export const PLANT: Record<string, WildPlant> = Object.fromEntries(PLANTS.map((p) => [p.id, p]));
/** sample keys for plants carry this prefix, beside mineral ids */
export const PLANT_SAMPLE = "p:";
