import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/engine.js";
const D = E.date, close = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);

test("numbers and dates", () => {
  assert.equal(E.num("(1,234.50)"), -1234.5); assert.equal(E.num("₪ 5,000"), 5000); assert.ok(Number.isNaN(E.num("abc")));
  assert.equal(E.iso(D("30/11/2026")), "2026-11-30"); assert.ok(Number.isNaN(D("31/02/2026")));
});
test("parse pasted tables", () => {
  const t = E.parseTable("Security\tISIN\tQuantity\tPrice\tCurrency\tMarket Value\nAcme\tUS1\t1,000\t10.5\tUSD\t10,500");
  assert.deepEqual([t[0].name, t[0].isin, t[0].qty, t[0].price, t[0].ccy, t[0].value], ["Acme", "US1", 1000, 10.5, "USD", 10500]);
  const c = E.parseTable('Name,Qty,Price\n"Acme, Inc","1,000",10.5');
  assert.deepEqual([c[0].name, c[0].qty, c[0].price], ["Acme, Inc", 1000, 10.5]);
  const m = E.parseTable("מזהה\tתאריך\tתיאור\tסכום\tמטבע\nA1\t16/11/2026\tדיבידנד\t412.50\tUSD");
  assert.deepEqual([m[0].id, m[0].name, m[0].amount], ["A1", "דיבידנד", 412.5]);
});
const P = (a, b) => E.reconcile([{ name: "X", isin: "1", ...a }], [{ name: "X", isin: "1", ...b }])[0];
test("holdings diagnosis", () => {
  assert.equal(P({ qty: 5, price: 2 }, { qty: 5, price: 2 }).type, "ok");
  assert.match(P({ qty: 1200, price: 45.1 }, { qty: 300, price: 180.4 }).cause, /פיצול ביחס 4:1/);
  assert.match(P({ qty: 150, price: 32 }, { qty: 1500, price: 3.2 }).cause, /פיצול הפוך ביחס 1:10/);
  assert.equal(P({ qty: 8000, price: 4215, ccy: "ILA" }, { qty: 8000, price: 42.15, ccy: "ILS" }).type, "conv");
  assert.equal(P({ qty: 2000, price: 1890, value: 37800 }, { qty: 2000, price: 18.9, value: 3780 }).type, "real");
  assert.equal(P({ name: "Harbor 5.25% 2031", qty: 2e5, price: 101.35 }, { name: "Harbor 5.25% 2031", qty: 2e5, price: 99.6 }).type, "conv");
  assert.equal(P({ qty: 400, price: 62 }, { qty: 650, price: 62 }).type, "timing");
  assert.match(P({ qty: 100, price: 10, value: 1085 }, { qty: 100, price: 10, value: 1079 }).cause, /שער חליפין/);
  assert.match(E.reconcile([{ name: "Aurora Fund A", isin: "A", qty: 1, price: 1 }], [{ name: "Aurora Fund I", isin: "B", qty: 1, price: 1 }])[0].cause, /ISIN שונה/);
});
test("cash movements", () => {
  const d = D("16/11/2026"), r = E.reconcileMoves(
    [{ id: 1, date: d, amount: 412.5 }, { id: 2, date: d, amount: -100 }, { id: 3, date: d, amount: -100 }, { id: 4, date: d, amount: 50 }],
    [{ id: 9, date: d, amount: 550 }, { id: 8, date: d, amount: -100 }, { id: 7, date: d + E.DAY, amount: 50 }]);
  assert.deepEqual(r.map((x) => x.type).sort(), ["ok", "real", "real", "timing"]);
  assert.ok(r.some((x) => /25%/.test(x.cause)) && r.some((x) => /כפולה בבנק/.test(x.cause)));
  close(r.reduce((s, x) => s + x.diff, 0), 262.5 - 500);
});
test("returns", () => {
  const r = E.returns({ t0: D("30/06/2026"), v0: 1e6, t1: D("30/09/2026"), v1: 1.3e6, flows: [{ t: D("10/08/2026"), amount: 2e5, before: 1.05e6 }] });
  close(r.twr, 0.092); assert.ok(r.exact);
  close(E.xirr([{ t: D("2025-01-01"), cf: -100 }, { t: D("2026-01-01"), cf: 110 }]), 0.1, 1e-9);
  const q = E.returns({ t0: D("30/06/2026"), v0: 1e6, t1: D("30/09/2026"), v1: 1.3e6, flows: [{ t: D("10/08/2026"), amount: 2e5, before: NaN }] });
  assert.ok(!q.exact); close(q.twr, q.dietz.r); close(q.dietz.r, 1e5 / (1e6 + (2e5 * 51) / 92));
});
test("bonds", () => {
  const b = E.bond({ settle: D("2026-01-15"), maturity: D("2036-01-15"), coupon: 0.05, freq: 2, ytm: 0.05 });
  close(b.clean, 100, 1e-9); close(b.accrued, 0); close(b.mod, 7.7946, 1e-3);
  const e = 1e-4, p = (y) => E.bond({ settle: D("2026-04-01"), maturity: D("2036-01-15"), coupon: 0.05, freq: 2, ytm: y }).dirty;
  const c = E.bond({ settle: D("2026-04-01"), maturity: D("2036-01-15"), coupon: 0.05, freq: 2, ytm: 0.06 });
  close(-(p(0.06 + e) - p(0.06 - e)) / 2 / e / p(0.06), c.mod, 1e-4);
  close((p(0.06 + e) + p(0.06 - e) - 2 * p(0.06)) / e / e / p(0.06), c.conv, 1e-2);
  close(E.bond({ settle: D("2026-04-01"), maturity: D("2036-01-15"), coupon: 0.05, freq: 2, clean: c.clean }).ytm, 0.06, 1e-9);
  close(E.bond({ settle: D("30/11/2026"), maturity: D("30/07/2031"), coupon: 0.0525, freq: 2, clean: 99.6 }).accrued, 1.75);
  close(E.bond({ settle: D("2026-01-15"), maturity: D("2031-01-15"), coupon: 0, freq: 0, ytm: 0.04 }).mac, 5, 1e-9);
});
test("settlement", () => {
  const s = (m, d, h) => E.iso(E.settlement(m, D(d), h).date);
  assert.equal(s("il", "2026-10-30"), "2026-11-01"); assert.equal(s("il", "2026-10-29"), "2026-10-30");
  assert.equal(s("us", "2026-10-30"), "2026-11-02"); assert.equal(s("eu", "2026-09-29"), "2026-10-01");
  assert.equal(s("eu", "2027-10-12"), "2027-10-13"); assert.ok(E.settlement("il", D("2026-11-01")).error);
});
test("corporate actions", () => {
  close(E.rights({ qty: 1000, price: 10, sub: 7, a: 1, b: 4 }).terp, 9.4);
  const s = E.spinoff({ qty: 2000, cost: 60000, parent: 38, child: 24, ratio: 0.25 });
  close(s.parentCost + s.childCost, 60000); close(s.share, 76000 / 88000);
});
test("redaction", () => {
  const r = E.redact("הלקוח משה לוי, ת.ז. 123456782, חשבון 12-345-678901, שווי 1,250,000 moshe@x.com 052-1234567", ["משה לוי"]);
  assert.equal(r.text, "הלקוח [לקוח 1], ת.ז. [ת.ז.], חשבון [חשבון], שווי 1,250,000 [אימייל] [טלפון]");
});
test("1,000 against 1,500 is timing, 200 against 100 may be a duplicate", () => {
  assert.equal(P({ qty: 1000, price: 41 }, { qty: 1500, price: 41 }).type, "timing");
  assert.equal(P({ qty: 200, price: 41 }, { qty: 100, price: 41 }).type, "check");
});
test("the bond of the rate tool matches the numbers in the articles", () => {
  const p = (c, y, r) => E.bond({ settle: D("2026-12-01"), maturity: D(`${2026 + y}-12-01`), coupon: c / 100, freq: 1, ytm: r / 100 });
  close(p(5, 3, 7).clean, 94.751, 1e-3); close(p(5, 3, 3).clean, 105.657, 1e-3); close(p(5, 3, 6).clean, 97.327, 1e-3);
  close(p(5, 3, 5).mac, 2.859, 1e-3); close(p(5, 3, 5).mod, 2.723, 1e-3); close(p(0, 10, 5).mac, 10, 1e-9); close(p(5, 3, 5).accrued, 0);
  for (let y = 1; y <= 30; y++) for (const c of [0, 5, 10]) for (const r of [0, 3, 13]) { const b = p(c, y, r); assert.ok([b.clean, b.mod, b.mac].every(Number.isFinite), [c, y, r].join()); }
});
test("short calculators: every sample question gets its answer", async () => {
  const { compute, defaults } = await import("../src/calc.js"), { PAGES } = await import("../src/quick.js"), { BONDS } = await import("../src/bonds.js"), all = [...PAGES, ...BONDS].flatMap((p) => p[3]);
  const want = { trade: 7500, total: 12300, position: 39400, unit: 24, nav: 15, commit: 120000, called: 30000, noi: 65000, gap: 250, cash: 7000, split: [1200, 30, 20], swap: 300, rights: 2250, net: 450, rate: 30, gross: 400, fx: 6720, fxrate: 1.11, fxgap: 1600,
    coupon: 2100, gain: [9400, 600], price: 105.2421, current: 4.5, ytm: 4.6392, pv: 3000, spread: 210, linked: 33, convert: 1160, accrued: 500, dirty: [98.2, 29460], dates: ["15/09/2026", 75], gapdays: 40, change: [-2, -6000], mod: 6, mix: 4.5, mac: 2.85, simple: 5, profit: 20000, twr: 7.1, mwr: [5, 5, 7476], chain: -4, dietz: 4,
    bmoney: 68600, bpct: [96.5, "ניכיון"], bface: [62000, 62500, 49600, 400], bstate: [300, "פרמיה"], bmove: [-2500, -2.55102, -2.5], bavg: 96.8, bidask: [250, 0.5, 99.35], bfx: [10670, 9700],
    cpnpay: [180, 360], cpnrate: 4.5, schedule: [11200, 1200, 4], countcp: [6, "15/12/2026", 14], float: [1425, 5.7], cpntax: [375, 125], amort: [240, 6000],
    days: [75, 76], acc100: 1.25, accmoney: 250, clean: 98.4, pay: 19940, share: [250, 350], basis: [250, 251.93370, 249.86301],
    currentp: 4.210526, holding: 7.368421, zeroy: 5.409255, bill: [1.522843, 4.7044], addspread: 5.9, bp: [0.25, 500], fv: 1157.625, ytax: 3.75, real: 2.941176, eff: 6.09,
    fullmac: [2.859410, 2.723248, 100], tomac: 5.15, newprice: 92.15, bpmove: [-7500, -1.5], dv01: 500, finddur: 6, finddy: 0.5, floatdur: 0.25, target: 50, cushion: 1.25, convex: -12.8,
    index: 5400, recover: [27500, 17500], fxret: 0.88, eloss: 1200, call: 3.414634, cprem: 7.758621 };
  assert.deepEqual(all.map((c) => c.id).sort(), Object.keys(want).sort());
  for (const c of all) { const r = compute(c, defaults(c)); assert.deepEqual(r.miss, [], c.id);
    [want[c.id]].flat().forEach((w, i) => (typeof w === "string" ? assert.equal(r.out[i][1], w, c.id) : close(r.out[i][1], w, 1e-3)));
    // every written calculation must really add up, and every number in the question must be on the form or in the answer
    for (const [t, x] of r.how) { assert.ok(!/NaN|–|undefined/.test(t + x), c.id + x); if (!x || x.startsWith("=")) continue;
      const [a, b] = x.split(" = ").map((y) => Function("return " + y.replace(/,/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\^/g, "**").replace(/([\d.]+)%/g, "($1/100)"))());
      assert.ok(Math.abs(a - b) <= 0.0051 * Math.max(1, Math.abs(b) / 100), c.id + ": " + x); }
    assert.ok(compute(c, Object.fromEntries(c.f.map(([k]) => [k, ""]))).miss.length, c.id); }
});
test("a portfolio of any number of bonds", async () => {
  const { compute, defaults, dropRow } = await import("../src/calc.js"), { BONDS } = await import("../src/bonds.js"), c = BONDS.flatMap((p) => p[3]).find((x) => x.id === "mix");
  const v = { ...defaults(c), n: 40 }; close(compute(c, v).out[0][1], 4.5); // empty rows wait
  for (let i = 3; i <= 40; i++) Object.assign(v, { ["w" + i]: "100", ["d" + i]: "2" });
  close(compute(c, v).out[0][1], (240 + 210 + 38 * 200) / 3900);
  assert.equal(compute(c, { ...v, d7: "" }).miss.length, 1);
  const d = dropRow(c, { ...defaults(c), n: 3, w3: "100", d3: "9" }, 1); assert.deepEqual([d.n, d.w1, d.d1, d.w2, d.d2, d.w3], [2, "70", "3", "100", "9", undefined]); close(compute(c, d).out[0][1], (210 + 900) / 170);
  assert.equal(compute(c, dropRow(c, d, 2)).out[0][1], 3);
});
test("MWR with any number of deposits and withdrawals", async () => {
  const { compute, defaults } = await import("../src/calc.js"), { PAGES } = await import("../src/quick.js"), c = PAGES.flatMap((p) => p[3]).find((x) => x.id === "mwr"), base = defaults(c);
  close(compute(c, { ...base, t1: "", w1: "", b: "110,000" }).out[0][1], 10, 1e-6); // no flows at all
  // half a year, two deposits and a withdrawal: the same answer as the full return tool
  const day = E.date, v = { from: "2026-01-01", to: "2026-07-01", a: "10,000", b: "11,300", n: 4, t1: "2026-02-10", w1: "5,000", t2: "2026-04-01", w2: "-4,000", t3: "", w3: "", t4: "2026-05-20", w4: "1,000" };
  const R = E.returns({ t0: day(v.from), t1: day(v.to), v0: 10000, v1: 11300, flows: [["2026-02-10", 5000], ["2026-04-01", -4000], ["2026-05-20", 1000]].map(([d, amount]) => ({ t: day(d), amount, before: NaN })) }), r = compute(c, v);
  close(r.out[0][1], R.mwr * 100, 1e-9); close(r.out[1][1], R.irr * 100, 1e-9); assert.equal(r.out[2][1], -700); assert.ok(r.out[0][1] < 0);
  assert.equal(compute(c, { ...v, t2: "2025-04-01" }).miss.length, 1);
  assert.equal(compute(c, { ...v, w2: "" }).miss.length, 1);
  assert.equal(compute(c, { ...v, to: "2025-07-01" }).miss.length, 1);
});
test("inside or outside the portfolio", () => {
  const w = { ext: ["הפקדת לקוח", "משיכת לקוח לרכישת דירה", "משיכה לקניית דירה", "תשלום ללקוח", "העברה לבנק אחר של הלקוח", "Withdrawal"], int: ["קופון מאג\"ח Cobalt", "קניית קרן סל", "רכישת מניות", "דמי ניהול", "דמי משמרת", "עמלת קנייה", "ניכוי מס במקור על דיבידנד בתיק"], ask: ["קריאה לכסף מקרן פרטית", "העברה בין חשבונות"] };
  for (const [k, l] of Object.entries(w)) for (const x of l) assert.equal(E.classifyFlow(x).type, k, x);
  const d = E.date, R = E.returns({ t0: d("2026-03-31"), v0: 800000, t1: d("2026-06-30"), v1: 1020000, flows: [{ t: d("2026-05-20"), amount: 160000, before: 840000 }] });
  close(R.twr, 0.071, 1e-9); assert.equal(R.gain, 60000); assert.ok(R.exact);
});
test("a copied value is ready for Excel", async () => {
  const { cell, clean, group, result, sheetHtml } = await import("../src/clean.js");
  for (const [a, b] of [["1,020,000.00", "1,020,000.00"], ["1020000", "1,020,000"], ["−308922.79", "-308,922.79"], ["−6.87%", "-6.87%"], ["(−4,000)", "-4,000"], ["(300)", "-300"], ["+1.5%", "1.5%"], ["15/12/2026", "15/12/2026"], ["ניכיון", "ניכיון"], ["T+1", "T+1"]]) assert.equal(clean(a), b);
  for (const [a, b] of [["2000000", "2,000,000"], ["-90000", "-90,000"], ["20,00000.5", "2,000,000.5"], ["1234.56789", "1,234.56789"], ["1,", "1"], ["1.", "1."], ["", ""], ["-", "-"], ["30/11/2026", "30/11/2026"], ["US00NW000011", "US00NW000011"]]) assert.equal(group(a), b);
  const h = sheetHtml("א\t1,200\t300\t=B1-C1\n=DATE(2026,3,31)\t500.00\t=B2/B1-1\t=SUM(B1:B2)\t2 < 3");
  assert.deepEqual([...h.matchAll(/<td(.*?)>/g)].map((x) => x[1].replace(/ style='mso-number-format:"|"'|\\/g, "")), ["", "#,##0", "#,##0", "#,##0", "", "#,##0.00", "0.00%", "#,##0.00", ""]); assert.ok(h.includes("2 &lt; 3"));
  assert.equal(cell(1020000), "1,020,000.00"); assert.equal(cell(1200, 0), "1,200"); assert.equal(cell(NaN), "");
  assert.equal(result("30 × 8 + 70 × 3 = 450"), "450"); assert.equal(result("=XIRR(B1:B3,A1:A3)"), "=XIRR(B1:B3,A1:A3)");
});
test("the skill for download", async () => {
  await import("../scripts/skill.mjs");
  const { readFileSync, existsSync } = await import("node:fs"), at = (x) => new URL("../" + x, import.meta.url), dir = "skill/investment-operations/";
  const s = readFileSync(at(dir + "SKILL.md"), "utf8").replaceAll("\r\n", "\n"), [, name, about] = s.match(/^---\nname: ([a-z-]+)\ndescription: (.+)\n---\n/);
  assert.equal(name, "investment-operations"); assert.ok(about.length <= 200, `description: ${about.length}`);
  const refs = [...new Set(s.match(/(references|scripts)\/[\w-]+\.(md|py)/g))], one = readFileSync(at("public/skill/investment-operations.md"), "utf8");
  assert.equal(refs.length, 8);
  for (const r of refs) { assert.ok(existsSync(at(dir + r)), r); assert.ok(one.includes("# קובץ: " + r), r); }
  assert.equal(readFileSync(at("public/skill/investment-operations.zip")).readUInt32LE(0), 0x04034b50);
  const g = readFileSync(at("public/skill/investment-operations-gemini.zip")); assert.equal(g.readUInt32LE(0), 0x04034b50); assert.ok(!g.includes("ops.py"));
});
