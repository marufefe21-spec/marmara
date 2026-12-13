import RBush from "rbush";
import { height } from "../terrain/index.js";
import { inside, edges, box, bounds, segment } from "./geo.js";
export function world(m) {
  const tree = new RBush(),
    cuts = new RBush(),
    blocks = new RBush();
  const coast = m.coasts.map((c) => c.slice());
  while (true) {
    const a = coast.find((a) =>
      coast.some((b) => a !== b && a.at(-1).join() === b[0].join()),
    );
    if (!a) break;
    const b = coast.find((b) => a !== b && a.at(-1).join() === b[0].join());
    a.push(...b.slice(1));
    coast.splice(coast.indexOf(b), 1);
  }
  const shore = coast.sort((a, b) => b.length - a.length)[0];
  const water = [...shore, [shore.at(-1)[0], 9000], [shore[0][0], 9000]];
  // Each ray can only intersect edges spanning its strip.
  function indexedPolygon(points) {
    const bands = new Map();
    for (let i = 0; i < points.length; i++) {
      const [a, b] = points[i],
        [c, d] = points[(i + 1) % points.length];
      if (b === d) continue;
      for (
        let k = Math.floor(Math.min(b, d) / 32);
        k <= Math.floor(Math.max(b, d) / 32);
        k++
      ) {
        if (!bands.has(k)) bands.set(k, []);
        bands.get(k).push({ a, b, c, d });
      }
    }
    return (x, z) => {
      let hit = false;
      for (let { a, b, c, d } of bands.get(Math.floor(z / 32)) || []) {
        if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit;
      }
      return hit;
    };
  }
  const sea = indexedPolygon(water),
    within = indexedPolygon(m.border);
  const base = (x, z) => Math.max(0.4, height(m.dem, x, z));
  for (let b of m.buildings) {
    let entry = { ...bounds(b.path), b };
    blocks.insert(entry);
    tree.insert({ ...box(...b.path[0], 0), b });
  }
  for (let p of m.parks) tree.insert({ ...box(...p[0], 0), park: p });
  const grouped = new Map();
  for (let r of m.roads) {
    let length = 0,
      dist = [0];
    edges(r.path, ([x, z], [u, v]) => {
      length += Math.hypot(x - u, z - v);
      dist.push(length);
    });
    r.path.forEach((p, i) => {
      let list = grouped.get(p.join()) || [];
      list.push({ r, i });
      grouped.set(p.join(), list);
    });
    r.dist = dist;
    r.length = length;
  }
  for (let r of m.roads) {
    let offset = Math.sign(r.layer) * Math.min(12, Math.abs(r.layer) * 6);
    let ends = [r.path[0], r.path.at(-1)].map((p) =>
      grouped.get(p.join()).some((e) => e.r !== r && e.r.layer === r.layer),
    );
    let lift = (d) =>
      offset *
      Math.min(1, ends[0] ? 1 : d / 28, ends[1] ? 1 : (r.length - d) / 28);
    edges(r.path, (a, b, i) => {
      let n = Math.ceil((r.dist[i] - r.dist[i - 1]) / 6);
      for (let j = 0; j < n; j++) {
        function point(t) {
          let x = a[0] + (b[0] - a[0]) * t,
            z = a[1] + (b[1] - a[1]) * t;
          return [x, z, lift(r.dist[i - 1] + (r.dist[i] - r.dist[i - 1]) * t)];
        }
        let p = point(j / n),
          q = point((j + 1) / n);
        let e = { ...box(p[0], p[1], 0), p, q, r };
        tree.insert(e);
        if (offset < 0)
          cuts.insert({ ...e, ...bounds([p, q], r.width / 2 + 4) });
      }
    });
  }
  function ground(x, z) {
    let y = base(x, z);
    for (let { p, q, r } of cuts.search(box(x, z, 0))) {
      let [d, t] = segment([x, z], p, q);
      if (d < r.width / 2 + 3)
        y = Math.min(y, base(x, z) + p[2] * (1 - t) + q[2] * t - 0.15);
    }
    return y;
  }
  function allowed(x, z) {
    return (
      within(x, z) &&
      !sea(x, z) &&
      !blocks
        .search(box(x, z, 0.4))
        .some(
          ({ b }) =>
            inside([x, z], b.path) && !b.holes.some((h) => inside([x, z], h)),
        )
    );
  }
  function surface(x, z, last) {
    let best = Infinity,
      h = ground(x, z),
      street = "";
    for (let { p, q, r } of tree.search(box(x, z, 22))) {
      if (!r) continue;
      let [d, t] = segment([x, z], p, q);
      if (d > r.width / 2 + 0.4) continue;
      let y = base(x, z) + p[2] * (1 - t) + q[2] * t + 0.13;
      let cost = Math.abs(y - last) + d * 0.03;
      if (cost < best) {
        best = cost;
        h = y;
        street = r.name || r.ref || "";
      }
    }
    return { h, street };
  }
  function spawn([x, z]) {
    let best = Infinity,
      result;
    for (let { p, q, r } of tree.search(box(x, z, 600))) {
      if (!r || r.layer) continue;
      let d = Math.hypot(x - p[0], z - p[1]) + (r.major ? 0 : 35);
      if (d < best && allowed(...p)) {
        best = d;
        result = {
          x: p[0],
          z: p[1],
          h: base(...p),
          yaw: Math.atan2(q[0] - p[0], p[1] - q[1]),
        };
      }
    }
    if (!result) throw Error("Yol bulunamadı");
    return result;
  }
  return { tree, water, sea, base, ground, allowed, surface, spawn };
}
