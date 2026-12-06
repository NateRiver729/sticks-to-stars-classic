// All 118 elements. Generated from the "mendeleev" Python package (v1.4.0), which compiles
// IUPAC/CIAAW standard atomic weights, CRC Handbook of Chemistry and Physics densities and phase
// transitions, and crustal abundances (CRC, "Abundance of elements in the earth's crust and in the sea").
// Do not edit by hand: the source checks in tests/science.test.ts compare against these values.
// One hand fix: carbon (graphite) has no melting point at 1 atm (it sublimes), so the generator left
// its state unknown; it is marked solid.

export type ElementCategory = "nonmetal" | "noble" | "alkali" | "alkaline" | "metalloid" | "halogen" | "post" | "transition" | "lanthanide" | "actinide";
export type Phase = "solid" | "liquid" | "gas" | "unknown";

export interface Element {
  z: number;
  symbol: string;
  name: string;
  /** standard atomic weight, g/mol */
  mass: number;
  /** IUPAC group 1-18 (0 for lanthanides and actinides) */
  group: number;
  period: number;
  category: ElementCategory;
  /** state at 25 °C and 1 atm */
  phase: Phase;
  /** g/cm³ at room temperature (gases too, so they are tiny numbers) */
  density: number | null;
  /** kelvin */
  melt: number | null;
  boil: number | null;
  /** year first isolated or identified; 0 = known since ancient times */
  discovered: number;
  /** mg per kg of Earth's crust */
  crust: number | null;
  radioactive: boolean;
}

