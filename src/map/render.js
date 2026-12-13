import { surface } from "./light.js";
import { architecture } from "./architecture.js";
import * as T from "three";
import { edges, segment, box } from "./geo.js";
const mat = surface();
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
    let mesh = new T.Mesh(g, mat);
    mesh.receiveShadow = mesh.castShadow = true;
    return mesh;
  }
  return { quad, tri, mesh };
}
const up = ([x, y, z], n) => [x, y + n, z];
function profile(b) {
  const name = b.name || "";
  if (name === "Migros AVM") return ["MİGROS AVM", "#e86316", "#f2e6d3", 4.5];
  if (name.includes("TÜYAP")) return ["TÜYAP", "#1b5d9a", "#c7d7df", 5.5];
  if (name.includes("Adalet Sarayı"))
    return ["ADALET SARAYI", "#863b34", "#ecd9b5", 3.5];
  if (name.includes("Atatürk Kültür"))
    return ["BEYLİKDÜZÜ  •  AKSM", "#007977", "#c1b8ab", 3.1];
  if (name.startsWith("Innovia 2"))
    return ["İNNOVİA 2", "#2e5367", "#e2dfd9", 4.2];
  return null;
}
function landmark(g, w, group, style, x, z, u, v, top, near) {
  const [name, accent, stone, bay] = style;
  const dx = u - x,
    dz = v - z,
    len = Math.hypot(dx, dz);
  if (len < 0.5) return;
  const nx = dz / len,
    nz = -dx / len,
    sign = w.allowed((x + u) / 2 + nx * 0.4, (z + v) / 2 + nz * 0.4) ? 1 : -1;
  const pt = (t, y, d) => [
    x + dx * t + nx * d * sign,
    y,
    z + dz * t + nz * d * sign,
  ];
  const base = Math.min(w.base(x, z), w.base(u, v)) - 1;
  function strip(a, b, y, h, d, c) {
    g.quad(pt(a, y, d), pt(b, y, d), pt(b, y + h, d), pt(a, y + h, d), c);
  }
  strip(0, 1, top - 0.15, 1.4, 0.32, stone);
  strip(0, 1, top - 0.62, 0.62, 0.34, accent);
  g.quad(
    pt(0, top, 0),
    pt(1, top, 0),
    pt(1, top, 0.32),
    pt(0, top, 0.32),
    stone,
  );
  if (!near) return;
  let count = Math.max(1, Math.round(len / bay));
  for (let i = 0; i < count; i++) {
    let a = i / count,
      b = Math.min(1, a + 0.38 / len);
    strip(a, b, base, top - base, 0.35, stone);
    g.quad(
      pt(a, base, 0),
      pt(a, top, 0),
      pt(a, top, 0.35),
      pt(a, base, 0.35),
      "#988e7e",
    );
    if (name === "TÜYAP" && i % 2 === 0 && i + 2 <= count)
      g.tri(
        pt(a, top + 1.2, 0.2),
        pt(a + 1 / count, top + 2.8, 0.2),
        pt(a + 2 / count, top + 1.2, 0.2),
        "#c7d7df",
      );
  }
  if (len < 18) return;
  let canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 116;
  let ctx = canvas.getContext("2d");
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 768, 116);
  ctx.fillStyle = "#fffaf2";
  ctx.textAlign = "center";
  ctx.font = "900 76px Arial";
  ctx.fillText(name, 384, 86, 724);
  let tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  let width = Math.min(len * 0.8, name === "TÜYAP" ? 15 : 22);
  let logo = new T.Mesh(
    new T.PlaneGeometry(width, (width * 116) / 768),
    new T.MeshBasicMaterial({ map: tex }),
  );
  logo.rotation.y = Math.atan2(nx * sign, nz * sign);
  logo.position.set(...pt(0.5, top + 0.48, 0.55));
  group.add(logo);
}
function building(g, b, w, near, group, facades) {
  const style = profile(b);
  const rings = [b.path, ...b.holes].map((p) =>
    p.slice(0, -1).map(([x, z]) => new T.Vector2(x, z)),
  );
  const heights = b.path.map((p) => w.base(...p));
  const top =
    Math.max(
      Math.max(...heights) - b.h * 0.42,
      heights.reduce((a, b) => a + b, 0) / heights.length,
    ) + b.h;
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
      facades.wall(g, b, w, x, z, u, v, top, near);
      if (style && ring === b.path)
        landmark(g, w, group, style, x, z, u, v, top, near);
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
      let a = x + Math.sin(rot) * p * 0.79,
        d = z + Math.cos(rot) * p * 0.79;
      if (!w.allowed(a, d)) continue;
      sign.rotation.y = rot + (p < 0 ? Math.PI : 0);
      sign.position.set(a, top - b.h + b.h / b.levels - 0.29 + row * 1.15, d);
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

const crown = new T.IcosahedronGeometry(1, 0).attributes.position;
function rod(g, a, b, r, color) {
  for (let j = 0; j < 6; j++) {
    let pt = (p, i) => [
      p[0] + r * Math.cos((i * Math.PI) / 3),
      p[1],
      p[2] + r * Math.sin((i * Math.PI) / 3),
    ];
    g.quad(pt(a, j), pt(a, j + 1), pt(b, j + 1), pt(b, j), color);
  }
}
function lamp(g, p, x, z) {
  let a = up(p, 5.5),
    b = [a[0] + x * 1.35, a[1] + 0.18, a[2] + z * 1.35];
  rod(g, up(p, -0.2), a, 0.072, "#314351");
  rod(g, p, up(p, 0.6), 0.14, "#22303a");
  rod(g, a, b, 0.085, "#293944");
  rod(g, b, up(b, 0.18), 0.29, "#30414d");
  rod(g, b, up(b, -0.07), 0.22, "#ffebac");
}
function tree(g, [x, y, z]) {
  const h = 4.2 + Math.abs(Math.sin(x + z)) * 2.4;
  rod(g, [x, y - 0.4, z], [x, y + h * 0.72, z], 0.145, "#6b4a34");
  for (let j = 0; j < 5; j++) {
    const angle = j * 1.57 + x,
      r = j === 4 ? 1.34 : 1.05,
      center = [
        x + (j === 4 ? 0 : Math.cos(angle)),
        y + h * (j === 4 ? 0.91 : 0.7) + Math.sin(angle) * 0.37,
        z + (j === 4 ? 0 : Math.sin(angle)),
      ];
    let color = ["#527636", "#76933b", "#467340", "#618735", "#82a649"][j];
    function v(i) {
      let a = crown.getX(i),
        b = crown.getY(i),
        c = crown.getZ(i),
        d = r * (1 + 0.17 * Math.sin(24 * a + 39 * b + 51 * c + x));
      return [center[0] + d * a, center[1] + d * b * 1.13, center[2] + d * c];
    }
    for (let i = 0; i < crown.count; i += 3)
      g.tri(v(i), v(i + 1), v(i + 2), color);
  }
}
function clear(w, [x, y, z]) {
  return (
    w.allowed(x, z) &&
    !w.tree
      .search(box(x, z, 20))
      .some((e) => e.r && segment([x, z], e.p, e.q)[0] < e.r.width / 2 + 0.48)
  );
}
function umbrella(g, p, shade) {
  rod(g, p, up(p, 2.35), 0.045, "#efe2ca");
  for (let j = 0; j < 12; j++) {
    const v = (k) => [
      p[0] + Math.cos((k * Math.PI) / 6) * 1.42,
      p[1] + 2,
      p[2] + Math.sin((k * Math.PI) / 6) * 1.42,
    ];
    const col = j % 2 ? "#ffefcc" : shade;
    g.tri(v(j), v(j + 1), up(p, 2.55), col);
    g.quad(v(j), v(j + 1), up(v(j + 1), -0.15), up(v(j), -0.15), col);
  }
}
function road(g, w, { p, q, r }, near, props) {
  let dx = q[0] - p[0],
    dz = q[1] - p[1],
    l = Math.hypot(dx, dz);
  if (!l) return;
  function point(a, k, h = 0) {
    let x = a[0] + k * (a[3] ?? -dz / l),
      z = a[1] + k * (a[4] ?? dx / l);
    return [x, w.base(x, z) + a[2] + 0.14 + h, z];
  }
  let half = r.width / 2;
  const cross =
    near && r.width >= 5
      ? w.tree
          .search(box(p[0], p[1], 22))
          .filter(
            (e) =>
              e.r &&
              e.r !== r &&
              e.r.layer === r.layer &&
              e.r.width >= 3 &&
              Math.abs((e.q[1] - e.p[1]) * dx - (e.q[0] - e.p[0]) * dz) >
                0.28 * l * Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]),
          )
      : [];
  function junction(k) {
    let a = point(p, k),
      b = point(q, k),
      mid = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
    return cross.some((e) => segment(mid, e.p, e.q)[0] < e.r.width / 2 + 1);
  }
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
    r.kind === "cycleway"
      ? "#429897"
      : r.kind === "pedestrian"
        ? "#b8a796"
        : r.major
          ? "#454952"
          : r.width <= 2
            ? "#c7b69f"
            : "#555960",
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
        if (junction(k)) continue;
        band(k, k + side * 1.75, 0.035, "#c3bcb0");
        band(k, k + side * 0.16, 0.06, "#e2ded4");
        const seed = Math.abs(Math.sin(p[0] * 43.7 + p[1] * 2.91 + side));
        if (seed < 0.26) {
          let a = point(p, k + side * 2.35, -0.18);
          if (clear(w, a)) tree(props, a);
        } else if (seed > 0.966 && clear(w, point(p, k + side * 1.22))) {
          lamp(
            props,
            point(p, k + side * 1.22),
            (dz / l) * side,
            (-dx / l) * side,
          );
        }
      }
    }

    if (r.kind === "pedestrian" && !junction(0)) {
      for (let j = 0; j < l; j += 1.25) {
        let mid = (t) => p.map((v, i) => v + ((q[i] - v) * t) / l);
        g.quad(
          point(mid(j), -half, 0.014),
          point(mid(j), half, 0.014),
          point(mid(j + 0.025), half, 0.014),
          point(mid(j + 0.025), -half, 0.014),
          "#91877b",
        );
      }
      for (let k of [-half + 0.4, half - 0.56])
        band(k, k + 0.16, 0.028, "#756c63");
    } else
      for (let k of [-half + 0.2, half - 0.3])
        if (!junction(k)) band(k, k + 0.1, 0.03, "#f4efdc");
    if (r.ref === "D-100") {
      const lanes = Math.max(2, Math.round(r.width / 3.3));
      for (let lane = 1; lane < lanes; lane++) {
        let k = -half + (r.width * lane) / lanes;
        let mid = p.map((v, i) => (v + q[i]) * 0.5);
        g.quad(
          point(p, k, 0.045),
          point(mid, k, 0.045),
          point(mid, k + 0.14, 0.045),
          point(p, k + 0.14, 0.045),
          "#fff6d7",
        );
      }
      if (!r.bridge && !r.tunnel && !junction(half)) {
        let a = point(p, half + 0.16),
          b = point(q, half + 0.16);
        g.quad(up(a, 0.42), up(b, 0.42), up(b, 0.69), up(a, 0.69), "#b6c1c4");
        rod(props, a, up(a, 0.68), 0.065, "#677680");
      }
    } else if (
      r.major &&
      !junction(0) &&
      Math.floor((p[0] + p[1]) / 7) % 2 === 0
    )
      band(-0.07, 0.07, 0.04, "#fff5cc");
  }
  if (r.tunnel || r.layer < 0 || r.bridge) {
    let roof = r.tunnel && p[2] < -4 && q[2] < -4;
    for (let k of [-half, half]) {
      let a = point(p, k),
        b = point(q, k);
      g.quad(a, b, up(b, roof ? 4.3 : 1), up(a, roof ? 4.3 : 1), "#989d9d");
    }
    if (roof) {
      band(-half, half, 4.3, "#676c74");
      for (let k of [-half + 0.5, half - 0.75])
        band(k, k + 0.24, 4.24, "#fff5ce");
    }
    if (
      r.bridge &&
      Math.max(p[2], q[2]) > 3 &&
      Math.floor((p[0] + p[1]) / 6) % 4 === 0
    ) {
      let a = point(p, 0);
      rod(props, up(a, -p[2] - 0.45), up(a, -0.2), 0.88, "#929391");
    }
    if (r.bridge) band(-half, half, -0.35, "#7e8287");
  }
}
export function streaming(scene, w, m) {
  const beach = Array.from(
    { length: 21 },
    (_, i) =>
      "#" +
      new T.Color("#e1c48f")
        .lerp(new T.Color("#9aad6b"), i / 20)
        .getHexString(),
  );
  const chunks = new Map(),
    size = 150;
  // Share a miter at each bend so the two halves of a road meet.
  const joins = new Map();
  for (let { p, q, r } of w.tree.all()) {
    if (!r) continue;
    let dx = q[0] - p[0],
      dz = q[1] - p[1],
      len = Math.hypot(dx, dz);
    if (!len) continue;
    for (const a of [p, q]) {
      let key = r.id + ":" + a[0].toFixed(3) + ":" + a[1].toFixed(3),
        prev = joins.get(key);
      a[3] = -dz / len;
      a[4] = dx / len;
      if (!prev) {
        joins.set(key, a);
        continue;
      }
      let scale = 1 + prev[3] * a[3] + prev[4] * a[4];
      if (scale > 0.6) {
        prev[3] = a[3] = (prev[3] + a[3]) / scale;
        prev[4] = a[4] = (prev[4] + a[4]) / scale;
      }
      joins.delete(key);
    }
  }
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

  function make(i, j, near) {
    const props = batch(),
      facades = architecture(),
      group = new T.Group(),
      g = batch(),
      x = i * size,
      z = j * size,
      step = near ? 3 : 6;
    const vertex = (u, v) => [u, w.sea(u, v) ? -1 : w.ground(u, v) - 0.1, v];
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
          beach[Math.max(0, Math.min(20, Math.floor((rows[a][b][1] - 1) * 5)))],
        );
      }
    for (let e of w.tree.search({
      minX: x,
      minY: z,
      maxX: x + size,
      maxY: z + size,
    })) {
      if (e.minX >= x + size || e.minY >= z + size) continue;
      if (e.b) building(props, e.b, w, near, group, facades);
      if (e.r) road(g, w, e, near, props);
      if (
        e.park &&
        e.park.every((p) => Math.abs(w.base(...p) - w.base(...e.park[0])) < 1.2)
      ) {
        let pts = e.park.slice(0, -1).map((p) => new T.Vector2(...p));
        for (let t of T.ShapeUtils.triangulateShape(pts, []))
          g.tri(
            ...t.map((k) => up(vertex(pts[k].x, pts[k].y), 0.025)),
            "#77a069",
          );
      }
    }

    if (near) {
      for (let u = x + 5; u < x + size; u += 10)
        for (let v = z + 5; v < z + size; v += 10) {
          let h = w.base(u, v);
          if (h > 1.65 || !clear(w, [u, h, v])) continue;
          if (
            Math.hypot(u + 3429, v + 1841) < 205 ||
            Math.hypot(u + 2825, v - 2532) < 160
          ) {
            if (Math.sin(u * 7 + v) > 0.15)
              umbrella(
                props,
                [u, h - 0.16, v],
                Math.sin(u) > 0 ? "#ea573c" : "#007e98",
              );
          }
        }
    }
    facades.finish(group);
    let groundMesh = g.mesh();
    groundMesh.castShadow = false;
    group.add(groundMesh, props.mesh());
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
    let quota = 3,
      dirty = false;
    for (let [k, args] of needed)
      if (!chunks.has(k) && quota-- > 0) {
        chunks.set(k, make(...args));
        if (args[2]) dirty = true;
      }
    for (let [k, o] of chunks)
      if (!needed.has(k)) {
        scene.remove(o);
        o.traverse((v) => {
          v.geometry?.dispose();
          if (!v.userData.shared && v.material?.map) {
            v.material.map.dispose();
            v.material.dispose();
          }
        });
        chunks.delete(k);
      }
    return dirty;
  };
}
