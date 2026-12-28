// A shown value as Excel reads it: 1,020,000.00 is 1020000.00, (−300) is -300, and a percent keeps its sign. Words and dates stay as they are.
export function clean(text) {
  const t = String(text).replace(/[\u200e\u200f\u2066-\u2069]/g, "").trim(), n = t.replace(/−/g, "-").replace(/,/g, "").replace(/^\((.*)\)$/, "$1");
  return /^[+-]?\d*\.?\d+%?$/.test(n) ? n.replace(/^\+/, "") : t;
}
// The result of a written calculation: what follows the last equals sign. An Excel formula is taken whole.
export const result = (text) => { const t = String(text).trim(); return clean(t.startsWith("=") ? t : t.split(" = ").at(-1)); };
