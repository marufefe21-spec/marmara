import * as T from "three";
import { buildShell } from "./sedan-shell.js";
import { panel, face } from "./m5-face.js";

// G90. Stations in metres: z, half width, shoulder, waist x, roof edge x, crown.
const sections = [
  [-2.55, 0.873, 0.823, 0.766, 0.65, 0.871],
  [-2.39, 0.935, 0.877, 0.803, 0.676, 0.912],
  [-2.04, 0.958, 0.93, 0.812, 0.687, 0.95],
  [-1.53, 0.985, 0.972, 0.829, 0.699, 0.979],
  [-1.18, 0.958, 0.96, 0.825, 0.698, 0.993],
  [-0.95, 0.923, 0.941, 0.817, 0.688, 1.01],
  [-0.79, 0.919, 0.942, 0.816, 0.683, 1.079],
  [-0.49, 0.916, 0.951, 0.811, 0.668, 1.275],
  [-0.25, 0.915, 0.962, 0.807, 0.649, 1.419],
  [-0.082, 0.917, 0.97, 0.806, 0.641, 1.477],
  [0.23, 0.923, 0.99, 0.806, 0.649, 1.507],
  [0.64, 0.933, 1.008, 0.804, 0.657, 1.502],
  [0.92, 0.945, 1.022, 0.805, 0.66, 1.471],
  [1.14, 0.963, 1.035, 0.81, 0.662, 1.401],
  [1.51, 0.985, 1.062, 0.819, 0.672, 1.225],
  [1.84, 0.979, 1.069, 0.819, 0.676, 1.105],
  [2.02, 0.966, 1.064, 0.811, 0.675, 1.083],
  [2.34, 0.943, 1.054, 0.802, 0.674, 1.078],
  [2.55, 0.885, 1.024, 0.763, 0.662, 1.071],
];
const smooth = T.MathUtils.smoothstep;
const bell = (x) => Math.exp(-x * x);
function wrap(x, y, z, half) {
  const end = Math.max(0, (Math.abs(z) - 1.92) / (half - 1.92)),
    a = Math.abs(x) / 0.91;
  const recess =
    z > 0
      ? 0.057 * smooth(y, 0.61, 1.04) + 0.051 * (1 - smooth(y, 0.2, 0.47))
      : 0.04 * smooth(y, 0.56, 0.88) + 0.024 * bell((y - 0.42) / 0.064);
  return [
    x,
    y,
    z - Math.sign(z) * end ** 2 * (0.087 * a * a + 0.158 * a ** 6 + recess),
  ];
}
function flank(w, z, t, flare) {
  const crease = 0.82 + 0.018 * z;
  return (
    w -
    (0.105 + 0.113 * smooth(Math.abs(z), 1.89, 2.55)) * (t - 0.64) ** 2 -
    0.021 * t ** 12 -
    (1 - flare) *
      (0.033 * bell((t - 0.31 - 0.06 * z) / 0.185) +
        0.009 * bell((t - crease) / 0.046)) +
    0.009 * bell((t - 0.901) / 0.047)
  );
}
function sideDetail({
  outside,
  front,
  black,
  glass,
  chrome,
  beam,
  tail,
  red,
  patch,
  stroke,
  block,
  fn,
  top,
  s,
  half,
  seam,
}) {
  for (const z of [0.129, 1.106]) {
    const g = z < 0.5 ? front : outside,
      [x, y] = fn(z, 0.87);
    block(
      g,
      black,
      x + s * 0.005,
      y,
      z,
      0.027,
      0.046,
      0.188,
      0.012,
    ).rotation.x = -0.058;
    block(g, chrome, x + s * 0.019, y + 0.014, z, 0.006, 0.006, 0.152);
  }
  // Sills sweep upwards at the rear wheel, with a recessed front wing vent.
  patch(outside, black, 32, 5, (u, v) => {
    const z = -1.115 + 2.23 * u,
      p = fn(z, v * (0.09 + 0.094 * u ** 8));
    p[0] += s * (0.004 + 0.049 * (1 - v));
    p[1] -= 0.021 * (1 - v);
    return p;
  });
  patch(outside, black, 6, 6, (u, v) => {
    const p = fn(-1.12 + 0.133 * u + 0.032 * v, 0.59 + 0.105 * v + 0.065 * u);
    p[0] += 0.004 * s;
    return p;
  });
  stroke(
    outside,
    chrome,
    (u) => {
      let p = fn(-1.105 + 0.146 * u, 0.697 + 0.063 * u);
      p[0] += 0.007 * s;
      return p;
    },
    0.005,
    5,
  );
  block(
    front,
    black,
    s * 0.932,
    1.012,
    -0.676,
    0.203,
    0.047,
    0.116,
    0.019,
  ).rotation.z = s * 0.35;
  block(front, black, s * 1.032, 1.063, -0.674, 0.246, 0.119, 0.166, 0.052);
  block(front, chrome, s * 1.032, 1.063, -0.591, 0.19, 0.083, 0.009, 0.004);
  block(front, beam, s * 1.066, 1.052, -0.755, 0.127, 0.009, 0.011);
  for (const dir of [-1, 1]) {
    const lens = (u, v) => {
      const z = dir * T.MathUtils.lerp(dir < 0 ? 2.083 : 2.034, half, u);
      const p = fn(
        z,
        (dir < 0 ? 0.896 : 0.88) +
          u * ((dir < 0 ? -0.156 : -0.143) + 0.154 * v),
      );
      p[0] += s * 0.004;
      return p;
    };
    patch(outside, dir < 0 ? glass : red, 18, 4, lens);
    stroke(outside, dir < 0 ? beam : tail, (u) => lens(u, 0.69), 0.007);
  }
  stroke(
    outside,
    seam,
    (u) => top(-2.53 + 1.55 * u, s * (0.84 + 0.112 * u)),
    0.003,
  );
}
function deck({ outside, top, black, tail, patch, stroke }) {
  patch(outside, black, 42, 6, (u, v) => {
    const k = u * 2 - 1,
      p = top(2.415 + 0.116 * v, k);
    p[1] += 0.004 + 0.039 * v * (1 - k ** 6);
    return p;
  });
  stroke(
    outside,
    black,
    (u) => {
      let k = u * 2 - 1,
        p = top(2.53, k);
      p[1] += 0.037 * (1 - k ** 6);
      return p;
    },
    0.011,
  );
  stroke(
    outside,
    tail,
    (u) => {
      let p = top(1.061, 0.56 * u - 0.28);
      p[1] += 0.006;
      return p;
    },
    0.009,
  );
}
function wheels({
  outside,
  block,
  mesh,
  ax,
  wheels,
  rubber,
  black,
  graphite,
  chrome,
  trim,
  hub,
}) {
  const brake = new T.MeshPhongMaterial({ color: 0xd71928 });
  for (const s of [-1, 1])
    for (const axle of [-1, 1]) {
      const steer = new T.Group(),
        spin = new T.Group();
      steer.position.set(s * 0.835, hub, axle * ax);
      outside.add(steer);
      steer.add(spin);
      wheels.push({ steer, spin, front: axle < 0 });
      const disc = (r, d, m, x) => {
        mesh(spin, new T.CylinderGeometry(r, r, d, 56), m, s * x).rotation.z =
          Math.PI / 2;
      };
      const rim = axle < 0 ? 0.268 : 0.28;
      disc(hub, 0.267, rubber, 0);
      disc(rim, 0.008, chrome, 0.134);
      disc(rim - 0.006, 0.008, black, 0.139);
      disc(0.207, 0.006, graphite, 0.146);
      disc(0.083, 0.01, black, 0.15);
      block(steer, brake, s * 0.155, 0, -0.167, 0.012, 0.17, 0.059, 0.005);
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 0.4;
        for (const d of [-1, 1]) {
          function spoke(a, r, b, q, w, m, x) {
            let y = r * Math.cos(a),
              z = r * Math.sin(a),
              dy = q * Math.cos(b) - y,
              dz = q * Math.sin(b) - z;
            block(
              spin,
              m,
              s * x,
              y + dy / 2,
              z + dz / 2,
              0.009,
              Math.hypot(dy, dz),
              w,
            ).rotation.x = Math.atan2(dz, dy);
          }
          spoke(
            angle + d * 0.34,
            0.038,
            angle + d * 0.117,
            0.158,
            0.032,
            trim,
            0.166,
          );
          spoke(
            angle + d * 0.117,
            0.151,
            angle + d * 0.29,
            rim,
            0.03,
            trim,
            0.166,
          );
          spoke(
            angle + d * 0.35,
            0.042,
            angle + d * 0.138,
            0.158,
            0.006,
            chrome,
            0.172,
          );
          spoke(
            angle + d * 0.138,
            0.158,
            angle + d * 0.31,
            rim,
            0.006,
            chrome,
            0.172,
          );
        }
      }
      disc(0.056, 0.014, black, 0.175);
      disc(0.031, 0.006, chrome, 0.185);
      disc(0.025, 0.004, black, 0.19);
    }
}
export function buildM5(options) {
  return buildShell(options, {
    sections,
    wrap,
    flank,
    sideDetail,
    deck,
    wheels,
    face,
    panel,
    arch: 0.39,
    roof: [-0.185, 1.011, 1.866],
    windowEnd: 1.535,
    quarter: 1.269,
    backDoor: 1.014,
    breakAt: (t) => 0.193 + 0.084 * t,
    lower: (z) => 0.035 + 0.52 * Math.max(0, (z - 1.372) / 0.163) ** 2,
    upper: (z) => 0.935 - 0.38 * Math.max(0, (z - 1.255) / 0.28) ** 2,
    bonnet: (z, u) =>
      0.025 *
      bell((Math.abs(u) - 0.62) / 0.115) *
      smooth(z, -2.55, -2.23) *
      (1 - smooth(z, -1.37, -1.07)),
    relief: (rear, a, t) =>
      rear
        ? -0.053 * bell((t - 0.52) / 0.125) * Math.max(0, 1 - (a / 0.49) ** 6)
        : 0.049 * bell((t - 0.635) / 0.195) * (1 - smooth(a, 0.41, 0.54)) +
          0.047 * bell((t - 0.27) / 0.14) * smooth(a, 0.47, 0.63),
    number: "34 M 005",
    plate: 380,
    frontScale: 1.15,
  });
}
