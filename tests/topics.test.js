import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TERMS } from "../src/data.js";
import { GROUPS } from "../src/learn/glossary.js";

const src = readFileSync(new URL("../src/learn/topics.jsx", import.meta.url), "utf8");
test("every sum on the topics page is right", () => {
  const val = (s) => Function("return " + s.replace(/,/g, "").replaceAll("×", "*").replaceAll("−", "-").replace(/([\d.]+)%/g, "($1/100)"))();
  const all = [...src.matchAll(/(?<=[">])([−\d][\d.,%×−+/ ]*[×/+−][\d.,%×−+/ ]*) = ([−\d.,%]+)/g)];
  assert.ok(all.length >= 20, String(all.length));
  for (const [t, a, b] of all) assert.ok(Math.abs(val(a) - val(b)) < 1e-9, t);
  for (const [a, b] of [[(2000 + 375) / 125, 19], [4200 + 800, 5000], [100000 * 1.085 - 100000 * 1.079, 600], [100 * 120, 12000], [100 * 135, 13500], [1000 * 25, 25000], [2000 - 15, 1985], [1000 * 0.7, 700]]) assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
});
test("every term on the topics page has a definition and an example, and every link has an article", () => {
  const words = JSON.parse(/const WORDS = (\[.*?\]);/.exec(src)[1]), rows = GROUPS.flatMap(([, l]) => l), articles = readFileSync(new URL("../src/learn/articles.jsx", import.meta.url), "utf8");
  assert.equal(words.length, 30);
  for (const w of words) { assert.ok(TERMS.some((t) => t[0] === w), w); assert.ok(rows.some((r) => r[0] === w), w); }
  for (const [, id] of src.matchAll(/art: "(\w+)"|, "(\w+)"\],\n/g)) if (id) assert.ok(articles.includes(`{ id: "${id}"`), id);
});
