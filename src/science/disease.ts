// Infectious disease: how each one spreads, how long it lasts, how often it kills, and what changes that.
// A colony that starts as one person with no neighbours has no crowd diseases to catch: measles and
// smallpox need a population of hundreds of thousands to keep going (Bartlett, 1957), so they are left
// out until there are other people. What a lone colony meets comes from its own water, its animals,
// its wounds and its crowding.
// Figures (adults, before and after treatment):
// - Shigella dysentery: 1–2% of adults die untreated in endemic settings; fluids and later antibiotics
//   bring it under 0.5% (WHO, Guidelines for the control of shigellosis, 2005).
// - Cholera: 25–50% untreated; under 1% with prompt rehydration (Latta's saline, 1832; oral
//   rehydration, 1970s) (Sack et al., Lancet 2004).
// - Influenza: R0 about 1.3–2 for seasonal strains, infectious ~5 days, ~0.1% of cases die
//   (Biggerstaff et al., BMC Infect Dis 2014). Pigs and poultry are the reservoir for new strains.
// - Tuberculosis: about half of untreated active cases die within five years (Tiemersma et al.,
//   PLoS ONE 2011); modern drugs cure about 85%. Bovine TB comes in raw milk; pasteurisation (1880s)
//   stopped it. BCG protects about 60% of adults at best (Mangtani et al., CID 2014).
// - Tetanus: spores in soil enter deep wounds; 1–2% of untreated serious wounds; 50–90% die without
//   intensive care, ~15% with it. Toxoid vaccine (1924) protects nearly everyone.
// - Wound infection: before antisepsis, a large share of serious wounds festered and many killed
//   (Lister cut amputation deaths from ~45% to ~15%, Lancet 1870). Penicillin cut the rest by most of it.
// - Antibiotic resistance: resistant strains were found within a few years of each drug's
//   introduction, and spread with use (Davies & Davies, Microbiol Mol Biol Rev 2010).

export type Route = "water" | "air" | "wound" | "milk" | "smoke";
export interface Disease {
  id: string;
  name: string;
  route: Route;
  /** basic reproduction number for person-to-person spread (0: not passed person to person) */
  r0: number;
  /** days sick (and infectious) */
  days: [number, number];
  /** share of cases that die with no treatment */
  cfr: number;
  /** death rate multiplier with nursing in a clinic (fluids, rest, warmth) */
  care: number;
  /** a bacterium: antibiotics work on it */
  bacterial: boolean;
  /** days of immunity after recovering (Infinity: for life; 0: none) */
  immunity: number;
  /** a vaccine and how well it protects */
  vaccine?: { tech: string; efficacy: number };
  facts: string;
}

export const DISEASES: Disease[] = [
  { id: "dysentery", name: "Dysentery", route: "water", r0: 0, days: [3, 6], cfr: 0.02, care: 0.4, bacterial: true, immunity: 0, facts: "Shigella from water fouled by human waste. Clean wells, latrines away from water and filtering stop it." },
  { id: "cholera", name: "Cholera", route: "water", r0: 0, days: [3, 6], cfr: 0.35, care: 0.03, bacterial: true, immunity: 3 * 365, facts: "Vibrio cholerae drains the body of water in hours. Snow traced London's 1854 outbreak to one pump. Replacing the water and salt it loses saves almost everyone." },
  { id: "influenza", name: "Influenza", route: "air", r0: 1.6, days: [4, 7], cfr: 0.001, care: 0.7, bacterial: false, immunity: 365, vaccine: { tech: "vaccines", efficacy: 0.5 }, facts: "A virus that jumps from pigs and birds and drifts every year, so last year's immunity fades. Spreads fastest in winter and in crowded rooms." },
  { id: "tuberculosis", name: "Tuberculosis", route: "milk", r0: 0.8, days: [120, 360], cfr: 0.45, care: 0.8, bacterial: true, immunity: 0, vaccine: { tech: "vaccines", efficacy: 0.6 }, facts: "A slow lung infection, 'consumption', spread by coughing in crowded rooms and, from cattle, in raw milk. Antibiotics (streptomycin, 1944) were the first cure." },
  { id: "tetanus", name: "Tetanus", route: "wound", r0: 0, days: [7, 21], cfr: 0.7, care: 0.4, bacterial: true, immunity: 0, vaccine: { tech: "vaccines", efficacy: 0.98 }, facts: "Clostridium tetani spores live in soil and dung. Its toxin locks the muscles; the jaw first ('lockjaw')." },
  { id: "bronchitis", name: "Bronchitis", route: "smoke", r0: 0, days: [7, 21], cfr: 0.02, care: 0.5, bacterial: true, immunity: 0, facts: "Soot and sulfur dioxide inflame the airways; germs follow. Britain's 'English disease': in the London smog of December 1952 it and pneumonia killed about 4,000 people in a week. Clean air, not medicine, ended it." },
  { id: "sepsis", name: "Wound infection", route: "wound", r0: 0, days: [5, 14], cfr: 0.4, care: 0.7, bacterial: true, immunity: 0, facts: "Bacteria in a dirty wound: festering, gangrene, blood poisoning. Lister's carbolic acid (1867) and then penicillin made wounds safe." },
];
export const DISEASE = Object.fromEntries(DISEASES.map((d) => [d.id, d])) as Record<string, Disease>;

/** share of serious wounds that become infected, before and after antisepsis */
export const WOUND_INFECTION = { before: 0.2, antisepsis: 0.04 };
/** share of serious wounds that give tetanus */
export const WOUND_TETANUS = 0.015;
/** antibiotics multiply a bacterial disease's death rate by this, at zero resistance */
export const ANTIBIOTIC = 0.08;
/** resistance gained per course of antibiotics given, and lost per day without use */
export const RESISTANCE = { perCourse: 0.0015, decayPerDay: 0.0005, max: 0.9 };
/** kg of medicine in a course of antibiotics, and in a vaccine dose */
export const DOSE = { course: 0.01, vaccine: 0.001 };
/** patients one doctor can nurse */
export const PATIENTS_PER_DOCTOR = 6;
/** a person drinking raw milk from tuberculous cattle: active TB cases a year */
export const BOVINE_TB_PER_YEAR = 0.01;
/** new influenza strains brought in from the colony's pigs and birds, a year, per herder */
export const FLU_SPILLOVER_PER_YEAR = 0.6;
/** quarantine (germ theory) cuts person-to-person spread to this share */
export const QUARANTINE = 0.35;

/** person-to-person infections per infectious person per day */
export function beta(d: Disease) { return d.r0 / ((d.days[0] + d.days[1]) / 2); }
/** Final share of a closed population that catches an epidemic with this R0: solves z = 1 − e^(−R0·z) (Kermack & McKendrick, 1927). */
export function finalSize(r0: number) {
  if (r0 <= 1) return 0;
  let z = 0.5;
  for (let i = 0; i < 200; i++) z = 1 - Math.exp(-r0 * z);
  return z;
}
/** death rate after care and drugs */
export function caseFatality(d: Disease, opts: { care?: boolean; rehydration?: boolean; antibiotics?: boolean; resistance?: number; intensive?: boolean }) {
  let f = d.cfr;
  if (opts.care) f *= d.route === "water" && !opts.rehydration ? Math.max(d.care, 0.5) : d.care;
  if (opts.antibiotics && d.bacterial) f *= ANTIBIOTIC + (1 - ANTIBIOTIC) * (opts.resistance ?? 0);
  return f;
}