type Row = [number, string, string, number, number, number, ElementCategory, Phase, number | null, number | null, number | null, number, number | null, boolean];
const ROWS: Row[] = [
  [1, "H", "Hydrogen", 1.008, 1, 1, "nonmetal", "gas", 8.2e-05, 13.99, 20.27, 1766, 1400.0, false],
  [2, "He", "Helium", 4.0026, 18, 1, "noble", "gas", 0.000164, null, 4.22, 1895, 0.008, false],
  [3, "Li", "Lithium", 6.94, 1, 2, "alkali", "solid", 0.534, 453.65, 1615.15, 1817, 20.0, false],
  [4, "Be", "Beryllium", 9.0122, 2, 2, "alkaline", "solid", 1.85, 1560.15, 2741.15, 1798, 2.8, false],
  [5, "B", "Boron", 10.81, 13, 2, "metalloid", "solid", 2.34, 2350.15, 4273.15, 1808, 10.0, false],
  [6, "C", "Carbon", 12.011, 14, 2, "nonmetal", "solid", 2.2, null, 4098.15, 0, 200.0, false],
  [7, "N", "Nitrogen", 14.007, 15, 2, "nonmetal", "gas", 0.001145, 63.15, 77.35, 1772, 19.0, false],
  [8, "O", "Oxygen", 15.999, 16, 2, "nonmetal", "gas", 0.001308, 54.36, 90.19, 1774, 461000.0, false],
  [9, "F", "Fluorine", 18.9984, 17, 2, "halogen", "gas", 0.001553, 53.48, 85.04, 1886, 585.0, false],
  [10, "Ne", "Neon", 20.1797, 18, 2, "noble", "gas", 0.000825, 24.56, 27.1, 1898, 0.005, false],
  [11, "Na", "Sodium", 22.9898, 1, 3, "alkali", "solid", 0.97, 370.94, 1156.09, 1807, 23600.0, false],
  [12, "Mg", "Magnesium", 24.305, 2, 3, "alkaline", "solid", 1.74, 923.15, 1363.15, 1808, 23300.0, false],
  [13, "Al", "Aluminum", 26.9815, 13, 3, "post", "solid", 2.7, 933.47, 2792.15, 1825, 82300.0, false],
  [14, "Si", "Silicon", 28.085, 14, 3, "metalloid", "solid", 2.3296, 1687.15, 3538.15, 1824, 282000.0, false],
  [15, "P", "Phosphorus", 30.9738, 15, 3, "nonmetal", "solid", 1.823, 317.3, 553.65, 1669, 1050.0, false],
  [16, "S", "Sulfur", 32.06, 16, 3, "nonmetal", "solid", 2.07, 368.35, 717.76, 0, 350.0, false],
  [17, "Cl", "Chlorine", 35.45, 17, 3, "halogen", "gas", 0.002898, 171.65, 239.11, 1774, 145.0, false],
  [18, "Ar", "Argon", 39.948, 18, 3, "noble", "gas", 0.001633, 83.81, 87.3, 1894, 3.5, false],
  [19, "K", "Potassium", 39.0983, 1, 4, "alkali", "solid", 0.89, 336.65, 1032.15, 1807, 20900.0, false],
  [20, "Ca", "Calcium", 40.078, 2, 4, "alkaline", "solid", 1.54, 1115.15, 1757.15, 1808, 41500.0, false],
  [21, "Sc", "Scandium", 44.9559, 3, 4, "transition", "solid", 2.99, 1814.15, 3109.15, 1879, 22.0, false],
  [22, "Ti", "Titanium", 47.867, 4, 4, "transition", "solid", 4.506, 1943.15, 3560.15, 1791, 5650.0, false],
  [23, "V", "Vanadium", 50.9415, 5, 4, "transition", "solid", 6.0, 2183.15, 3680.15, 1830, 120.0, false],
  [24, "Cr", "Chromium", 51.9961, 6, 4, "transition", "solid", 7.15, 2180.15, 2944.15, 1797, 102.0, false],
  [25, "Mn", "Manganese", 54.938, 7, 4, "transition", "solid", 7.3, 1519.15, 2334.15, 1774, 950.0, false],
  [26, "Fe", "Iron", 55.845, 8, 4, "transition", "solid", 7.87, 1811.15, 3134.15, 0, 56300.0, false],
  [27, "Co", "Cobalt", 58.9332, 9, 4, "transition", "solid", 8.86, 1768.15, 3200.15, 1739, 25.0, false],
  [28, "Ni", "Nickel", 58.6934, 10, 4, "transition", "solid", 8.9, 1728.15, 3186.15, 1751, 84.0, false],
  [29, "Cu", "Copper", 63.546, 11, 4, "transition", "solid", 8.96, 1357.77, 2833.15, 0, 60.0, false],
  [30, "Zn", "Zinc", 65.38, 12, 4, "transition", "solid", 7.134, 692.68, 1180.15, 0, 70.0, false],
  [31, "Ga", "Gallium", 69.723, 13, 4, "post", "solid", 5.91, 302.91, 2502.15, 1875, 19.0, false],
  [32, "Ge", "Germanium", 72.63, 14, 4, "metalloid", "solid", 5.3234, 1211.4, 3106.15, 1886, 1.5, false],
  [33, "As", "Arsenic", 74.9216, 15, 4, "metalloid", "solid", 5.75, 1090.15, 889.15, 0, 1.8, false],
  [34, "Se", "Selenium", 78.971, 16, 4, "nonmetal", "solid", 4.809, 453.15, 958.15, 1818, 0.05, false],
  [35, "Br", "Bromine", 79.904, 17, 4, "halogen", "liquid", 3.1028, 265.95, 331.95, 1826, 2.4, false],
  [36, "Kr", "Krypton", 83.798, 18, 4, "noble", "gas", 0.003425, 115.78, 119.73, 1898, 0.0001, false],
  [37, "Rb", "Rubidium", 85.4678, 1, 5, "alkali", "solid", 1.53, 312.45, 961.15, 1861, 90.0, false],
  [38, "Sr", "Strontium", 87.62, 2, 5, "alkaline", "solid", 2.64, 1050.15, 1650.15, 1790, 370.0, false],
  [39, "Y", "Yttrium", 88.9058, 3, 5, "transition", "solid", 4.47, 1795.15, 3618.15, 1789, 33.0, false],
  [40, "Zr", "Zirconium", 91.224, 4, 5, "transition", "solid", 6.52, 2127.15, 4679.15, 1789, 165.0, false],
  [41, "Nb", "Niobium", 92.9064, 5, 5, "transition", "solid", 8.57, 2750.15, 5014.15, 1801, 20.0, false],
  [42, "Mo", "Molybdenum", 95.95, 6, 5, "transition", "solid", 10.2, 2895.15, 4912.15, 1778, 1.2, false],
  [43, "Tc", "Technetium", 97.9072, 7, 5, "transition", "solid", 11.0, 2430.15, 4535.15, 1937, null, true],
  [44, "Ru", "Ruthenium", 101.07, 8, 5, "transition", "solid", 12.1, 2606.15, 4420.15, 1844, 0.001, false],
  [45, "Rh", "Rhodium", 102.9055, 9, 5, "transition", "solid", 12.4, 2236.15, 3968.15, 1803, 0.001, false],
  [46, "Pd", "Palladium", 106.42, 10, 5, "transition", "solid", 12.0, 1827.95, 3236.15, 1803, 0.015, false],
  [47, "Ag", "Silver", 107.8682, 11, 5, "transition", "solid", 10.5, 1234.93, 2435.15, 0, 0.075, false],
  [48, "Cd", "Cadmium", 112.414, 12, 5, "transition", "solid", 8.69, 594.22, 1040.15, 1817, 0.15, false],
  [49, "In", "Indium", 114.818, 13, 5, "post", "solid", 7.31, 429.75, 2300.15, 1863, 0.25, false],
  [50, "Sn", "Tin", 118.71, 14, 5, "post", "liquid", 7.287, 286.35, 2859.15, 0, 2.3, false],
  [51, "Sb", "Antimony", 121.76, 15, 5, "metalloid", "solid", 6.68, 903.78, 1860.15, 0, 0.2, false],
  [52, "Te", "Tellurium", 127.6, 16, 5, "metalloid", "solid", 6.232, 722.66, 1261.15, 1782, 0.001, false],
  [53, "I", "Iodine", 126.9045, 17, 5, "halogen", "solid", 4.933, 386.85, 457.55, 1811, 0.45, false],
  [54, "Xe", "Xenon", 131.293, 18, 5, "noble", "gas", 0.005366, 161.4, 165.05, 1898, 3e-05, false],
  [55, "Cs", "Cesium", 132.9055, 1, 6, "alkali", "solid", 1.873, 301.65, 944.15, 1860, 3.0, false],
  [56, "Ba", "Barium", 137.327, 2, 6, "alkaline", "solid", 3.62, 1000.15, 2118.15, 1808, 425.0, false],
  [57, "La", "Lanthanum", 138.9055, 3, 6, "lanthanide", "solid", 6.15, 1193.15, 3737.15, 1839, 39.0, false],
  [58, "Ce", "Cerium", 140.116, 0, 6, "lanthanide", "solid", 6.77, 1072.15, 3716.15, 1803, 66.5, false],
  [59, "Pr", "Praseodymium", 140.9077, 0, 6, "lanthanide", "solid", 6.773, 1204.15, 3793.15, 1885, 9.2, false],
  [60, "Nd", "Neodymium", 144.242, 0, 6, "lanthanide", "solid", 7.01, 1289.15, 3347.15, 1925, 41.5, false],
  [61, "Pm", "Promethium", 144.9128, 0, 6, "lanthanide", "solid", 7.26, 1315.15, null, 1945, null, true],
  [62, "Sm", "Samarium", 150.36, 0, 6, "lanthanide", "solid", 7.52, 1345.15, 2067.15, 1879, 7.05, false],
  [63, "Eu", "Europium", 151.964, 0, 6, "lanthanide", "solid", 5.24, 1095.15, 1802.15, 1901, 2.0, false],
  [64, "Gd", "Gadolinium", 157.25, 0, 6, "lanthanide", "solid", 7.9, 1586.15, 3546.15, 1880, 6.2, false],
  [65, "Tb", "Terbium", 158.9254, 0, 6, "lanthanide", "solid", 8.23, 1632.15, 3503.15, 1843, 1.2, false],
  [66, "Dy", "Dysprosium", 162.5, 0, 6, "lanthanide", "solid", 8.55, 1685.15, 2840.15, 1886, 5.2, false],
  [67, "Ho", "Holmium", 164.9303, 0, 6, "lanthanide", "solid", 8.8, 1745.15, 2973.15, 1878, 1.3, false],
  [68, "Er", "Erbium", 167.259, 0, 6, "lanthanide", "solid", 9.07, 1802.15, 3141.15, 1843, 3.5, false],
  [69, "Tm", "Thulium", 168.9342, 0, 6, "lanthanide", "solid", 9.321, 1818.15, 2223.15, 1879, 0.52, false],
  [70, "Yb", "Ytterbium", 173.045, 0, 6, "lanthanide", "solid", 6.9, 1097.15, 1469.15, 1878, 3.2, false],
  [71, "Lu", "Lutetium", 174.9668, 0, 6, "transition", "solid", 9.84, 1936.15, 3675.15, 1907, 0.8, false],
  [72, "Hf", "Hafnium", 178.49, 4, 6, "transition", "solid", 13.3, 2506.15, 4873.15, 1923, 3.0, false],
  [73, "Ta", "Tantalum", 180.9479, 5, 6, "transition", "solid", 16.4, 3290.15, 5728.15, 1802, 2.0, false],
  [74, "W", "Tungsten", 183.84, 6, 6, "transition", "solid", 19.3, 3687.15, 5828.15, 1783, 1.25, false],
  [75, "Re", "Rhenium", 186.207, 7, 6, "transition", "solid", 20.8, 3458.15, 5863.15, 1925, 0.0007, false],
  [76, "Os", "Osmium", 190.23, 8, 6, "transition", "solid", 22.5872, 3306.15, 5281.15, 1804, 0.0015, false],
  [77, "Ir", "Iridium", 192.217, 9, 6, "transition", "solid", 22.5622, 2719.15, 4701.15, 1804, 0.001, false],
  [78, "Pt", "Platinum", 195.084, 10, 6, "transition", "solid", 21.5, 2041.35, 4098.15, 1735, 0.005, false],
  [79, "Au", "Gold", 196.9666, 11, 6, "transition", "solid", 19.3, 1337.33, 3109.15, 0, 0.004, false],
  [80, "Hg", "Mercury", 200.592, 12, 6, "transition", "liquid", 13.5336, 234.32, 629.77, 0, 0.085, false],
  [81, "Tl", "Thallium", 204.38, 13, 6, "post", "solid", 11.8, 577.15, 1746.15, 1861, 0.85, false],
  [82, "Pb", "Lead", 207.2, 14, 6, "post", "solid", 11.3, 600.61, 2022.15, 0, 14.0, false],
  [83, "Bi", "Bismuth", 208.9804, 15, 6, "post", "solid", 9.79, 544.55, 1837.15, 0, 0.0085, false],
  [84, "Po", "Polonium", 209.0, 16, 6, "metalloid", "solid", 9.2, 527.15, 1235.15, 1898, 0.0, true],
  [85, "At", "Astatine", 210.0, 17, 6, "halogen", "solid", 7.0, 575.15, null, 1940, null, true],
  [86, "Rn", "Radon", 222.0, 18, 6, "noble", "gas", 0.009074, 202.15, 211.45, 1898, 0.0, true],
  [87, "Fr", "Francium", 223.0, 1, 7, "alkali", "liquid", 1.87, 294.15, null, 1939, null, true],
  [88, "Ra", "Radium", 226.0, 2, 7, "alkaline", "solid", 5.0, 969.15, null, 1898, 0.0, true],
  [89, "Ac", "Actinium", 227.0, 3, 7, "actinide", "solid", 10.0, 1323.15, 3473.15, 1899, 0.0, true],
  [90, "Th", "Thorium", 232.0377, 0, 7, "actinide", "solid", 11.7, 2023.15, 5058.15, 1828, 9.6, true],
  [91, "Pa", "Protactinium", 231.0359, 0, 7, "actinide", "solid", 15.4, 1845.15, null, 1917, 0.0, true],
  [92, "U", "Uranium", 238.0289, 0, 7, "actinide", "solid", 19.1, 1408.15, 4404.15, 1789, 2.7, true],
  [93, "Np", "Neptunium", 237.0, 0, 7, "actinide", "solid", 20.2, 917.15, null, 1940, null, true],
  [94, "Pu", "Plutonium", 244.0, 0, 7, "actinide", "solid", 19.7, 913.15, 3501.15, 1940, null, true],
  [95, "Am", "Americium", 243.0, 0, 7, "actinide", "solid", 12.0, 1449.15, null, 1945, null, true],
  [96, "Cm", "Curium", 247.0, 0, 7, "actinide", "solid", 13.51, 1618.15, null, 1944, null, true],
  [97, "Bk", "Berkelium", 247.0, 0, 7, "actinide", "solid", 14.78, 1259.15, null, 1949, null, true],
  [98, "Cf", "Californium", 251.0, 0, 7, "actinide", "solid", 15.1, 1173.15, null, 1950, null, true],
  [99, "Es", "Einsteinium", 252.0, 0, 7, "actinide", "solid", 8.84, 1133.15, null, 1952, null, true],
  [100, "Fm", "Fermium", 257.0, 0, 7, "actinide", "solid", 9.7, 1800.15, null, 1953, null, true],
  [101, "Md", "Mendelevium", 258.0, 0, 7, "actinide", "solid", 10.3, 1100.15, null, 1955, null, true],
  [102, "No", "Nobelium", 259.0, 0, 7, "actinide", "solid", 9.9, 1100.15, null, 1957, null, true],
  [103, "Lr", "Lawrencium", 262.0, 0, 7, "transition", "solid", 15.6, 1900.15, null, 1961, null, true],
  [104, "Rf", "Rutherfordium", 267.0, 4, 7, "transition", "unknown", 23.3, null, null, 1969, null, true],
  [105, "Db", "Dubnium", 268.0, 5, 7, "transition", "unknown", 29.3, null, null, 1970, null, true],
  [106, "Sg", "Seaborgium", 271.0, 6, 7, "transition", "unknown", 35.0, null, null, 1974, null, true],
  [107, "Bh", "Bohrium", 274.0, 7, 7, "transition", "unknown", 37.1, null, null, 1976, null, true],
  [108, "Hs", "Hassium", 269.0, 8, 7, "transition", "unknown", 40.7, null, null, 1984, null, true],
  [109, "Mt", "Meitnerium", 276.0, 9, 7, "transition", "unknown", 37.4, null, null, 1982, null, true],
  [110, "Ds", "Darmstadtium", 281.0, 10, 7, "transition", "unknown", 34.8, null, null, 1994, null, true],
  [111, "Rg", "Roentgenium", 281.0, 11, 7, "transition", "unknown", 28.7, null, null, 1994, null, true],
  [112, "Cn", "Copernicium", 285.0, 12, 7, "transition", "unknown", 14.0, null, null, 1996, null, true],
  [113, "Nh", "Nihonium", 286.0, 13, 7, "post", "unknown", 16.0, null, null, 2015, null, true],
  [114, "Fl", "Flerovium", 289.0, 14, 7, "post", "unknown", 9.928, null, null, 1998, null, true],
  [115, "Mc", "Moscovium", 288.0, 15, 7, "post", "unknown", 13.5, null, null, 2003, null, true],
  [116, "Lv", "Livermorium", 293.0, 16, 7, "post", "unknown", 12.9, null, null, 2000, null, true],
  [117, "Ts", "Tennessine", 294.0, 17, 7, "halogen", "unknown", 7.2, null, null, 2010, null, true],
  [118, "Og", "Oganesson", 294.0, 18, 7, "noble", "unknown", 7.0, null, null, 2002, null, true],
]; 

export const ELEMENTS: Element[] = ROWS.map(([z, symbol, name, mass, group, period, category, phase, density, melt, boil, discovered, crust, radioactive]) =>
  ({ z, symbol, name, mass, group, period, category, phase, density, melt, boil, discovered, crust, radioactive }));
export const ELEMENT = Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e])) as Record<string, Element>;
export const ELEMENT_SOURCE = "mendeleev 1.4.0 (IUPAC/CIAAW atomic weights; CRC Handbook of Chemistry and Physics)";

export const CATEGORY_NAME: Record<ElementCategory, string> = {
  nonmetal: "Reactive nonmetal", noble: "Noble gas", alkali: "Alkali metal", alkaline: "Alkaline earth metal", metalloid: "Metalloid",
  halogen: "Halogen", post: "Post-transition metal", transition: "Transition metal", lanthanide: "Lanthanide", actinide: "Actinide",
};
