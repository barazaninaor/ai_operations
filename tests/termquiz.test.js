import test from "node:test";
import assert from "node:assert/strict";
import { COLUMNS, GROUPS, MOVES } from "../src/learn/glossary.js";
import { find, pickTerms, refs } from "../src/learn/quizzes.js";
import { TERMQ } from "../src/learn/termquiz.js";

test("every glossary term, header and movement has a question with 4 different options", () => {
  assert.deepEqual(TERMQ.filter((x) => x.t).map((x) => x.t).sort(), GROUPS.flatMap((g) => g[1].map((r) => r[0])).sort());
  assert.equal(TERMQ.length, 39 + COLUMNS.length + MOVES.length);
  for (const x of TERMQ) { assert.equal(new Set(x.o).size, 4, x.q + x.line); assert.equal(x.o.length, 4); assert.ok(x.w, x.q); }
  for (const x of TERMQ) for (const m of x.w.matchAll(/([\d.,]+) ([×−+]) ([\d.,]+) = ([\d.,]*\d)/g)) { const [a, b, c] = [m[1], m[3], m[4]].map((s) => +s.replace(/,/g, "")); assert.ok(Math.abs({ "×": a * b, "−": a - b, "+": a + b }[m[2]] - c) < 1e-6, m[0]); assert.equal(+x.o[0].replace(/,/g, ""), c); }
});
test("four quizzes in a row cover all the questions", () => {
  for (let s = 1; s < 50; s++) { let seen = []; const got = new Set();
    for (let k = 0; k < 4; k++) { const p = pickTerms(seen, s * 7 + k); assert.equal(new Set(p.pick).size, 20); p.pick.forEach((r) => { assert.ok(find(r)); got.add(r); }); seen = p.seen; }
    assert.equal(got.size, refs("terms").length); assert.equal(seen.length, 0); }
});
