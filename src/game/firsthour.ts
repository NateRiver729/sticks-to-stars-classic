// 2026-12-09 restart, plan item #9: quest chapter 1, "The first hour".
//
// Eight main quests in order, from the first armful of sticks to the first hut, and six side quests that can be
// done in any order once they open. Every quest measures something people really did (counted in game.s.feats by
// the world) and pays XP only. The chapter ends with the hut.
import type { QuestCtx, QuestDef } from "./questbook";

const made = (r: string) => (c: QuestCtx) => c.g.s.made?.[r] ?? 0;
const feat = (k: string) => (c: QuestCtx) => c.g.s.feats?.[k] ?? 0;
type Q = Omit<QuestDef, "chapter" | "group" | "req"> & { req?: string[] };
const main = (q: Q): QuestDef => ({ chapter: 0, group: "The first hour", req: [], ...q });
const side = (q: Q): QuestDef => ({ chapter: 0, group: "Side quests", side: true, req: [], ...q });

export const CHAPTER1 = { id: "first", title: "The first hour", sub: "One person with nothing, to a hut by the fire" };
export const MAIN_LINE = ["h:armful", "h:stones", "h:fire", "h:night", "h:leaves", "h:leanto", "h:third", "h:hut"];

export const FIRST_HOUR: QuestDef[] = [
  main({ id: "h:armful", icon: "🪵", title: "First armful home", task: "Bring home 20 sticks", goal: 20, measure: made("sticks"), xp: 30, act: "node:deadwood",
    desc: "Click fallen branches on the map. Your person walks out, picks up an armful of about 20 sticks (8 kg) and carries it back to the pile.",
    why: "Every fire, roof and tool starts as an armful of sticks." }),
  main({ id: "h:stones", icon: "🪨", req: ["h:armful"], title: "First stones", task: "Bring home 3 stones", goal: 3, measure: made("stones"), xp: 30, act: "node:rock",
    desc: "Click loose stones. Three fist-sized stones are about all one person carries at once.",
    why: "A ring of stones keeps a fire from spreading and holds its heat." }),
  main({ id: "h:fire", icon: "🔥", req: ["h:stones"], title: "A campfire lit", task: "Light the campfire", goal: 1, measure: feat("fireLit"), xp: 60, act: "fire",
    desc: "Gather 30 sticks for the idea of fire, then place the campfire by the pile. Someone free lays it and spins the hand drill until it catches.",
    why: "Light after dark, warmth through the night, and the idea of a roof beside it." }),
  main({ id: "h:night", icon: "🌙", req: ["h:fire"], title: "A night by the fire", task: "Keep the fire through a night", goal: 1, measure: feat("fireNights"), xp: 60, act: "fire",
    desc: "Keep sticks on the pile so the fire burns till morning. The first person to bed puts on the night's wood.",
    why: "Nobody wakes stiff, and keeping embers alive becomes an idea." }),
  main({ id: "h:leaves", icon: "🍂", req: ["h:night"], title: "Leaves for a lean-to", task: "Bring home 40 leaves", goal: 40, measure: made("leaves"), xp: 40, act: "node:litter",
    desc: "Leaf litter lies thick under trees. Ten armfuls of leaves come home per trip.",
    why: "Piled on branches, leaves keep out wind and rain." }),
  main({ id: "h:leanto", icon: "⛺", req: ["h:leaves"], title: "The lean-to", task: "Build a lean-to", goal: 1, measure: feat("built:leanto"), xp: 80, act: "build:leanto",
    desc: "60 sticks and 40 leaves, placed close to the fire. Whoever is free builds it, about 3 hours of work.",
    why: "Two people sleep dry and 4 °C warmer, and the idea of a hut comes next." }),
  main({ id: "h:third", icon: "🧑‍🤝‍🧑", req: ["h:leanto"], title: "A third person", task: "Have 3 people", goal: 3, measure: (c) => c.g.population, xp: 60, act: "level",
    desc: "Everything people do earns XP. At every level someone new walks in from the land you have seen.",
    why: "A hut takes three people to raise." }),
  main({ id: "h:hut", icon: "🛖", req: ["h:third"], title: "The hut", task: "Build a hut", goal: 1, measure: feat("built:hut"), xp: 150, act: "build:hut",
    desc: "150 sticks, 20 stones and 120 leaves near the fire. About 12 hours of work; three people build it in four.",
    why: "The end of the first hour: a fire, a roof for four, and the camp is home." }),
  // ---- side quests, in any order ----
  side({ id: "h:km", icon: "🧭", req: ["h:armful"], title: "A kilometre there and back", task: "Gather 500 m from the pile", goal: 500, measure: feat("farthest"), xp: 50, act: "far",
    desc: "Send someone for a load at least 500 m from the pile: a kilometre's walk there and back, at true scale.",
    why: "Close supplies run out. Knowing the land further out pays later." }),
  side({ id: "h:leaves100", icon: "🍁", req: ["h:leaves"], title: "A hundred leaves", task: "Bring home 100 leaves", goal: 100, measure: made("leaves"), xp: 40, act: "node:litter",
    desc: "Keep leaves coming: lean-tos, huts and beds all take them.",
    why: "Brings the idea of leaf bedding: 3 °C warmer under a roof." }),
  side({ id: "h:foul", icon: "🌧️", req: ["h:fire"], title: "Fire against the weather", task: "Light the fire in rain, snow or wind", goal: 1, measure: feat("foulLight"), xp: 60, act: "fire",
    desc: "Get the hand drill to catch while it rains, snows or blows over 6 m/s. Most tries fail; keep at it.",
    why: "Weather puts fires out. Getting one going again is what keeps people warm." }),
  side({ id: "h:water", icon: "🌊", req: ["h:armful"], title: "Water's edge", task: "See a river, lake or sea", goal: 1, measure: feat("sawWater"), xp: 30, act: "far",
    desc: "Walk far enough to see open water. The real rivers and coasts are on the map where they are on Earth.",
    why: "Water is the next era's first need." }),
  side({ id: "h:storm", icon: "⛈️", req: ["h:leanto"], title: "Dry through a storm", task: "Sleep under a roof in rain or snow", goal: 1, measure: feat("dryStorm"), xp: 60,
    desc: "A night of rain, storm or snow with someone asleep under a roof.",
    why: "In the open they'd wake soaked, stiff and tired." }),
  side({ id: "h:roofs", icon: "🏘️", req: ["h:leanto"], title: "Everyone under a roof", task: "Roofs for everyone (2 or more people)", goal: 1, measure: (c) => (c.g.population >= 2 && (c.roofs ?? 0) >= c.g.population ? 1 : 0), xp: 60, act: "build:leanto",
    desc: "Build lean-tos and huts until nobody sleeps out.",
    why: "No one wakes stiff or wet, whatever the night brings." }),
];

/** where each quest sits on the chapter's page: the main line climbs from the first armful (bottom left) to the hut
 *  (top right), so the open quest's label never hides the next one; side quests hang below and above it */
export const FIRST_AT: Record<string, { x: number; y: number }> = {
  "h:armful": { x: 0.3, y: 8.0 }, "h:stones": { x: 2.7, y: 6.9 }, "h:fire": { x: 5.1, y: 5.8 }, "h:night": { x: 7.5, y: 4.7 },
  "h:leaves": { x: 9.9, y: 3.6 }, "h:leanto": { x: 12.3, y: 2.5 }, "h:third": { x: 14.7, y: 1.4 }, "h:hut": { x: 17.1, y: 0.3 },
  "h:km": { x: 2.7, y: 9.2 }, "h:water": { x: 1.5, y: 4.8 }, "h:foul": { x: 6.3, y: 8.2 },
  "h:leaves100": { x: 11.1, y: 5.9 }, "h:storm": { x: 13.5, y: 4.8 }, "h:roofs": { x: 15.9, y: 3.7 },
};
