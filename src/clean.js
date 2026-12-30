// Thousands separators for a plain number, also while it is typed: 2000000 is 2,000,000. Dates, names and codes stay as they are.
export function group(text) {
  const m = /^([\s$₪€£+\-−(]*)(\d[\d,]*)(\.\d*)?([\s$₪€£%)]*)$/.exec(text);
  return m ? m[1] + m[2].replace(/,/g, "").replace(/\B(?=(\d{3})+$)/g, ",") + (m[3] || "") + m[4] : text;
}
// A shown value as Excel reads it: 1,020,000.00 keeps its separators, (−300) is -300, and a percent keeps its sign. Words and dates stay as they are.
export function clean(text) {
  const t = String(text).replace(/[\u200e\u200f\u2066-\u2069]/g, "").trim(), n = t.replace(/−/g, "-").replace(/,/g, "").replace(/^\((.*)\)$/, "-$1").replace(/^--/, "-");
  return /^[+-]?\d*\.?\d+%?$/.test(n) ? group(n.replace(/^\+/, "")) : t;
}
// The result of a written calculation: what follows the last equals sign. An Excel formula is taken whole.
export const result = (text) => { const t = String(text).trim(); return clean(t.startsWith("=") ? t : t.split(" = ").at(-1)); };
// A number for a copied Excel table. Excel takes the format from the text, and a formula takes it from the cells it uses.
export const cell = (x, d = 2) => (Number.isFinite(x) ? x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 6) }) : "");
// The same table with a number format in every cell, so that Excel shows separators in the results of formulas too
export function sheetHtml(tsv) {
  const td = (x, i, row) => {
    const n = /^-?\d[\d,]*(?:\.(\d+))?$/.exec(x), prev = i ? row[i - 1] : "";
    const f = n ? "#,##0" + (n[1] ? "." + "0".repeat(n[1].length) : "") : !x.startsWith("=") || x.startsWith("=DATE") ? "" : /-1$|XIRR|^=\(B\d+-SUM/.test(x) ? "0.00%" : /^=1\+|^=\(A\$/.test(x) ? "0.0000" : /^-?\d[\d,]*$/.test(prev) ? "#,##0" : "#,##0.00";
    return `<td${f && ` style='mso-number-format:"${f.replace(/[#,.]/g, "\\$&")}"'`}>${x.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</td>`;
  };
  return `<table>${tsv.split("\n").map((l) => `<tr>${l.split("\t").map(td).join("")}</tr>`).join("")}</table>`;
}
