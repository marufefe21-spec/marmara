import test from "node:test";
import assert from "node:assert/strict";
import m from "../../public/map.json" with { type: "json" };
import { inside } from "./geo.js";
import { world } from "./world.js";
import { network, navigatorFor } from "./routes.js";
const w = world(m);
test("Kıyı dizini orijinal çokgenle aynı sonucu verir", () => {
  for (let x = -4600; x < 3650; x += 147)
    for (let z = -3300; z < 2760; z += 132)
      assert.equal(w.sea(x, z), inside([x, z], w.water));
});
test("D100 uçları sınır içinde başka yollara bağlanır", () => {
  const count = new Map();
  for (let r of m.roads)
    for (let p of r.path) count.set(p.join(), (count.get(p.join()) || 0) + 1);
  for (let r of m.roads.filter((r) => r.ref === "D-100"))
    for (let p of [r.path[0], r.path.at(-1)])
      if (inside(p, m.border)) assert(count.get(p.join()) > 1);
});
test("Dokuz başlangıçtan diğer sekiz hedefe oyun içi rota bulunur", () => {
  const graph = network(m, w);
  let total = 0;
  for (let a of m.landmarks) {
    let { x, z } = w.spawn(a === m.landmarks[5] ? [2270, -940] : a.p);
    for (let b of m.landmarks) {
      if (a === b) continue;
      let r = graph.route([x, z], b.p);
      assert(r && r.remaining > 0);
      assert(
        r.roads.every(
          (road) => !["trunk", "trunk_link", "busway"].includes(road.kind),
        ),
      );
      assert.equal(r.points.length, r.roads.length + 1);
      total++;
    }
  }
  assert.equal(total, 72);
});
test("Rota ilerleme, varış ve iptal", () => {
  const nav = navigatorFor(m, w);
  let a = m.landmarks[0].p,
    b = m.landmarks[5];
  assert(nav.start(a, b));
  const points = nav.path.points.slice();
  for (let p of points) {
    const result = nav.update(p);
    assert(!result.error);
    if (!nav.active) {
      assert.equal(result.arrived, b.name);
      break;
    }
  }
  assert(!nav.active);
  assert(nav.start(a, b));
  nav.stop();
  assert.equal(nav.update(a), null);
});
