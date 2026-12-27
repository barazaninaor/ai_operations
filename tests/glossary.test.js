import test from "node:test";
import assert from "node:assert/strict";
import { TERMS } from "../src/data.js";
import { COLUMNS, GROUPS, MOVES } from "../src/learn/glossary.js";
import { QUIZZES } from "../src/learn/quizzes.js";

const rows = GROUPS.flatMap((g) => g[1]), names = rows.map((r) => r[0]);
test("the glossary covers every known term once", () => {
  assert.deepEqual([...names].sort(), TERMS.map((t) => t[0]).sort());
  for (const r of [...rows, ...COLUMNS, ...MOVES]) assert.ok(r.slice(0, -1).every(Boolean), r[0]);
  for (const r of rows) { assert.equal(r.length, 5, r[0]); assert.ok(r[4] === null || QUIZZES[r[4]], r[0]); }
});
test("the terms on the official list are all here", () => {
  for (const t of "Settlement · Trade Date · Value Date · Custodian · Corporate Action · Stock Split · Withholding Tax · Accrued Interest · Clean Price · Dirty Price · Par Value · Coupon · Maturity · Duration · Yield to Maturity · NAV · Investment Grade · High Yield · Money Market · Structured Note · Private Credit · Direct Lending · Limited Partnership · Capital Call · Distribution · Reconciliation · Break · NOI · CapEx · Rent Roll".split(" · ")) assert.ok(names.includes(t), t);
});
test("the yield example is right for a bond of about five years", () => {
  const price = (y, n) => { let p = 100 / (1 + y / 2) ** n; for (let i = 1; i <= n; i++) p += 2 / (1 + y / 2) ** i; return p; };
  assert.ok(Math.abs(price(0.0468, 10) - 97) < 0.05, String(price(0.0468, 10)));
});
