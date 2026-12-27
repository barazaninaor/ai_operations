import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "../src/engine.js";
import { classify, TERMS } from "../src/data.js";

const src = readFileSync(new URL("../src/learn/articles.jsx", import.meta.url), "utf8");
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const day = (s) => E.date(s);

test("reconciliation example: the unexplained total is exactly the tax", () => {
  const bank = 5000 + 6000 + 4000 + 5085, books = 5000 + 6000 + 6000 + 3100;
  assert.equal(bank, 20085); assert.equal(books, 20100); assert.equal(books - bank, 60 * 0.25); assert.equal(5085 - 3100, 2000 - 15);
});
test("settlement examples", () => {
  assert.equal(new Date(day("30/11/2026")).getUTCDay(), 1);
  assert.equal(E.settlement("us", day("30/11/2026")).date, day("01/12/2026"));
  assert.equal(E.settlement("us", day("01/12/2026")).date, day("02/12/2026")); // Tuesday to Wednesday
  assert.equal(E.settlement("eu", day("01/12/2026")).date, day("03/12/2026")); // Tuesday to Thursday
});
test("returns example", () => {
  near(1.1 * 0.95 - 1, 0.045); near(20900 / 10000 - 1, 1.09);
  const f = (r) => -10000 - 11000 / (1 + r) ** (181 / 365) + 20900 / (1 + r) ** (364 / 365);
  let lo = -0.5, hi = 0.5; for (let i = 0; i < 99; i++) { const m = (lo + hi) / 2; f(m) > 0 ? (lo = m) : (hi = m); }
  assert.equal((lo * 100).toFixed(1), "-0.6"); assert.equal(((-100 / 15500) * 100).toFixed(1), "-0.6");
  near((1200 / 1000) * (900 / 1000) - 1, 0.08);
});
test("bond, tax and currency examples", () => {
  assert.equal((10000 * 0.06 * 60) / 360, 100); assert.equal((50000 * 0.04 * 90) / 360, 500); near(6.3 / 1.05, 6); near(0.25 * 8 + 0.75 * 4, 5);
  near(5000 * 1.085, 5425, 1e-6); near(5000 * 1.079, 5395, 1e-6); assert.equal((80 - 60) / 80, 0.25); assert.equal(60 / 200, 0.3);
});
test("the classification table agrees with the classifier", () => {
  for (const [n, c] of [["Physical Silver ETC", "סחורות"], ["Gold Miners ETF", "מניות"], ["High Yield Bond ETF", 'אג"ח'], ["BMW Finance 3% 2030", 'אג"ח'], ["Autocallable Note on S&P 500", "מוצר מובנה"], ["Growth Buyout Fund L.P.", "אלטרנטיבי"], ["CLO, Class AAA", 'אג"ח'], ["USD Money Market Fund", "לא ודאי"], ["Spot Bitcoin ETF", "אלטרנטיבי"], ["Corporate Bond ETF", 'אג"ח'], ["Capital Protected Note on Gold", "מוצר מובנה"]]) assert.equal(classify(n).cls, c, n);
});
test("every term an article lists exists, and all terms of the official list are taught", () => {
  const used = [...src.matchAll(/terms: \[(.*?)\]/g)].flatMap((m) => JSON.parse("[" + m[1] + "]")), known = TERMS.map((t) => t[0]);
  for (const t of used) assert.ok(known.includes(t), t);
  for (const t of ["Settlement", "Trade Date", "Value Date", "Custodian", "Corporate Action", "Stock Split", "Withholding Tax", "Accrued Interest", "Clean Price", "Dirty Price", "Par Value", "Coupon", "Maturity", "Duration", "Yield to Maturity", "NAV", "Investment Grade", "High Yield", "Money Market", "Structured Note", "Private Credit", "Direct Lending", "Limited Partnership", "Capital Call", "Distribution", "Reconciliation", "Break"]) assert.ok(used.includes(t), t);
});
const pv = (y, n = 3) => [...Array(n)].map((_, i) => (i === n - 1 ? 1050 : 50) / (1 + y) ** (i + 1)), total = (l) => l.reduce((a, b) => a + b, 0);
test("the bond that runs through the bond articles", () => {
  assert.deepEqual(pv(0.07).map((x) => x.toFixed(2)), ["46.73", "43.67", "857.11"]); assert.equal(total(pv(0.07)).toFixed(2), "947.51");
  assert.equal(total(pv(0.03)).toFixed(2), "1056.57"); near(total(pv(0.05)), 1000, 1e-9);
  assert.equal(((52 / 3 + 50) / 974 * 100).toFixed(1), "6.9"); assert.equal((50 / 948 * 100).toFixed(1), "5.3"); assert.equal((5 / 94.75 * 100).toFixed(2), "5.28");
  assert.equal((1000 / 1.07).toFixed(0), "935"); assert.equal((1.07 ** 3).toFixed(4), "1.2250"); assert.equal((40 / 960 * 100).toFixed(2), "4.17");
  const p = pv(0.05); assert.deepEqual(p.map((x, i) => (x * (i + 1)).toFixed(2)), ["47.62", "90.70", "2721.09"]);
  const mac = total(p.map((x, i) => x * (i + 1))) / 1000; assert.equal((mac * 1000).toFixed(2), "2859.41"); assert.equal(mac.toFixed(2), "2.86"); assert.equal((mac / 1.05).toFixed(2), "2.72"); assert.equal(total(pv(0.06)).toFixed(2), "973.27");
});
test("the hand approximations in the yield quiz are close to the real yield", () => {
  const ytm = (n, c, price) => { let lo = 0, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; let v = 1000 / (1 + m) ** n; for (let k = 1; k <= n; k++) v += c / (1 + m) ** k; v > price ? (lo = m) : (hi = m); } return lo * 100; };
  near(ytm(5, 40, 950), 5.13, 0.06); near(ytm(4, 60, 1040), 4.9, 0.06); near(ytm(2, 40, 980), 5.05, 0.05);
});
test("the accrued interest walk-through matches the engine", () => {
  const b = (basis) => E.bond({ settle: day("30/11/2026"), maturity: day("15/09/2030"), coupon: 0.06, freq: 2, basis, clean: 98.4 });
  const x = b("30/360"); assert.equal(E.dmy(x.prev), "15/09/2026"); assert.equal(E.dmy(x.next), "15/03/2027"); assert.equal(x.passed, 75); near(x.accrued, 1.25); near(x.dirty, 99.65, 1e-6);
  assert.equal((b("act/act").accrued * 200).toFixed(2), "251.93"); assert.equal(b("act/act").period, 181); assert.equal((b("act/365").accrued * 200).toFixed(2), "249.86");
  near((20000 * 0.06 * 105) / 360, 350); near(20000 * 0.984, 19680, 1e-6);
});
