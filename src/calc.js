import * as E from "./engine.js";

export const show = (x, d = 4) => (Number.isFinite(x) ? E.fmt(x, d).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "").replace("-", "−") : "–");
export const s = show, m = (x) => s(x, 2), P = (x) => (x < 0 ? `(${s(x)})` : s(x));
export const FREQ = ["freq", "תשלומים בשנה", "1", { pick: [["1", "פעם בשנה"], ["2", "פעמיים בשנה"], ["4", "ארבע פעמים בשנה"]] }];
export const yearly = (cpn, years, rate) => E.bond({ settle: Date.UTC(2026, 11, 1), maturity: Date.UTC(2026 + years, 11, 1), coupon: cpn / 100, freq: 1, ytm: rate });

// A calculator with rows can grow: rows = { add: button text, name(i), f: [[key, label, options], ...], init: [[value, ...], ...], opt: 1 when no row is needed }.
// Row i keeps its values under key + i, and n is the number of rows on the form.
const count = (c, raw) => Math.max(1, raw.n ?? c.rows.init.length);
export const rowFields = (c, i) => c.rows.f.map(([k, label, o = {}], j) => [k + i, `${c.rows.name(i)}: ${label}`, c.rows.init[i - 1]?.[j] ?? "", o]);
export const fields = (c, raw = {}) => (c.rows ? [...c.f, ...Array.from({ length: count(c, raw) }, (_, i) => rowFields(c, i + 1)).flat()] : c.f);
export const defaults = (c) => ({ ...Object.fromEntries(fields(c).map(([k, , d]) => [k, d])), ...(c.rows && { n: c.rows.init.length }) });
// The form without row i: the rows after it move up
export function dropRow(c, raw, i) {
  const v = { ...raw, n: raw.n - 1 };
  for (const [k] of c.rows.f) { for (let j = i; j < raw.n; j++) v[k + j] = raw[k + (j + 1)] ?? ""; delete v[k + raw.n]; }
  return v;
}
// Text from the form in, result out. miss: the labels that still need a number
export function compute(c, raw) {
  const v = {}, miss = [], all = fields(c, raw), blank = (i) => c.rows.f.every(([k]) => !String(raw[k + i] ?? "").trim());
  // A row that is still completely empty waits quietly, except the first ones
  const skip = new Set(c.rows ? Array.from({ length: count(c, raw) }, (_, i) => i + 1).filter((i) => (c.rows.opt || i > c.rows.init.length) && blank(i)).flatMap((i) => c.rows.f.map(([k]) => k + i)) : []);
  for (const [k, label, d, o = {}] of all) {
    if (skip.has(k)) continue;
    const t = String(raw[k] ?? "").trim();
    v[k] = o.pick ? (Number.isFinite(+(t || d)) ? +(t || d) : t || d) : o.date ? E.date(t) : t === "" && o.opt ? 0 : E.num(t);
    if (typeof v[k] === "number" && !Number.isFinite(v[k])) miss.push(label);
  }
  if (miss.length) return { miss };
  if (c.rows) v.rows = Array.from({ length: count(c, raw) }, (_, i) => c.rows.f.map(([k]) => v[k + (i + 1)])).filter((x) => x[0] !== undefined);
  const r = c.run(v);
  if (r.miss) return { miss: r.miss };
  if (typeof r.out[0][1] === "number" && !Number.isFinite(r.out[0][1])) return { miss: all.filter((f) => !f[3]?.pick).map((f) => f[1]) };
  return { miss, out: r.out.filter(Boolean), how: r.how.filter(Boolean), table: r.table || null };
}
