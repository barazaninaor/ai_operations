import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { VIDEOS } from "../src/learn/video-lines.js";
import { TIMES } from "../src/learn/video-times.js";

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
test("every video has scenes, a recording, matching timing, and sits in an article", () => {
  const scenes = read("src/learn/scenes.jsx").split("export const SCENES")[1], art = read("src/learn/articles.jsx");
  for (const [id, v] of Object.entries(VIDEOS)) {
    assert.equal(scenes.match(new RegExp(id + ": \\[(.*?)\\]"))[1].split(",").length, v.shots.length, id);
    assert.equal(TIMES[id].length, v.shots.flat().length + 1, id); assert.deepEqual([...TIMES[id]].sort((a, b) => a - b), TIMES[id]);
    assert.ok(TIMES[id].at(-1) >= 40 && TIMES[id].at(-1) <= 90, id + TIMES[id].at(-1));
    assert.ok(existsSync(new URL(`../public/voice/${id}.mp3`, import.meta.url))); assert.ok(art.includes(`<Video id="${id}" />`), id);
  }
});
test("calculations written in the scenes are right", () => {
  let n = 0;
  for (const m of read("src/learn/scenes.jsx").matchAll(/>([\d.,%]+(?: [×÷+−] [\d.,%]+)+) = ([\d.,]+%?)</g)) {
    const js = (s) => Function("return " + s.replace(/,/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/([\d.]+)%/g, "($1/100)"))(), pct = m[2].endsWith("%"), dec = (m[2].replace("%", "").split(".")[1] || "").length + (pct ? 2 : 0);
    n++; assert.ok(Math.abs(js(m[1]) - js(m[2])) <= 0.5 * 10 ** -dec + 1e-9, m[0]);
  }
  assert.ok(n >= 14, String(n));
});
