// v0.140: a banner when the season turns, saying what it brings here: the wild food, the runs and the herds
import { MIGRATION, RUNS } from "../science/migration";
import { MONTHS, type Moment } from "../core/calendar";

const when = (doy: number) => { let d = doy; const lens = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let m = 0; while (m < 11 && d >= lens[m]) { d -= lens[m]; m++; } return `${d + 1} ${MONTHS[m]}`; };

/** what this season brings at this place, in a line: the next run or herd within the season, then the wild food */
export function seasonNote(env: Pick<Moment, "season" | "seasonName" | "dayOfYear">, loc: string | undefined, has: (t: string) => boolean): string {
  const ahead = (start: number) => { const d = (start - env.dayOfYear + 365) % 365; return d < 95; };
  const run = RUNS[loc ?? ""], herd = MIGRATION[loc ?? ""];
  const extra: string[] = [];
  if (run && ahead(run.start)) extra.push(`The ${run.fish} run from ${when(run.start)}.`);
  const w = herd?.windows.find((x) => ahead(x.start));
  if (herd && w) extra.push(`${herd.plural[0].toUpperCase()}${herd.plural.slice(1)} pass about ${when(w.start)}.`);
  const name = env.seasonName.toLowerCase();
  const base = name.includes("wet") ? "Rains: the land greens and the rivers rise."
    : name.includes("dry") ? "Dry season: the grass browns and game gathers at the water."
    : env.season === 0 ? `Bushes flower and the fish bite.${has("honey_hunting") ? " The bees wake." : ""}`
    : env.season === 1 ? `Long days, berries ripening.${has("honey_hunting") ? " Honey in the wild nests." : ""}`
    : env.season === 2 ? "Berries at their best, nuts ripe under the trees, game fat for winter."
    : "The wild gives little: live off what's stored, and keep the fire going.";
  return [base, ...extra].join(" ");
}
