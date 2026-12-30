import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/engine.js";
import { EXAMS, reconText, table } from "../src/learn/exams.js";
import { DRILLS } from "../src/learn/drills.js";
import { classify } from "../src/data.js";

for (const x of EXAMS) {
  test(x.title, () => {
    const all = x.rows.flatMap((r) => [r.bank, r.book]).filter(Boolean);
    for (const [name, , q, p, c, v] of all) if (!/EUR\)|Kinneret|נמל/.test(name)) {
      const bond = /%/.test(name);
      assert.ok(Math.abs((q * p) / (c === "ILA" || bond ? 100 : 1) - v) < 0.01, name);
    }
    // the calculators must reach the same conclusion on rows that need no trade date
    const rec = E.reconcile(E.parseTable(table(x, "bank")), E.parseTable(table(x, "book")));
    for (const r of x.rows) {
      if (!r.bank || !r.book || /Cash|L\.P\./.test(r.bank[0])) continue;
      const got = rec.find((g) => g.bank?.name === r.bank[0]);
      assert.equal(got.type, r.key[0], r.bank[0] + ": " + got.cause);
    }
    // the cash gap equals the movements
    const mv = x.moves.split("\n").slice(1).map((l) => l.split("\t")).map((c) => ({ side: c[0], amount: E.num(c.at(-2)), ccy: c.at(-1) }));
    for (const r of x.rows.filter((r) => r.bank && /Cash/.test(r.bank[0]))) {
      const ccy = r.bank[4], sum = mv.filter((m) => m.ccy === ccy).reduce((s, m) => s + (m.side === "בנק" ? 1 : -1) * m.amount, 0);
      assert.ok(Math.abs(sum - (r.bank[5] - r.book[5])) < 0.01, `${ccy} ${sum}`);
    }
    for (const f of x.ret.flows) { const c = E.classifyFlow(f[1]).type; assert.ok(c === "ask" || c === (f[4] ? "ext" : "int"), f[1]); }
    for (const [n, ok] of x.cls) assert.ok(ok.includes(classify(n).cls), `${n} => ${classify(n).cls}`);
    const R = solve(x.ret); console.log(x.id, (R.twr * 100).toFixed(4), (R.mwr * 100).toFixed(4), (R.irr * 100).toFixed(4), R.exact);
  });
}
const solve = (r) => E.returns({ t0: E.date(r.d0), v0: r.v0, t1: E.date(r.d1), v1: r.v1, flows: r.flows.filter((f) => f[4]).map((f) => ({ t: E.date(f[0]), amount: f[2], before: f[3] ?? NaN })) });
test("drills always have a finite answer", () => {
  for (const d of DRILLS) for (let i = 0; i < 300; i++) { const q = d.make(); assert.ok(typeof q.a === "string" ? q.a : Number.isFinite(q.a), d.name + JSON.stringify(q)); assert.ok(!/NaN|undefined/.test(q.q + q.why), d.name + q.q + q.why); }
});
test("the full copy names both tables and the report date", () => {
  for (const x of EXAMS) {
    const t = reconText(x), at = (s) => { const i = t.indexOf(s); assert.ok(i >= 0, x.id + ": " + s); return i; };
    assert.ok(at("תאריך הדוח: " + x.date) < at("דוח הבנק:\n" + table(x, "bank")) && at("דוח הבנק:") < at("ספרי המשרד:\n" + table(x, "book")) && at("ספרי המשרד:") < at("תנועות:\n" + x.moves));
    assert.ok(!/undefined|NaN/.test(t));
  }
});
