import * as E from "./engine.js";

export const show = (x, d = 4) => (Number.isFinite(x) ? E.fmt(x, d).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "").replace("-", "−") : "–");
export const s = show, m = (x) => s(x, 2), P = (x) => (x < 0 ? `(${s(x)})` : s(x));
export const FREQ = ["freq", "תשלומים בשנה", "1", { pick: [["1", "פעם בשנה"], ["2", "פעמיים בשנה"], ["4", "ארבע פעמים בשנה"]] }];
export const yearly = (cpn, years, rate) => E.bond({ settle: Date.UTC(2026, 11, 1), maturity: Date.UTC(2026 + years, 11, 1), coupon: cpn / 100, freq: 1, ytm: rate });

export const defaults = (c) => Object.fromEntries(c.f.map(([k, , d]) => [k, d]));
// Text from the form in, result out. miss: the labels that still need a number
export function compute(c, raw) {
  const v = {}, miss = [];
  for (const [k, label, d, o = {}] of c.f) {
    const t = String(raw[k] ?? "").trim();
    v[k] = o.pick ? (Number.isFinite(+(t || d)) ? +(t || d) : t || d) : o.date ? E.date(t) : t === "" && o.opt ? 0 : E.num(t);
    if (typeof v[k] === "number" && !Number.isFinite(v[k])) miss.push(label);
  }
  if (miss.length) return { miss };
  const r = c.run(v);
  if (typeof r.out[0][1] === "number" && !Number.isFinite(r.out[0][1])) return { miss: c.f.filter((f) => !f[3]?.pick).map((f) => f[1]) };
  return { miss, out: r.out.filter(Boolean), how: r.how.filter(Boolean), table: r.table || null };
}
