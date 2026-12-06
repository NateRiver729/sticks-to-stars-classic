/** One colour for each era, running warm to cool like a rainbow as the eras climb, used across the tech tree, quest book and goals so an era always looks the same. */
export const ERA_COLOR = [
  "#f0735a", // Survival: embers
  "#f39a4a", // Settlement: fired clay
  "#e8bf4a", // Metal: bronze
  "#d4d65c", // Industry: brass and steam
  "#a8d65a", // Petroleum: oil-lamp green
  "#4fd6a0", // Electric: arc green
  "#46c8e6", // Information: screen cyan
  "#6f9cff", // Orbital: sky blue
  "#b48cff", // Interplanetary: far violet
];
export const eraColor = (era: number) => ERA_COLOR[Math.max(0, Math.min(ERA_COLOR.length - 1, era))];
