// Fuzzy matching for the command palette: "lnch pd" finds "Launch pad".
// Returns a score (higher is better) or -1 when the letters don't all appear in order.
export function fuzzy(query: string, text: string): number {
  const q = query.toLowerCase().replace(/\s+/g, ""), t = text.toLowerCase();
  if (!q) return 0;
  const exact = t.indexOf(query.toLowerCase().trim());
  if (exact >= 0) return 1000 - exact * 2 - t.length * 0.1 + (exact === 0 ? 200 : 0);
  let score = 0, ti = 0, run = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found < 0) return -1;
    const wordStart = found === 0 || t[found - 1] === " " || t[found - 1] === "-";
    run = found === ti ? run + 1 : 0;
    score += 10 + run * 6 + (wordStart ? 14 : 0) - Math.min(8, found - ti);
    ti = found + 1;
  }
  return score - t.length * 0.2;
}
