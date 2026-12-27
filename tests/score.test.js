import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { EXAMS } from "../src/learn/exams.js";

test("a full set of right answers scores 100", async () => {
  const s = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
  try {
    const { score } = await s.ssrLoadModule("/src/learn/exam.jsx");
    for (const x of EXAMS) {
      const R = score(x, {}).R, all = (l) => l.map(() => true), a = { type: x.rows.map((r) => r.key[0]), rootOk: all(x.rows), ext: x.ret.flows.map((f) => (f[4] ? "ext" : "int")),
        twr: (R.twr * 100).toFixed(4), mwr: (R.mwr * 100).toFixed(4), cls: x.cls.map((c) => c[1][0]), ai: x.ai.map((c) => (c[1] ? "bad" : "good")), privOk: all(x.privacy[2]), msgOk: all(x.msg[2]), engOk: all(x.eng[2]) };
      assert.ok(Math.abs(score(x, a).total - 100) < 1e-6, x.id + " " + score(x, a).total);
    }
  } finally { await s.close(); }
});
