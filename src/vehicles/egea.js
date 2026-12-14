import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Metres, +Z towards the boot. Each end panel follows the bumper curvature.
export function buildEgea({
  outside,
  paint,
  beam,
  tail,
  trim,
  chrome,
  rubber,
  block,
  mesh,
  wheels,
  spec,
}) {
  const hinge = new T.Group(),
    door = new T.Group();
  hinge.position.set(-0.85, 0, -0.948);
  door.position.copy(hinge.position).negate();
  hinge.add(door);
  outside.add(hinge);
  let target = outside;
  const glass = new T.MeshPhongMaterial({
    color: 0x203748,
    specular: 0x99cbe6,
    shininess: 14,
    side: T.DoubleSide,
  });
  const seam = new T.MeshBasicMaterial({ color: 0x525962, side: T.DoubleSide });
  const red = new T.MeshBasicMaterial({ color: 0x870919, side: T.DoubleSide });
  const mix = T.MathUtils.lerp;
  function grid(mat, n, m, point) {
    const p = [],
      uv = [],
      idx = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = p.length / 3,
          b = a + n + 1;
        p.push(...point(i / n, j / m));
        uv.push(i / n, j / m);
        if (i < n && j < m) idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(target, g, mat);
  }
  function line(mat, pts, r = 0.005) {
    mesh(
      target,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
        Math.max(8, pts.length * 2),
        r,
        5,
      ),
      mat,
    );
  }
  // Longitudinal stations: position, shoulder width, belt, crown, roof half-width.
  const stations = [
    [-2.265, 0.842, 0.758, 0.812, 0.65],
    [-2.04, 0.879, 0.838, 0.87, 0.66],
    [-1.46, 0.895, 0.91, 0.943, 0.69],
    [-1.16, 0.888, 0.929, 0.974, 0.721],
    [-0.98, 0.883, 0.938, 1.07, 0.707],
    [-0.47, 0.875, 0.957, 1.397, 0.656],
    [-0.29, 0.875, 0.962, 1.466, 0.648],
    [0.06, 0.875, 0.973, 1.498, 0.65],
    [0.46, 0.879, 0.987, 1.49, 0.65],
    [0.78, 0.888, 0.999, 1.449, 0.655],
    [1.02, 0.895, 1.01, 1.378, 0.661],
    [1.53, 0.895, 1.027, 1.128, 0.706],
    [1.68, 0.89, 1.028, 1.083, 0.714],
    [2.06, 0.867, 1.012, 1.067, 0.69],
    [2.265, 0.827, 0.982, 1.047, 0.677],
  ];
  const curve = new T.CatmullRomCurve3(
    stations.map(([z, w, b, h]) => new T.Vector3(z, b, h)),
  );
  const sample = (z) => {
    let i = 1;
    while (i < stations.length - 1 && stations[i][0] < z) i++;
    const a = stations[i - 1],
      b = stations[i],
      k = (z - a[0]) / (b[0] - a[0]);
    const v = curve.getPoint((i - 1 + k) / (stations.length - 1));
    return [mix(a[1], b[1], k), v.y, v.z, mix(a[4], b[4], k)];
  };
  const warp = (z, x) =>
    z -
    Math.sign(z) *
      Math.max(0, (Math.abs(z) - 1.74) / 0.525) *
      (0.119 * x * x + 0.54 * x ** 6);
  function crown(z, u) {
    const [, b, h, r] = sample(z);
    return [
      u * r,
      h - (0.018 + 0.025 * Math.min(1, (h - b) * 4)) * u * u,
      warp(z, u * r),
    ];
  }
  function flank(z, t, cut = true) {
    const [w, b] = sample(z),
      d = Math.abs(Math.abs(z) - spec.base / 2);
    const low =
      cut && d <= 0.372001
        ? 0.33 + Math.sqrt(Math.max(0, 0.372 ** 2 - d * d))
        : 0.185 + 0.067 * Math.max(0, Math.abs(z) - 1.65);
    const y = mix(low, b, t);
    const x =
      w -
      0.052 * Math.max(0, (0.51 - y) / 0.33) ** 2 -
      0.018 * Math.exp(-((b - y - 0.1) ** 2) / 0.001) -
      0.023 * t ** 10;
    return [x, y, warp(z, x)];
  }
  function windowPoint(z, t) {
    const a = flank(z, 1),
      b = crown(z, 1);
    return a.map(
      (v, i) => mix(v, b[i], t) + (i === 0 ? 0.022 * Math.sin(Math.PI * t) : 0),
    );
  }
  const range = (a, b, n) =>
    Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
  const ax = spec.base / 2;
  const cuts = [
    -2.265,
    -ax - 0.372,
    -ax + 0.372,
    ax - 0.372,
    ax + 0.372,
    2.265,
  ];
  for (const side of [-1, 1]) {
    const mirror = ([x, y, z], offset = 0) => [side * (x + offset), y, z];
    for (let i = 1; i < cuts.length; i++) {
      const arch = i % 2 === 0;
      const zAt = (u) =>
        mix(cuts[i - 1], cuts[i], arch ? (1 - Math.cos(u * Math.PI)) / 2 : u);

      if (side < 0 && i === 3) {
        target = door;
        grid(paint, 22, 16, (u, t) =>
          mirror(flank(mix(cuts[2], 0.145, u), t, false)),
        );
        target = outside;
        grid(paint, 16, 16, (u, t) =>
          mirror(flank(mix(0.145, cuts[3], u), t, false)),
        );
      } else grid(paint, 32, 16, (u, t) => mirror(flank(zAt(u), t, arch)));
      if (arch) {
        const lip = range(0, 1, 33).map((u) => mirror(flank(zAt(u), 0)));
        line(paint, lip, 0.014);
        grid(rubber, 32, 1, (u, t) => mirror(flank(zAt(u), 0), -0.29 * t));
        for (const u of [0, 1])
          grid(paint, 1, 12, (v, t) => {
            const p = flank(zAt(u), 0);
            p[1] -= 0.145 * t;
            p[0] -= 0.052 * t;
            p[2] += (u ? 1 : -1) * 0.006 * v;
            return mirror(p);
          });
      }
    }

    for (const [a, b] of [
      [-2.265, -0.948],
      [-0.948, 0.145],
      [0.145, 2.265],
    ]) {
      target = side < 0 && a === -0.948 ? door : outside;
      grid(paint, 44, 8, (u, t) => mirror(windowPoint(mix(a, b, u), t)));
    }
    for (const [a, b] of [
      [-1.057, 0.126],
      [0.167, 1.39],
    ]) {
      target = side < 0 && a < 0 ? door : outside;
      const frame = (u, t) => {
        const z = mix(a, b, u),
          k = Math.min(1, (z + 1.057) * 3.6, (1.39 - z) * 3.4);
        return mirror(
          windowPoint(
            z,
            mix(0.037, 0.035 + 0.856 * Math.sqrt(Math.max(0, k)), t),
          ),
          0.006,
        );
      };
      grid(glass, 36, 8, frame);
      for (const t of [0, 1])
        line(
          t ? trim : chrome,
          range(0, 1, 32).map((u) => frame(u, t)),
          0.01,
        );
    }
    for (const a of [0.07, 0.145]) {
      target = side < 0 && a < 0.145 ? door : outside;
      grid(trim, 2, 8, (u, t) =>
        mirror(
          windowPoint(mix(a, a === 0.07 ? 0.145 : 0.21, u), t * 0.91),
          0.011,
        ),
      );
    }
    target = outside;
    for (const z of [-1.015, 0.145, 1.12]) {
      line(
        seam,
        range(0.04, 1, 14).map((t) =>
          mirror(flank(z + (z > 1 ? 0.18 : 0) * (t - 1), t), 0.002),
        ),
        0.004,
      );
    }
    for (const z of [-0.01, 0.932]) {
      target = side < 0 && z < 0 ? door : outside;
      block(
        target,
        trim,
        side * 0.871,
        0.878 + 0.036 * z,
        z,
        0.029,
        0.05,
        0.176,
        0.014,
      );
      block(
        target,
        paint,
        side * 0.89,
        0.883 + 0.036 * z,
        z,
        0.03,
        0.038,
        0.184,
        0.014,
      );
    }
    target = side < 0 ? door : outside;
    block(
      target,
      trim,
      side * 0.885,
      0.994,
      -0.808,
      0.202,
      0.054,
      0.104,
      0.026,
    );
    block(
      target,
      paint,
      side * 0.986,
      1.039,
      -0.804,
      0.214,
      0.119,
      0.163,
      0.055,
    );
    block(
      target,
      glass,
      side * 0.985,
      1.039,
      -0.725,
      0.165,
      0.084,
      0.014,
      0.007,
    );
    target = outside;
    line(
      seam,
      range(-2.24, -1.16, 20).map((z) =>
        mirror(crown(z, 0.68 + 0.16 * (z + 2.24))),
      ),
      0.004,
    );
    line(
      paint,
      range(-2.15, -1.19, 20).map((z) =>
        mirror(crown(z, 0.72 + 0.16 * (z + 2.24))),
      ),
      0.011,
    );
    // Wrap-around tail lenses and swept headlight tips.
    for (const [start, end, mat] of [
      [1.765, 2.265, red],
      [-1.805, -2.265, chrome],
    ]) {
      grid(mat, 20, 6, (u, v) =>
        mirror(
          flank(
            mix(start, end, u),
            (start > 0 ? 0.925 : 0.95) - u * (0.22 - 0.18 * v),
          ),
          0.008,
        ),
      );
    }
  }
  for (const [a, b, mat] of [
    [-2.265, -1.15, paint],
    [-1.15, -0.365, glass],
    [-0.365, 0.897, paint],
    [0.897, 1.605, glass],
    [1.605, 2.265, paint],
  ]) {
    grid(mat, 32, 20, (u, v) => crown(mix(a, b, v), 2 * u - 1));
    if (mat === glass) {
      for (const z of [a, b])
        line(
          trim,
          range(-1, 1, 20).map((u) => crown(z, u)),
          0.009,
        );
      for (const s of [-1, 1])
        line(
          paint,
          range(a, b, 20).map((z) => crown(z, s)),
          0.025,
        );
    }
  }
  line(
    trim,
    [
      [0, 1.448, 0.768],
      [0, 1.64, 1.035],
    ],
    0.009,
  );
  block(outside, tail, 0, 1.142, 1.536, 0.36, 0.028, 0.037, 0.012);
  block(outside, rubber, 0, 0.212, 0, 1.42, 0.086, 4.19, 0.042);
  // Paint lens and grille details into curved panels to avoid per-element draw calls.
  for (const sign of [-1, 1]) {
    const rear = sign > 0,
      z = sign * 2.265;
    const canvas = document.createElement("canvas");
    canvas.width = 1680;
    canvas.height = 800;
    const c = canvas.getContext("2d");
    c.translate(840, 0);
    c.scale(sign, 1);
    function path(d, color, stroke, width = 6) {
      const p = new Path2D(d);
      c.fillStyle = color;
      c.fill(p);
      if (stroke) {
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke(p);
      }
      return p;
    }
    function oval(x, y, r, h, col) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
      c.fill();
    }
    const silver = c.createLinearGradient(0, 60, 0, 270);
    ["#51616e", "#eef7ff", "#8198a6", "#283443", "#e7f2ff"].forEach((v, i) =>
      silver.addColorStop(i / 4, v),
    );
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      if (rear) {
        path("M0 46 Q480 58 840 19 L840 30 Q530 70 0 55Z", "#78848c");
        path(
          "M496 50 L491 278 Q477 364 414 413 L0 413",
          "transparent",
          "#525962",
          5,
        );
        path(
          "M840 69 Q692 81 547 109 L393 116 Q309 120 268 190 L325 196 Q360 160 411 169 L511 178 L569 253 Q729 259 840 218Z",
          "#870820",
          "#521321",
          9,
        );
        path(
          "M834 88 L461 134 Q354 128 317 170 Q352 152 418 155 L537 166 L591 234 Q707 238 837 204Z",
          "#e32231",
        );
        path("M808 127 L572 160 L604 199 L783 181Z", silver, "#6d0c18");
        path("M834 88 L462 130 Q342 132 312 176", "transparent", "#ff8980", 9);
        path("M0 197 L247 197 309 316 0 316Z", "#66758045");
        path("M0 742 L527 733 Q678 722 811 664 L840 800 H0Z", "#212831");
        path("M570 653 L767 608 L743 648 L559 676Z", "#b4111c", "#4c2024");
      } else {
        const grille = path(
          "M-5 65 Q224 63 454 85 L370 284 Q351 348 0 351Z",
          "#141c24",
          silver,
          12,
        );
        c.save();
        c.clip(grille);
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 11; j++) {
            c.fillStyle = "#9caeb9";
            c.fillRect(j * 45 + (i % 2) * 22, 92 + 34 * i, 22, 8);
          }
        c.restore();
        path(
          "M838 36 Q685 77 447 84 L390 223 Q532 202 690 215 Q807 200 838 152Z",
          silver,
          "#27313a",
          11,
        );
        for (const [x, y, r] of [
          [534, 150, 45],
          [683, 141, 57],
        ]) {
          oval(x, y, r, r, "#344457");
          oval(x, y, r * 0.81, r * 0.81, "#e0edff");
          oval(x, y, r * 0.57, r * 0.57, "#657a90");
          oval(x - 9, y - 10, r * 0.24, r * 0.24, "white");
        }
        path("M790 102 L833 81 826 134 788 156Z", "#f4ac35");
        path(
          "M0 523 L401 512 Q476 490 514 438 L457 719 H0Z",
          "#111b24",
          "#50616d",
        );
        for (let i = 0; i < 4; i++) {
          c.fillStyle = "#394654";
          c.fillRect(0, 553 + i * 42, 452, 9);
        }
        path("M596 522 L815 425 794 674 512 706Z", "#1b242d");
        oval(690, 582, 66, 76, silver);
        oval(690, 582, 53, 61, "#232c39");
        oval(690, 582, 35, 39, "#afc0cf");
        path("M557 676 L769 635 779 604 765 660 538 697Z", "#dae4ea");
      }
      c.restore();
    }
    const y = rear ? 144 : 174,
      scale = rear ? 1 : 1.33;
    c.save();
    c.translate(0, y);
    c.scale(1, scale);
    oval(0, 0, 65, 65, "#465664");
    oval(0, 0, 60, 60, silver);
    oval(0, 0, 50, 50, "#950f26");
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.font = "900 63px Arial";
    c.fillText("FIAT", 0, 22, 82);
    c.restore();
    if (rear) {
      c.font = "bold italic 34px Arial";
      c.fillStyle = "#44515d";
      c.fillText("E G E A", -439, 282);
    }
    const py = rear ? 318 : 430;
    c.fillStyle = "#18232f";
    c.fillRect(-276, py - 62 * scale, 552, 124 * scale);
    c.fillStyle = "#fcffff";
    c.fillRect(-266, py - 55 * scale, 532, 110 * scale);
    c.fillStyle = "#174aae";
    c.fillRect(-266, py - 55 * scale, 38, 110 * scale);
    c.fillStyle = "white";
    c.font = "bold 21px Arial";
    c.fillText("TR", -261, py + 41);
    c.textAlign = "center";
    c.font = "bold " + Math.round(90 * scale) + "px Arial";
    c.fillStyle = "#14202c";
    c.fillText("34 MR 001", 17, py + 32 * scale, 447);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const decal = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const panel = (u, t) => {
      const k = u * 2 - 1,
        edge = flank(z, t),
        w = sample(z)[3],
        x = k * edge[0];
      const roof = crown(z, Math.min(1, (Math.abs(k) * flank(z, 1)[0]) / w))[1];
      const h = mix(
        roof,
        sample(z)[1],
        Math.max(0, (Math.abs(k) * flank(z, 1)[0] - w) / (flank(z, 1)[0] - w)),
      );
      return [x, mix(edge[1], h, t ** 3), warp(z, x)];
    };
    grid(paint, 60, 16, panel);
    grid(decal, 60, 16, (u, t) => {
      let p = panel(u, t);
      p[2] += 0.003 * sign;
      return p;
    });
    for (const s of [-1, 1]) {
      const strip = (u, t) => {
        const p = panel(
          0.5 + s * (rear ? 0.205 + 0.283 * u : 0.25 + 0.224 * u),
          rear ? 0.793 + 0.09 * u + 0.033 * t : 0.765 + 0.034 * u + 0.025 * t,
        );
        p[2] += 0.008 * sign;
        return p;
      };
      grid(rear ? tail : beam, 24, 1, strip);
    }
  }
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      const steer = new T.Group(),
        spin = new T.Group();
      steer.position.set(s * 0.784, 0.333, f * ax);
      outside.add(steer);
      steer.add(spin);
      wheels.push({ steer, spin, front: f < 0 });
      for (const [r, d, m] of [
        [0.329, 0.207, rubber],
        [0.222, 0.211, chrome],
        [0.204, 0.214, trim],
        [0.059, 0.236, chrome],
      ]) {
        mesh(spin, new T.CylinderGeometry(r, r, d, 40), m).rotation.z =
          Math.PI / 2;
      }
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        block(
          spin,
          chrome,
          s * 0.11,
          0.126 * Math.cos(a),
          0.126 * Math.sin(a),
          0.013,
          0.168,
          0.029,
        ).rotation.x = a + 0.14;
      }
    }
  // Batch static parts separately from the spinning wheels.
  function batch(group) {
    const sets = new Map();
    for (const part of [...group.children]) {
      if (!part.isMesh) continue;
      part.updateMatrix();
      part.geometry.applyMatrix4(part.matrix);
      if (!sets.has(part.material)) sets.set(part.material, []);
      if (!part.geometry.index)
        part.geometry.setIndex(
          Array.from(
            { length: part.geometry.attributes.position.count },
            (_, i) => i,
          ),
        );
      sets.get(part.material).push(part.geometry);
      group.remove(part);
    }
    for (const [mat, geos] of sets) mesh(group, mergeGeometries(geos), mat);
  }
  batch(door);
  batch(outside);
  for (const { spin } of wheels) batch(spin);
  return hinge;
}
