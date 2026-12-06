// Sand to chips: silicon, its purification, crystals, wafers and the yield of a chip line.
// - Metallurgical silicon: quartz reduced with carbon in a submerged electric arc furnace at about
//   2,000 °C, SiO2 + 2 C -> Si + 2 CO. About 2.9 kg of quartz, 1.3 kg of carbon and 12 kWh for a kg
//   of 98–99% silicon (stoichiometry alone: 2.14 kg of quartz) (Schei, Tuset & Tveit, Production of
//   High Silicon Alloys, 1998).
// - Siemens process (1950s): silicon and hydrogen chloride give trichlorosilane, which is distilled and
//   decomposed on hot silicon rods at about 1,100 °C, SiHCl3 + H2 -> Si + 3 HCl. Electronic grade is
//   99.9999999% ("nine nines"); early reactors used 100–200 kWh a kg, modern ones about 60
//   (O'Mara, Herring & Hunt, Handbook of Semiconductor Silicon Technology, 1990).
// - Czochralski growth (Teal & Little, 1950): a seed is drawn slowly from molten silicon at 1,414 °C
//   into one crystal. Sawing the ingot into wafers loses nearly half the silicon as kerf.
// - The planar process (Hoerni, 1959) and the integrated circuit (Kilby, 1958; Noyce, 1959):
//   transistors made side by side by oxidising, masking, etching and diffusing a flat wafer.
// - Yield: dust and crystal flaws land at random, so the share of good chips follows Poisson,
//   Y = exp(−D·A) for defect density D per cm² and die area A in cm² (Murphy, Proc. IEEE 52, 1964).
//   Laminar-flow clean rooms (Whitfield, Sandia, 1962) cut airborne particles a thousandfold.

/** arc furnace, per kg of metallurgical silicon */
export const ARC = { quartz: 2.9, carbon: 1.3, kWh: 12, purity: 0.99, tempC: 2000 };
/** Siemens reactor, per kg of electronic-grade polysilicon */
export const SIEMENS = { silicon: 1.15, chlorine: 0.25, kWh: 120, tempC: 1100 };
/** share of a pulled crystal that ends up as polished wafers */
export const WAFER_YIELD = 0.55;
/** a 1970s die (Intel 4004: 12 mm²), in cm² */
export const DIE_CM2 = 0.12;
/** defects per cm² on a wafer line: an ordinary room, and a laminar-flow clean room */
export const DEFECTS = { room: 10, clean: 1.5 };

/** a packaged chip (die in a plastic or ceramic case with its leads), g */
export const CHIP_G = 2;
/** g of silicon in one die: 0.5 mm thick at 2.33 g/cm³ */
export function dieGrams(dieCm2 = DIE_CM2) { return dieCm2 * 0.05 * 2.33; }
/** kg of polysilicon for a kg of good packaged chips, at this yield */
export function polyPerKgChips(y: number, dieCm2 = DIE_CM2) { return ((1000 / CHIP_G) * dieGrams(dieCm2)) / WAFER_YIELD / y / 1000; }

/** kg of silicon in a kg of quartz */
export const SI_IN_QUARTZ = 28.086 / (28.086 + 2 * 15.999); // 0.467

/** share of dies on a wafer that work */
export function chipYield(defectsPerCm2: number, dieCm2 = DIE_CM2) { return Math.exp(-defectsPerCm2 * dieCm2); }

/** purity as "nines": 0.999 is 3 */
export function nines(purity: number) { return -Math.log10(1 - purity); }

/** Chips through history: year, transistors, feature size (µm), die area (mm²) */
export interface ChipKind { name: string; year: number; transistors: number; um: number; mm2: number }
export const CHIP_HISTORY: ChipKind[] = [
  { name: "Fairchild Micrologic flip-flop", year: 1961, transistors: 4, um: 25, mm2: 1 },
  { name: "Texas Instruments SN7400", year: 1964, transistors: 16, um: 20, mm2: 1.5 },
  { name: "Intel 1103 memory", year: 1970, transistors: 4000, um: 8, mm2: 10 },
  { name: "Intel 4004", year: 1971, transistors: 2300, um: 10, mm2: 12 },
  { name: "Intel 8080", year: 1974, transistors: 4500, um: 6, mm2: 20 },
  { name: "Intel 8086", year: 1978, transistors: 29000, um: 3, mm2: 33 },
  { name: "Intel 80386", year: 1985, transistors: 275000, um: 1.5, mm2: 104 },
];
/** years for the transistor count to double, fitted from the first and last chip */
export function doublingYears(list = CHIP_HISTORY) {
  const a = list[0], b = list[list.length - 1];
  return (b.year - a.year) / Math.log2(b.transistors / a.transistors);
}
