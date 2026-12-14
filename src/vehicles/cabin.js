import { m5Dashboard } from "./m5-cabin.js";
import { claDashboard } from "./cla-cabin.js";
import { rearViews } from "./mirrors.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// All interior parts are in vehicle coordinates. Door trim follows the same hinge as the exterior skin.
export function sedanCabin({
  spec,
  interior,
  block,
  mesh,
  paint,
  trim,
  leather,
  chrome,
  rubber,
}) {
  const m5 = spec.body === "m5";
  const cla = spec.body === "cla";
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const fixed = group(interior),
    inside = group(interior);
  const pivot = group(interior, -0.85, 0, -0.948),
    driver = group(pivot, 0.85, 0, 0.948);
  const wheel = group(interior, -0.34, 0.944, -0.244);
  wheel.rotation.x = -0.32;
  const dark = new T.MeshLambertMaterial({ color: 0x11141a });
  const graphite = new T.MeshLambertMaterial({ color: 0x343940 });
  const satin = new T.MeshPhongMaterial({ color: 0x8b949f, shininess: 28 });
  const cloth = new T.MeshLambertMaterial({ color: 0x464953 });
  const pane = new T.MeshBasicMaterial({
    color: 0x90c8da,
    transparent: true,
    opacity: 0.093,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const renderMirrors = rearViews(inside);
  const box = (...args) => block(...args);
  const disc = (g, m, x, y, z, r, d = 0.01) => {
    const o = mesh(g, new T.CylinderGeometry(r, r, d, 36), m, x, y, z);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  const ring = (g, m, x, y, z, r, d) =>
    mesh(g, new T.TorusGeometry(r, d, 10, 56), m, x, y, z);
  function bar(g, m, a, b, r) {
    const v = new T.Vector3(...a),
      w = new T.Vector3(...b),
      mid = v.clone().lerp(w, 0.5);
    const o = mesh(
      g,
      new T.CylinderGeometry(r, r, v.distanceTo(w), 12),
      m,
      ...mid.toArray(),
    );
    o.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      w.sub(v).normalize(),
    );
  }
  function display(g, x, y, z, w, h, pixels) {
    const canvas = document.createElement("canvas");
    canvas.width = pixels;
    canvas.height = Math.round((pixels * h) / w);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const panel = mesh(
      g,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex }),
      x,
      y,
      z,
    );
    return { ctx: canvas.getContext("2d"), tex, panel };
  }
  // Floor, roof lining, seat bolsters and console.
  box(fixed, dark, 0, 0.275, 0.13, 1.62, 0.14, 2.26);
  if (cla) {
    box(inside, pane, 0, 1.414, 0.2, 1.24, 0.003, 1.12);
    for (const s of [-1, 1])
      box(inside, trim, s * 0.613, 1.414, 0.2, 0.072, 0.053, 1.12, 0.023);
  } else box(inside, graphite, 0, 1.443, 0.239, 1.33, 0.047, 1.21, 0.021);
  box(fixed, trim, 0, 0.476, -0.08, 0.255, 0.335, 1.04, 0.065);
  box(fixed, satin, 0, 0.65, -0.166, 0.21, 0.023, 0.325, 0.011);
  box(fixed, dark, 0, 0.663, -0.166, 0.179, 0.026, 0.286, 0.012);
  if (!cla && !m5) {
    bar(fixed, chrome, [0, 0.666, -0.19], [0, 0.786, -0.155], 0.017);
    box(fixed, leather, 0, 0.789, -0.155, 0.081, 0.073, 0.095, 0.035);
    box(fixed, satin, 0, 0.83, -0.155, 0.054, 0.008, 0.056, 0.004);
  }
  box(fixed, leather, 0, 0.664, 0.254, 0.212, 0.104, 0.413, 0.048);
  box(fixed, graphite, 0, 0.645, 1.204, 1.52, 0.67, 0.202, 0.089);
  for (const s of [-1, 1]) {
    const x = s * 0.36;
    box(fixed, leather, x, 0.468, 0.146, 0.502, 0.156, 0.51, 0.073);
    box(fixed, cloth, x, 0.542, 0.123, 0.352, 0.042, 0.416, 0.02);
    box(fixed, leather, x, 0.802, 0.48, 0.506, 0.63, 0.149, 0.072).rotation.x =
      0.134;
    box(
      fixed,
      graphite,
      x,
      0.81,
      0.409,
      0.339,
      0.525,
      0.066,
      0.032,
    ).rotation.x = 0.134;
    for (const t of [-1, 1]) {
      bar(
        fixed,
        chrome,
        [x + 0.069 * t, 1.053, 0.515],
        [x + 0.069 * t, 1.198, 0.515],
        0.008,
      );
      box(
        fixed,
        trim,
        x + 0.19 * t,
        0.78,
        0.371,
        0.093,
        0.467,
        0.112,
        0.044,
      ).rotation.x = 0.135;
    }
    box(fixed, leather, x, 1.215, 0.537, 0.273, 0.204, 0.143, 0.06);
    box(fixed, trim, s * 0.762, 0.599, 0.741, 0.108, 0.686, 1.234, 0.025);
    bar(
      fixed,
      trim,
      [s * 0.799, 0.737, cla ? 0.299 : 0.154],
      [s * 0.646, cla ? 1.367 : 1.431, cla ? 0.258 : 0.154],
      0.045,
    );
    bar(
      inside,
      graphite,
      [s * 0.811, 0.91, -1.077],
      [s * 0.64, 1.418, -0.347],
      0.048,
    );
    bar(
      inside,
      dark,
      [s * 0.792, 0.932, -1.089],
      [s * 0.615, 1.431, -0.34],
      0.016,
    );
    bar(
      inside,
      trim,
      [s * 0.646, 1.414, -0.36],
      [s * 0.646, 1.42, 0.873],
      0.034,
    );
    box(fixed, trim, s * 0.786, 0.278, -0.382, 0.093, 0.117, 1.142, 0.024);
    // Trim, pull handle and power-window switches.
    box(
      fixed,
      leather,
      s * 0.781,
      0.618,
      cla ? 0.239 : 0.152,
      0.101,
      0.63,
      0.103,
      0.021,
    );
    box(fixed, satin, s * 0.705, 0.847, 0.692, 0.012, 0.017, 0.978, 0.005);
    const door = s < 0 ? driver : fixed;
    box(door, paint, s * 0.808, 0.257, -0.399, 0.061, 0.122, 1.067, 0.024);
    box(
      door,
      leather,
      s * 0.802,
      0.608,
      cla ? -0.355 : -0.397,
      0.091,
      0.63,
      cla ? 1.138 : 1.061,
      0.042,
    );
    box(door, graphite, s * 0.753, 0.751, -0.387, 0.048, 0.243, 0.951, 0.024);
    box(
      door,
      trim,
      s * 0.749,
      0.91,
      cla ? -0.332 : -0.397,
      0.074,
      0.064,
      cla ? 1.19 : 1.05,
      0.031,
    );
    box(
      door,
      satin,
      s * 0.725,
      0.85,
      -0.433,
      0.011,
      0.018,
      0.831,
      0.005,
    ).rotation.x = 0.063;
    box(door, dark, s * 0.724, 0.807, -0.502, 0.03, 0.079, 0.202, 0.014);
    box(
      door,
      chrome,
      s * 0.703,
      0.812,
      -0.506,
      0.017,
      0.022,
      0.139,
      0.008,
    ).rotation.x = 0.08;
    box(door, leather, s * 0.704, 0.657, -0.233, 0.135, 0.086, 0.658, 0.04);
    bar(door, trim, [s * 0.686, 0.649, -0.362], [s * 0.72, 0.8, -0.43], 0.027);
    box(door, dark, s * 0.687, 0.702, -0.207, 0.078, 0.012, 0.155, 0.005);
    for (const t of [-1, 1])
      for (const k of [-1, 1])
        box(
          door,
          satin,
          s * 0.687 + 0.018 * t,
          0.71,
          -0.207 + 0.033 * k,
          0.021,
          0.007,
          0.039,
        );
    box(door, rubber, s * 0.73, 0.438, -0.271, 0.049, 0.144, 0.602, 0.023);
    box(door, graphite, s * 0.69, 0.412, -0.271, 0.045, 0.113, 0.637, 0.021);
    if (!cla) {
      bar(
        door,
        trim,
        [s * 0.817, 0.932, 0.114],
        [s * 0.656, 1.399, 0.114],
        0.022,
      );
      bar(
        door,
        trim,
        [s * 0.656, 1.399, 0.114],
        [s * 0.656, 1.384, -0.347],
        0.022,
      );
      bar(
        door,
        trim,
        [s * 0.656, 1.384, -0.347],
        [s * 0.82, 0.936, -0.935],
        0.021,
      );
    } // Side glass is translucent only from the driver's view.
    box(inside, pane, s * 0.749, 1.166, -0.066, 0.002, 0.505, 1.75).rotation.z =
      s * 0.337;
    box(
      inside,
      trim,
      s * 0.959,
      1.02,
      -0.735,
      0.263,
      0.143,
      0.091,
      0.043,
    ).rotation.y = -s * 0.38;

    bar(
      inside,
      dark,
      [s * 0.778, 0.942, -0.706],
      [s * 0.938, 0.991, -0.744],
      0.03,
    );
  }
  box(inside, paint, 0, 0.843, -1.557, 1.715, 0.133, 1.314, 0.064).rotation.x =
    -0.076;
  box(inside, pane, 0, 1.18, -0.73, 1.43, 0.003, 0.902).rotation.x = -0.566;
  box(inside, trim, 0, 1.398, -0.361, 1.294, 0.059, 0.11, 0.027);
  bar(fixed, rubber, [0, 1.398, -0.39], [0, 1.329, -0.458], 0.014);
  box(fixed, dark, 0, 1.316, -0.44, 0.232, 0.071, 0.037, 0.018);

  const dash =
    cla || m5
      ? (m5 ? m5Dashboard : claDashboard)({
          interior,
          fixed,
          driver,
          wheel,
          box,
          disc,
          ring,
          bar,
          display,
          leather,
          trim,
          dark,
          satin,
          chrome,
          graphite,
        })
      : fiatDashboard();
  function fiatDashboard() {
    // Dashboard, twin binnacle and horizontal silver fascia.
    box(fixed, leather, 0, 0.776, -0.826, 1.603, 0.374, 0.594, 0.102);
    box(fixed, graphite, 0, 0.809, -0.552, 1.501, 0.211, 0.102, 0.046);
    box(fixed, satin, 0, 0.887, -0.493, 1.469, 0.033, 0.029, 0.014);
    box(fixed, trim, 0.449, 0.727, -0.503, 0.487, 0.205, 0.074, 0.035);
    box(fixed, dark, 0.434, 0.794, -0.457, 0.175, 0.027, 0.02, 0.009);
    box(fixed, trim, -0.34, 0.955, -0.659, 0.511, 0.247, 0.286, 0.097);
    box(fixed, dark, -0.34, 0.954, -0.53, 0.459, 0.199, 0.081, 0.04);
    const gauges = display(interior, -0.34, 0.952, -0.486, 0.428, 0.17, 1024);
    for (const x of [-0.467, -0.213])
      ring(fixed, satin, x, 0.952, -0.482, 0.078, 0.004);
    for (const x of [-0.674, -0.114, 0.114, 0.675]) {
      const width = Math.abs(x) > 0.5 ? 0.124 : 0.067;
      box(fixed, satin, x, 0.918, -0.491, width, 0.131, 0.041, 0.019);
      box(fixed, dark, x, 0.918, -0.468, width - 0.012, 0.117, 0.015, 0.007);
      for (let j = -3; j <= 3; j++)
        box(
          fixed,
          graphite,
          x,
          0.918 + j * 0.014,
          -0.457,
          width - 0.024,
          0.005,
          0.009,
        );
      box(fixed, chrome, x, 0.92, -0.45, width * 0.43, 0.008, 0.009);
    }
    box(fixed, dark, 0, 0.931, -0.491, 0.198, 0.163, 0.068, 0.032);
    const screen = display(interior, 0, 0.931, -0.454, 0.171, 0.112, 512);
    box(fixed, leather, 0, 0.731, -0.489, 0.306, 0.184, 0.126, 0.049);
    for (const x of [-0.094, 0, 0.094]) {
      disc(fixed, satin, x, 0.733, -0.418, 0.04);
      disc(fixed, rubber, x, 0.733, -0.405, 0.035, 0.022);
      box(fixed, chrome, x, 0.758, -0.391, 0.004, 0.012, 0.004);
    }
    for (let i = -3; i <= 3; i++)
      box(
        fixed,
        i ? graphite : new T.MeshBasicMaterial({ color: 0xbf2b30 }),
        i * 0.036,
        0.813,
        -0.424,
        0.031,
        0.017,
        0.012,
        0.004,
      );
    // Three-spoke steering wheel with thumb controls.
    ring(wheel, leather, 0, 0, 0, 0.177, 0.019);
    ring(wheel, graphite, 0, 0, 0.009, 0.163, 0.003);
    for (const s of [-1, 1]) {
      bar(
        fixed,
        trim,
        [-0.34, 0.888, -0.401],
        [-0.34 + s * 0.218, 0.924, -0.398],
        0.013,
      );
      box(
        wheel,
        satin,
        s * 0.109,
        -0.018,
        0,
        0.134,
        0.064,
        0.028,
        0.013,
      ).rotation.z = s * 0.13;
      box(wheel, dark, s * 0.111, -0.013, 0.014, 0.085, 0.051, 0.021, 0.01);
      for (const a of [-1, 0, 1])
        for (const b of [-1, 1])
          box(
            wheel,
            graphite,
            s * 0.11 + 0.022 * a,
            -0.013 + 0.011 * b,
            0.027,
            0.019,
            0.018,
            0.008,
            0.003,
          );
      for (const a of [-1, 1])
        box(
          wheel,
          chrome,
          s * 0.11 + 0.022 * a,
          -0.001,
          0.032,
          0.009,
          0.002,
          0.002,
        );
      bar(wheel, satin, [s * 0.051, -0.042, 0], [s * 0.02, -0.166, 0], 0.014);
    }
    box(wheel, trim, 0, -0.108, 0, 0.051, 0.139, 0.029, 0.014);
    box(wheel, leather, 0, -0.015, 0.023, 0.17, 0.146, 0.071, 0.035);
    disc(wheel, satin, 0, 0, 0.061, 0.043);
    disc(wheel, dark, 0, 0, 0.068, 0.039);
    const badge = display(wheel, 0, 0, 0.075, 0.071, 0.071, 192);
    badge.panel.material.alphaTest = 0.45;
    const b = badge.ctx;
    b.fillStyle = "#981730";
    b.beginPath();
    b.arc(96, 96, 95, 0, Math.PI * 2);
    b.fill();
    b.fillStyle = "white";
    b.textAlign = "center";
    b.font = "900 126px Arial";
    b.fillText("FIAT", 96, 140, 155);

    function dial(ctx, x, max, step, value, unit) {
      ctx.save();
      ctx.translate(x, 203);
      const angle = (v) => -3.88 + (4.63 * v) / max;
      const radial = ctx.createRadialGradient(0, 0, 12, 0, 0, 181);
      radial.addColorStop(0, "#30363c");
      radial.addColorStop(1, "#070a0e");
      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(0, 0, 182, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i <= (5 * max) / step; i++) {
        const v = (i * step) / 5,
          a = angle(v),
          big = i % 5 === 0;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = unit === "rpm × 1000" && v >= 5 ? "#ff3a38" : "#e4ebfa";
        ctx.fillRect(big ? 139 : 152, -2, big ? 27 : 14, big ? 6 : 3);
        ctx.restore();
        if (big) {
          ctx.fillStyle = "#fff";
          ctx.font = "bold 27px Arial";
          ctx.fillText(v, 115 * Math.cos(a), 115 * Math.sin(a) + 9);
        }
      }
      ctx.fillStyle = "#c6cdd5";
      ctx.font = "21px Arial";
      ctx.fillText(unit, 0, 75);
      ctx.rotate(angle(value));
      ctx.fillStyle = "#ff3b36";
      ctx.beginPath();
      ctx.moveTo(-23, -7);
      ctx.lineTo(161, 0);
      ctx.lineTo(-23, 7);
      ctx.fill();
      ctx.fillStyle = "#9da2a8";
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    function radio(lights) {
      const c = screen.ctx;
      c.textAlign = "center";
      c.fillStyle = "#111720";
      c.fillRect(0, 0, 512, 336);
      c.fillStyle = "#bd1c32";
      c.fillRect(0, 52, 512, 5);
      c.fillRect(0, 267, 512, 5);
      c.fillStyle = "white";
      c.font = "bold 24px Arial";
      c.fillText("FM     •     MARMARA", 256, 35);
      c.font = "bold 59px Arial";
      c.fillText("İstanbul", 256, 164);
      c.fillStyle = "#c9d4de";
      c.font = "25px Arial";
      c.fillText(lights ? "Farlar açık" : "Radyo kapalı", 256, 216);
      c.fillStyle = "#faefef";
      c.fillText("Radyo      Medya      Telefon", 256, 312);
      screen.tex.needsUpdate = true;
    }
    return { gauges, dial, radio };
  }
  // Keep moving components separate, merge static surfaces by material.
  for (const g of [fixed, driver, wheel, inside]) {
    const sets = new Map();
    for (const part of [...g.children]) {
      if (
        part.userData.mirror ||
        part.material.map ||
        part.material.transparent
      )
        continue;
      part.updateMatrix();
      part.geometry.applyMatrix4(part.matrix);
      if (!sets.has(part.material)) sets.set(part.material, []);
      sets
        .get(part.material)
        .push(
          part.geometry.index ? part.geometry.toNonIndexed() : part.geometry,
        );
      g.remove(part);
    }
    for (const [mat, geos] of sets) mesh(g, mergeGeometries(geos), mat);
  }
  let last = "",
    previousLights;
  return {
    renderMirrors,
    setAmbient: dash.setAmbient,
    update(car, lights, angle, cockpit) {
      pivot.rotation.y = -angle;
      inside.visible = cockpit;
      wheel.rotation.z = -car.steer * 3;
      if (dash.draw) return dash.draw(car, lights);
      const { gauges, dial, radio } = dash;
      const speed = Math.round(Math.abs(car.v) * 3.6);
      const gear =
        car.v < -0.05
          ? "R"
          : speed
            ? "D" + Math.min(6, 1 + Math.floor(speed / 34))
            : "P";
      if (lights !== previousLights) {
        radio(lights);
        previousLights = lights;
      }
      const rpm = Math.round((car.rpm || 820) / 25) * 25;
      const key = speed + gear + lights + rpm;
      if (key === last) return;
      last = key;
      const c = gauges.ctx;
      c.fillStyle = "#080b10";
      c.fillRect(0, 0, 1024, 408);
      c.textAlign = "center";
      dial(c, 208, 7, 1, rpm / 1000, "rpm × 1000");
      dial(c, 816, 240, 20, speed, "km/h");
      c.fillStyle = "#eee";
      c.font = "bold 42px Arial";
      c.fillText(gear, 512, 101);
      c.fillStyle = "#d52f3a";
      c.fillRect(410, 119, 204, 4);
      c.fillRect(410, 292, 204, 4);
      c.fillStyle = "#fff";
      c.font = "bold 89px Arial";
      c.fillText(speed, 512, 221);
      c.font = "30px Arial";
      c.fillText("km/h", 512, 260);
      if (lights) {
        c.fillStyle = "#65ec98";
        c.fillText("FAR", 512, 340);
      }
      gauges.tex.needsUpdate = true;
    },
  };
}
