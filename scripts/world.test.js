import test from "node:test";
import assert from "node:assert/strict";
import m from "../public/map.json" with { type: "json" };
import { world } from "../src/map/world.js";
import { inside, segment } from "../src/map/geo.js";
const w = world(m);
test("Dokuz varış noktası karada ve sınır içinde", () => {
  assert.equal(m.landmarks.length, 9);
  for (let l of m.landmarks) {
    let { x, z, h } = w.spawn(l.p);
    assert(w.allowed(x, z) && Number.isFinite(h));
    assert(Math.hypot(x - l.p[0], z - l.p[1]) < 400);
  }
});
test("Kıyı ve plato", () => {
  let heights = m.landmarks.map((l) => w.spawn(l.p).h);
  assert(heights[2] - heights[0] > 120 && heights[5] - heights[8] > 90);
  assert(
    inside([-3500, 0], m.border) && w.sea(-3500, 0) && !w.allowed(-3500, 0),
  );
  assert(!w.allowed(4400, -1900));
});
test("D100, katmanlar ve adlar", () => {
  assert(m.roads.some((r) => r.ref === "D-100"));
  assert(m.roads.some((r) => r.tunnel && r.layer < 0));
  assert(m.roads.some((r) => r.bridge && r.layer > 0));
  assert(m.buildings.every((b) => b.h > 0 && b.levels > 0 && b.color));
  assert(m.buildings.some((b) => b.name === "Migros AVM"));
  assert(m.buildings.some((b) => b.signs.length));
});
test("Şerit izdüşümü", () =>
  assert.deepEqual(segment([2, 4], [0, 0], [4, 0]), [4, 0.5, 2, 0]));
