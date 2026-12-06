// Chemical formulas: parse them, weigh them, and check that reactions balance.
// "Cu2CO3(OH)2" → { Cu: 2, C: 1, O: 5, H: 2 }. A "·" or "." joins hydrate parts: "CaSO4·2H2O".
import { ELEMENT } from "./elements";

export type Counts = Record<string, number>;

function addInto(a: Counts, b: Counts, k = 1) { for (const [e, n] of Object.entries(b)) a[e] = (a[e] ?? 0) + n * k; }

/** Atom counts in a formula. Throws on anything it can't read, so tests catch typos. */
export function parseFormula(f: string): Counts {
  const out: Counts = {};
  for (const part of f.split(/[·.]/)) {
    const m = /^(\d+)(.*)$/.exec(part.trim());
    const k = m ? Number(m[1]) : 1;
    addInto(out, parseGroup(m ? m[2] : part.trim()), k);
  }
  return out;
}

function parseGroup(s: string): Counts {
  let i = 0;
  const read = (): Counts => {
    const acc: Counts = {};
    while (i < s.length) {
      const ch = s[i];
      if (ch === "(" || ch === "[") {
        i++;
        const inner = read();
        if (s[i] !== ")" && s[i] !== "]") throw new Error(`Unclosed bracket in ${s}`);
        i++;
        addInto(acc, inner, num());
      } else if (ch === ")" || ch === "]") return acc;
      else if (/[A-Z]/.test(ch)) {
        let sym = ch; i++;
        while (i < s.length && /[a-z]/.test(s[i])) sym += s[i++];
        if (!ELEMENT[sym]) throw new Error(`Unknown element ${sym} in ${s}`);
        acc[sym] = (acc[sym] ?? 0) + num();
      } else throw new Error(`Can't read "${ch}" in ${s}`);
    }
    return acc;
  };
  const num = () => { let d = ""; while (i < s.length && /\d/.test(s[i])) d += s[i++]; return d ? Number(d) : 1; };
  return read();
}

/** g/mol */
export function molarMass(f: string | Counts) {
  const c = typeof f === "string" ? parseFormula(f) : f;
  let m = 0;
  for (const [e, n] of Object.entries(c)) m += ELEMENT[e].mass * n;
  return m;
}

/** Percent of the mass that is each element. */
export function massPercent(f: string): Record<string, number> {
  const c = parseFormula(f), total = molarMass(c), out: Record<string, number> = {};
  for (const [e, n] of Object.entries(c)) out[e] = (ELEMENT[e].mass * n * 100) / total;
  return out;
}

/** "2 H2 + O2 -> 2 H2O": atoms on each side. */
export function sides(eq: string): [Counts, Counts] {
  const [l, r] = eq.split(/->|→/);
  if (r == null) throw new Error(`No arrow in ${eq}`);
  const side = (s: string) => {
    const acc: Counts = {};
    for (const term of s.split(" + ")) {
      const m = /^\s*(\d+(?:\.\d+)?)?\s*(.+?)\s*$/.exec(term)!;
      addInto(acc, parseFormula(m[2]), m[1] ? Number(m[1]) : 1);
    }
    return acc;
  };
  return [side(l), side(r)];
}

/** True if every element appears the same number of times on both sides. */
export function balanced(eq: string) {
  const [a, b] = sides(eq);
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if (Math.abs((a[k] ?? 0) - (b[k] ?? 0)) > 1e-9) return false;
  return true;
}

/** Pretty formula with subscripts for the screen. */
export function formulaHtml(f: string) {
  return f.replace(/(\d+)/g, (d, _x, off: number, s: string) => (off === 0 || /[·.\s]/.test(s[off - 1]) ? d : `<sub>${d}</sub>`));
}
