import * as T from "three";
import { edges, segment, box } from "./geo.js";
const mat = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
});
const colors = new Map();
function batch() {
  const pos = [],
    col = [];
  function tri(a, b, c, color) {
    if (!colors.has(color))
      colors.set(color, new T.Color(color.replaceAll(" ", "")).toArray());
    let rgb = colors.get(color);
    pos.push(...a, ...b, ...c);
    col.push(...rgb, ...rgb, ...rgb);
  }
  function quad(a, b, c, d, t) {
    tri(a, b, c, t);
    tri(a, c, d, t);
  }
  function mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return new T.Mesh(g, mat);
  }
  return { quad, tri, mesh };
}
const up = ([x, y, z], n) => [x, y + n, z];
function building(g, b, w, near, group) {
  const rings = [b.path, ...b.holes].map((p) =>
    p.slice(0, -1).map(([x, z]) => new T.Vector2(x, z)),
  );
  const top = Math.max(...b.path.map((p) => w.base(...p))) + b.h;
  const points = rings.flat().map((p) => [p.x, top, p.y]);
  for (let [a, c, d] of T.ShapeUtils.triangulateShape(rings[0], rings.slice(1)))
    g.tri(
      points[a],
      points[c],
      points[d],
      b.levels > 7 ? "#777d84" : "#a5664b",
    );
  let longest = 0,
    front;
  const fronts = [];
  for (let ring of [b.path, ...b.holes])
    edges(ring, ([x, z], [u, v]) => {
      let dx = u - x,
        dz = v - z,
        len = Math.hypot(dx, dz);
      if (len < 0.1) return;
      if (len > 3)
        fronts.push([(x + u) / 2, (z + v) / 2, Math.atan2(-dz, dx), len]);
      if (len > longest) {
        longest = len;
        front = [(x + u) / 2, (z + v) / 2, Math.atan2(-dz, dx)];
      }
      let a = [x, top, z],
        c = [u, top, v];
      g.quad(a, c, [u, w.base(u, v) - 2, v], [x, w.base(x, z) - 2, z], b.color);
      if (!near) return;
      let count = Math.floor(len / 3.5);
      for (let i = 0; i < count; i++)
        for (let j = 0; j < Math.min(b.levels, 45); j++) {
          let y = top - ((j + 0.25) * b.h) / b.levels;
          for (let s of [-0.035, 0.035]) {
            let point = (k, h) => [
              x + (dx * (i + k)) / count + (dz * s) / len,
              y + h,
              z + (dz * (i + k)) / count - (dx * s) / len,
            ];
            g.quad(
              point(0.22, 0),
              point(0.78, 0),
              point(0.78, -1.45),
              point(0.22, -1.45),
              j % 3 ? "#466171" : "#547382",
            );
          }
        }
    });
  if (!near || !front) return;
  fronts.sort((a, b) => b[3] - a[3]);
  let slots = [];
  for (let [x, z, rot, len] of fronts) {
    let count = Math.max(1, Math.floor(len / 10));
    for (let k = 0; k < count; k++) {
      let t = ((k + 0.5) / count - 0.5) * len;
      slots.push([
        x + t * Math.cos(rot),
        z - t * Math.sin(rot),
        rot,
        len / count,
      ]);
    }
  }
  let names = [
    ...new Set([b.name, ...b.signs.map((s) => s.name)].filter(Boolean)),
  ];
  names.forEach((n, i) => {
    const [x, z, rot, width] = slots[i % slots.length] || [...front, longest];
    let row = Math.floor(i / Math.max(1, slots.length));
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 72;
    let c = canvas.getContext("2d");
    c.fillStyle = i ? "#194659" : "#223241";
    c.fillRect(0, 0, 512, 72);
    c.fillStyle = "#ffe5a2";
    c.font = "bold 39px Arial";
    c.textAlign = "center";
    c.fillText(n, 256, 49, 488);
    let tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    let sign = new T.Mesh(
      new T.PlaneGeometry(Math.min(9.8, width), 1.1),
      new T.MeshBasicMaterial({ map: tex }),
    );
    let out = 0;
    for (let p of [1, -1]) {
      let a = x + Math.sin(rot) * p * 0.25,
        d = z + Math.cos(rot) * p * 0.25;
      if (!w.allowed(a, d)) continue;
      sign.rotation.y = rot + (p < 0 ? Math.PI : 0);
      sign.position.set(a, w.base(x, z) + 3 + row * 1.15, d);
      group.add(sign);
      out++;
      break;
    }
    if (!out) {
      sign.position.set(x, top + 0.6 + row * 1.15, z);
      sign.rotation.y = rot;
      group.add(sign);
    }
  });
}
function tree(g, a) {
  let [x, y, z] = a;
  let h = 3.6 + Math.abs(Math.sin(x + z)) * 1.9;
  for (let i = 0; i < 7; i++) {
    let point = (k, r, d) => [
      x + r * Math.sin((k * 2 * Math.PI) / 7),
      y + d,
      z + r * Math.cos((k * 2 * Math.PI) / 7),
    ];
    g.quad(
      point(i, 0.13, 0),
      point(i + 1, 0.13, 0),
      point(i + 1, 0.1, 2.9),
      point(i, 0.1, 2.9),
      "#775543",
    );
    let color = x % 3 < 1 ? "#46784a" : "#689151";
    g.tri(
      point(i, 1.35, h * 0.66),
      point(i + 1, 1.35, h * 0.66),
      point(0, 0, h),
      color,
    );
    g.tri(
      point(i + 1, 1.35, h * 0.66),
      point(i, 1.35, h * 0.66),
      point(0, 0, 1.9),
      color,
    );
  }
}
function road(g, w, { p, q, r }, near) {
  let dx = q[0] - p[0],
    dz = q[1] - p[1],
    l = Math.hypot(dx, dz);
  if (!l) return;
  function point(a, k, h = 0) {
    let x = a[0] - (k * dz) / l,
      z = a[1] + (k * dx) / l;
    return [x, w.base(x, z) + a[2] + 0.14 + h, z];
  }
  let half = r.width / 2;
  function band(a, b, h, color) {
    g.quad(
      point(p, a, h),
      point(q, a, h),
      point(q, b, h),
      point(p, b, h),
      color,
    );
  }
  band(
    -half,
    half,
    0,
    r.major ? "#414852" : r.width <= 2 ? "#c1b6a2" : "#626771",
  );
  if (near && r.width >= 5) {
    if (
      !r.bridge &&
      !r.tunnel &&
      !r.layer &&
      [
        "pedestrian",
        "unclassified",
        "residential",
        "secondary",
        "tertiary",
        "primary",
      ].includes(r.kind)
    ) {
      for (let side of [-1, 1]) {
        let k = half * side;
        band(k, k + side * 1.45, -0.045, "#c3bcb0");
        band(k, k + side * 0.13, 0.01, "#e2ded4");
        if (Math.floor((p[0] + p[1] * 0.53) / 6) % 5 === 0) {
          let a = point(p, k + side * 2.35, -0.18);
          if (w.allowed(a[0], a[2])) tree(g, a);
        }
      }
    }

    for (let k of [-half + 0.2, half - 0.3]) band(k, k + 0.1, 0.03, "#f4efdc");
    if (r.major && Math.floor((p[0] + p[1]) / 7) % 2 === 0)
      band(-0.07, 0.07, 0.04, "#fff5cc");
  }
  if (r.tunnel || r.layer < 0 || r.bridge) {
    let roof = r.tunnel && p[2] < -4 && q[2] < -4;
    for (let k of [-half, half]) {
      let a = point(p, k),
        b = point(q, k);
      g.quad(a, b, up(b, roof ? 4.3 : 1), up(a, roof ? 4.3 : 1), "#989d9d");
    }
    if (roof) band(-half, half, 4.3, "#86878a");
    if (r.bridge) band(-half, half, -0.35, "#7e8287");
  }
}
export function streaming(scene, w, m) {
  const chunks = new Map(),
    size = 150;
  let fixed = batch();
  edges(m.border, (a, b) => {
    let n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 4);
    for (let j = 0; j < n; j++) {
      function pole(k) {
        let t = k / n,
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t;
        return [x, w.ground(x, z), z];
      }
      let p = pole(j),
        q = pole(j + 1);
      if (!w.sea(p[0], p[2]))
        fixed.quad(
          up(p, -1),
          up(q, -1),
          up(q, 1.4),
          up(p, 1.4),
          j % 2 ? "#e76140" : "#fff5db",
        );
    }
  });
  scene.add(fixed.mesh());
  for (let [
    i,
    {
      p: [x, z],
      name,
    },
  ] of m.landmarks.entries()) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 90;
    let ctx = canvas.getContext("2d");
    ctx.fillStyle = "#102735";
    ctx.fillRect(0, 0, 768, 90);
    ctx.font = "bold 42px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd590";
    ctx.fillText(i + 1 + "  " + name, 384, 60, 725);
    let map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    let label = new T.Sprite(new T.SpriteMaterial({ map }));
    label.position.set(x, w.base(x, z) + 25, z);
    label.scale.set(32, 3.75, 1);
    scene.add(label);
  }

  let water = new T.Mesh(
    new T.PlaneGeometry(25000, 25000),
    new T.MeshBasicMaterial({ color: "#308ba6" }),
  );
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  function make(i, j, near) {
    const group = new T.Group(),
      g = batch(),
      x = i * size,
      z = j * size,
      step = near ? 5 : 10;
    const vertex = (u, v) => [u, w.sea(u, v) ? -1 : w.ground(u, v), v];
    let rows = [];
    for (let u = x; u <= x + size; u += step) {
      let row = [];
      for (let v = z; v <= z + size; v += step) row.push(vertex(u, v));
      rows.push(row);
    }
    for (let a = 1; a < rows.length; a++)
      for (let b = 1; b < rows.length; b++) {
        g.quad(
          rows[a - 1][b - 1],
          rows[a - 1][b],
          rows[a][b],
          rows[a][b - 1],
          rows[a][b][1] < 2 ? "#dbc699" : "#a5ad83",
        );
      }
    for (let e of w.tree.search({
      minX: x,
      minY: z,
      maxX: x + size,
      maxY: z + size,
    })) {
      if (e.minX >= x + size || e.minY >= z + size) continue;
      if (e.b) building(g, e.b, w, near, group);
      if (e.r) road(g, w, e, near);
      if (e.park) {
        let pts = e.park.slice(0, -1).map((p) => new T.Vector2(...p));
        for (let t of T.ShapeUtils.triangulateShape(pts, []))
          g.tri(
            ...t.map((k) => up(vertex(pts[k].x, pts[k].y), 0.05)),
            "#77a069",
          );
      }
    }
    group.add(g.mesh());
    scene.add(group);
    return group;
  }
  return (x, z, radius) => {
    let cx = Math.floor(x / size),
      cz = Math.floor(z / size);
    let needed = new Map();
    for (let d = 0; d <= radius; d++)
      for (let i = cx - d; i <= cx + d; i++)
        for (let j = cz - d; j <= cz + d; j++) {
          if (Math.max(Math.abs(cx - i), Math.abs(cz - j)) !== d) continue;
          let near = d <= 1;
          needed.set([i, j, near].join(), [i, j, near]);
        }
    let quota = 2;
    for (let [k, args] of needed)
      if (!chunks.has(k) && quota-- > 0) chunks.set(k, make(...args));
    for (let [k, o] of chunks)
      if (!needed.has(k)) {
        scene.remove(o);
        o.traverse((v) => {
          v.geometry?.dispose();
          if (v.material?.map) {
            v.material.map.dispose();
            v.material.dispose();
          }
        });
        chunks.delete(k);
      }
  };
}
