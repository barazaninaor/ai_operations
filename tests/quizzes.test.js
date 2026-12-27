import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "../src/engine.js";
import { classify } from "../src/data.js";
import { TERMQ } from "../src/learn/termquiz.js";
import { EXTRA, QUIZZES, find, refs, shuffle } from "../src/learn/quizzes.js";

const all = Object.entries(QUIZZES).flatMap(([t, z]) => z.qs.map((x) => [t, x]));
const TOK = "\\(*−?\\d(?:[\\d.,]*\\d)?%?\\)*", RUN = new RegExp(`${TOK}(?:\\s?[×÷=−+]\\s?${TOK})+`, "g");
const calc = (s) => Function("return " + s.replace(/,/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/([\d.]+)%/g, "($1/100)"))();

test("every article has a quiz, in the same order", () => {
  const ids = [...readFileSync(new URL("../src/learn/articles.jsx", import.meta.url), "utf8").matchAll(/\{ id: "(\w+)", part:/g)].map((m) => m[1]);
  assert.deepEqual(Object.keys(QUIZZES), ids);
});
test("questions are well formed", () => {
  assert.equal(new Set(all.map(([, x]) => x.q)).size, all.length);
  for (const [t, x] of all) {
    assert.equal([x.o, x.open, x.a].filter((v) => v !== undefined).length, 1, x.q);
    if (x.o) { assert.equal(x.o.length, 4, x.q); assert.equal(new Set(x.o).size, 4, x.q); }
    if (x.open) assert.equal(x.c.length, 4); else assert.ok(x.w, x.q);
    if (typeof x.a === "number") assert.ok([x.a, x.a * 100].some((n) => x.w.replace(/−/g, "-").replace(/,/g, "").includes(String(+n.toFixed(4)))), `${t}: ${x.q} ${x.a}`);
  }
});
test("every calculation in the explanations is right", () => {
  let n = 0;
  for (const [, x] of all) for (const m of (x.w || "").matchAll(RUN)) { if (!m[0].includes("=")) continue;
    const s = m[0].split("=").map(calc); n++;
    for (const v of s) assert.ok(Math.abs(v - s[0]) < 1e-6, m[0] + " in " + x.q); }
  console.log(n, "calculations,", all.length, "questions"); assert.ok(n > 50);
});
test("settlement dates match the engine", () => {
  for (const [, x] of all) if (x.market) assert.equal(E.dmy(E.settlement(x.market[0], E.date(x.market[1])).date), x.a);
});
test("classification answers agree with the classifier", () => {
  for (const x of QUIZZES.classify.qs) { const n = x.q.match(/^(?:לאיזה אפיק שייך )?([A-Z][^?.]*(?:\.P\.|\.\d+% \d+)?)/)?.[1]; if (!n || !x.o) continue;
    assert.ok(x.o[0].replace("״", '"').startsWith(classify(n).cls), `${n}: ${classify(n).cls} / ${x.o[0]}`); }
});
test("the reconciliation case adds up", () => {
  const rows = QUIZZES.recon.tables[0].rows.map((r) => r.map(E.num)), sum = (j) => rows.slice(0, 5).reduce((s, r) => s + r[j], 0);
  assert.equal(sum(3), rows[5][3]); assert.equal(sum(6), rows[5][6]); assert.equal(rows[5][3] - rows[5][6], 700);
  for (const [i, k] of [[0, 1], [1, 1], [2, 100], [3, 1]]) { assert.equal((rows[i][1] * rows[i][2]) / k, rows[i][3]); assert.equal((rows[i][4] * rows[i][5]) / k, rows[i][6]); }
});
test("the mixed quiz has 20 different stand-alone questions", () => {
  for (let s = 0; s < 200; s++) { const r = refs("mix", s * 9973); assert.equal(new Set(r).size, 20); for (const y of r) { const x = find(y); assert.ok(!x.k && !x.open && !x.x && !y.startsWith("ytm.")); } }
  const first = [0, 0, 0, 0]; for (let s = 0; s < 4000; s++) first[shuffle([0, 1, 2, 3], s * 7919).indexOf(0)]++;
  for (const c of first) assert.ok(c > 700, first.join());
});
test("day counts match the engine", () => {
  for (const [, x] of all) if (x.days) assert.equal(E.days360(E.date(x.days[0]), E.date(x.days[1])), x.a);
});
test("every question sits in exactly one quiz, and enrichment never in a core one", () => {
  const core = [...Object.keys(QUIZZES).filter((t) => !QUIZZES[t].x), "terms"].flatMap((t) => refs(t)), extra = Object.keys(EXTRA).flatMap((t) => refs(t));
  assert.equal(new Set([...core, ...extra]).size, core.length + extra.length); assert.equal(core.length + extra.length, all.length + TERMQ.length);
  for (const r of core) assert.ok(!find(r).x && !r.startsWith("ytm."), r);
});
