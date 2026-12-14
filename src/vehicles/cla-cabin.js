import * as T from "three";
import { emblem } from "./cla.js";

export function ambientColor(n) {
  return new T.Color().setHSL(n / 64, 0.97, 0.53, T.SRGBColorSpace);
}
export function claDashboard({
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
}) {
  const light = new T.MeshBasicMaterial({ color: ambientColor(47) });
  const black = new T.MeshPhongMaterial({ color: 0x070b13, shininess: 89 });
  box(fixed, leather, 0, 0.75, -0.826, 1.61, 0.358, 0.602, 0.085);
  box(fixed, graphite, 0, 0.804, -0.541, 1.52, 0.174, 0.093, 0.041);
  box(fixed, satin, 0, 0.784, -0.491, 1.497, 0.032, 0.025, 0.012);
  box(fixed, light, 0, 0.8, -0.477, 1.484, 0.009, 0.008, 0.004);
  box(fixed, light, 0, 0.897, -0.512, 1.475, 0.008, 0.009, 0.004);
  box(fixed, black, -0.169, 0.995, -0.553, 0.72, 0.167, 0.049, 0.023);
  const cluster = display(interior, -0.34, 0.995, -0.525, 0.317, 0.138, 768);
  const media = display(interior, 0.006, 0.995, -0.525, 0.328, 0.138, 768);
  for (const x of [-0.673, -0.103, 0, 0.103, 0.673]) {
    const y = Math.abs(x) > 0.5 ? 0.856 : 0.844;
    disc(fixed, black, x, y, -0.474, 0.052, 0.047);
    ring(fixed, satin, x, y, -0.446, 0.048, 0.005);
    ring(fixed, light, x, y, -0.44, 0.042, 0.003);
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5;
      box(
        fixed,
        satin,
        x + 0.025 * Math.cos(a),
        y + 0.025 * Math.sin(a),
        -0.44,
        0.029,
        0.004,
        0.008,
      ).rotation.z = a + 0.34;
    }
    disc(fixed, chrome, x, y, -0.436, 0.014);
    disc(fixed, trim, x, y, -0.429, 0.009);
  }
  box(fixed, black, 0, 0.711, -0.479, 0.333, 0.065, 0.091, 0.028);
  for (let j = -4; j <= 4; j++)
    box(
      fixed,
      j ? satin : light,
      j * 0.034,
      0.719,
      -0.427,
      0.026,
      0.009,
      0.023,
      0.004,
    );
  box(fixed, black, 0, 0.683, -0.148, 0.174, 0.026, 0.262, 0.013);
  box(fixed, graphite, 0, 0.703, -0.126, 0.116, 0.021, 0.141, 0.01);
  for (const s of [-1, 1]) {
    const door = s < 0 ? driver : fixed;
    bar(
      door,
      light,
      [s * 0.719, 0.866, -0.84],
      [s * 0.718, 0.815, 0.06],
      0.006,
    );
    bar(
      fixed,
      light,
      [s * 0.111, 0.669, -0.324],
      [s * 0.111, 0.669, 0.005],
      0.004,
    );
    bar(
      fixed,
      trim,
      [-0.34, 0.917, -0.356],
      [-0.34 + s * 0.215, 0.948, -0.354],
      0.012,
    );
    box(wheel, satin, s * 0.102, 0, -0.015, 0.032, 0.138, 0.012, 0.005);
    for (const t of [-1, 1]) {
      box(
        wheel,
        satin,
        s * 0.112,
        t * 0.028,
        0,
        0.128,
        0.036,
        0.022,
        0.01,
      ).rotation.z = s * 0.063;
      box(
        wheel,
        black,
        s * 0.112,
        t * 0.028,
        0.014,
        0.099,
        0.027,
        0.014,
        0.006,
      );
      for (let n = -1; n <= 1; n++)
        box(
          wheel,
          chrome,
          s * 0.112 + 0.022 * n,
          t * 0.028,
          0.022,
          0.011,
          0.003,
          0.003,
        );
    }
    bar(
      wheel,
      satin,
      [s * 0.044, -0.042, 0.008],
      [s * 0.018, -0.159, 0.003],
      0.014,
    );
  }
  ring(wheel, leather, 0, 0, 0, 0.176, 0.018);
  ring(wheel, graphite, 0, 0, 0.009, 0.162, 0.003);
  box(wheel, light, 0, 0.177, 0, 0.011, 0.037, 0.038, 0.005);
  disc(wheel, leather, 0, 0, 0.018, 0.077, 0.056);
  ring(wheel, satin, 0, 0, 0.047, 0.072, 0.003);
  const badge = display(wheel, 0, 0, 0.051, 0.087, 0.087, 192);
  badge.panel.material.alphaTest = 0.45;
  emblem(badge.ctx, 96, 96, 92);
  let color = 47,
    last = "";
  const setAmbient = (n) => {
    color = n;
    light.color.copy(ambientColor(n));
  };
  const gradient = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#060e1d");
    g.addColorStop(0.6, "#102b4e");
    g.addColorStop(1, "#060d19");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center";
  };
  function draw(car, lights) {
    const v = Math.round(Math.abs(car.v) * 3.6),
      rpm = Math.round((car.rpm || 800) / 50) * 50;
    const gear =
      car.v < -0.05 ? "R" : v ? "D" + Math.min(6, 1 + Math.floor(v / 34)) : "P";
    const key = [v, rpm, gear, lights, color].join("/");
    if (key === last) return;
    last = key;
    const c = cluster.ctx;
    gradient(c, 768, 335);
    for (const [x, value, max, unit] of [
      [167, v, 260, "km/h"],
      [600, rpm, 7000, "rpm"],
    ]) {
      c.save();
      c.translate(x, 167);
      c.strokeStyle = "#407195";
      c.lineWidth = 11;
      c.beginPath();
      c.arc(0, 0, 134, 2.31, 7.11);
      c.stroke();
      c.strokeStyle = "#49deff";
      c.beginPath();
      c.arc(0, 0, 134, 2.31, 2.31 + (4.8 * value) / max);
      c.stroke();
      for (let i = 0; i <= 40; i++) {
        c.save();
        c.rotate(2.31 + i * 0.12);
        c.fillStyle = i > 34 ? "#ff6446" : "#9bdeff";
        c.fillRect(114, 0, i % 5 ? 6 : 14, 3);
        c.restore();
      }
      c.fillStyle = "#fff";
      c.font = "bold " + (x === 167 ? 96 : 64) + "px Arial";
      c.fillText(value, 0, 23);
      c.font = "28px Arial";
      c.fillText(unit, 0, 68);
      c.restore();
    }
    c.fillStyle = "#fff";
    c.font = "bold 52px Arial";
    c.fillText(gear, 384, 173);
    if (lights) {
      c.fillStyle = "#54ffb1";
      c.font = "26px Arial";
      c.fillText("FAR", 384, 225);
    }
    cluster.tex.needsUpdate = true;
    const m = media.ctx;
    gradient(m, 768, 324);
    m.fillStyle = "#d6f3ff";
    m.font = "bold 31px Arial";
    m.fillText("CLA 200     /     AMG LINE", 384, 62);
    const glow = m.createRadialGradient(384, 190, 5, 384, 190, 360);
    glow.addColorStop(0, "#" + light.color.getHexString());
    glow.addColorStop(1, "#061123");
    m.fillStyle = glow;
    m.fillRect(10, 88, 748, 159);
    emblem(m, 384, 165, 66);
    m.fillStyle = "#ffffff";
    m.font = "bold 31px Arial";
    m.fillText(
      "Ambiyans   " +
        String(color + 1).padStart(2, "0") +
        "     •     " +
        (lights ? "Farlar açık" : "Farlar kapalı"),
      384,
      294,
    );
    media.tex.needsUpdate = true;
  }
  return { setAmbient, draw };
}
