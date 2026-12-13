import test from "node:test";
import assert from "node:assert/strict";
import { fleet } from "./fleet.js";
import { drive, parking, exitSpot, fits } from "./physics.js";
import { world } from "../map/world.js";
import m from "../../public/map.json" with { type: "json" };
const flat = { allowed: () => true, surface: () => ({ h: 0 }) };
const initial = { x: 0, z: 0, yaw: 0, h: 0 };
test("Yedi araç için hızlanma, fren, iniş, geri vites ve direksiyon", () => {
  assert.equal(fleet.length, 7);
  for (const spec of fleet) {
    let c = parking(flat, initial, spec);
    for (let i = 0; i < 240; i++) drive(flat, c, spec, 1 / 60, 0, 1, false);
    assert(c.v > 5 && c.v <= spec.top / 3.6);
    assert(!exitSpot(flat, c, spec));
    for (let i = 0; i < 180; i++) drive(flat, c, spec, 1 / 60, 0, 0, true);
    assert.equal(c.v, 0);
    assert(exitSpot(flat, c, spec));
    for (let i = 0; i < 60; i++) drive(flat, c, spec, 1 / 60, 1, -1, false);
    assert(c.v < 0 && c.yaw < 0);
    assert(
      c.travel.length === 4 && c.travel.every((v) => Math.abs(v) <= 0.105),
    );
  }
});
test("Sınırdan geçme ve kapalı tarafa inme engellenir", () => {
  let w = { ...flat, allowed: (x, z) => z > -12 && x >= -1 };
  let c = parking(w, initial, fleet[0]);
  for (let i = 0; i < 60; i++) drive(w, c, fleet[0], 0.05, 0, 1, false);
  assert(c.z > -10 && fits(w, c, fleet[0]));
  assert.equal(c.v, 0);
  assert(exitSpot(w, c, fleet[0]).x > 0);
});
test("Her model dokuz konumda park edilebilir", () => {
  let w = world(m);
  for (let l of m.landmarks) {
    let p = w.spawn(l === m.landmarks[5] ? [2270, -940] : l.p);
    if (l === m.landmarks[5]) p.yaw = Math.atan2(l.p[0] - p.x, p.z - l.p[1]);
    for (let spec of fleet)
      assert(parking(w, p, spec), l.name + " " + spec.name);
  }
});
