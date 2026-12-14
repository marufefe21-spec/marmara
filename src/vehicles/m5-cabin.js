import * as T from "three";
import { ambientColor } from "./cla-cabin.js";
import { badge, roundel } from "./m5-face.js";

export function m5Dashboard({
  interior,
  fixed,
  driver,
  wheel,
  box,
  disc,
  bar,
  display,
  leather,
  trim,
  dark,
  satin,
  graphite,
}) {
  const light = new T.MeshBasicMaterial({ color: ambientColor(47) });
  const red = new T.MeshBasicMaterial({ color: 0xee1839 });
  box(fixed, leather, 0, 0.762, -0.835, 1.62, 0.361, 0.612, 0.077);
  box(fixed, graphite, 0, 0.837, -0.54, 1.543, 0.167, 0.105, 0.028);
  box(fixed, dark, 0, 0.88, -0.48, 1.49, 0.062, 0.025, 0.009);
  for (let j = 0; j < 3; j++)
    box(fixed, satin, 0, 0.859 + j * 0.018, -0.465, 1.47, 0.004, 0.006);
  box(fixed, light, 0, 0.827, -0.471, 1.504, 0.019, 0.017, 0.005);
  box(fixed, satin, 0, 0.807, -0.479, 1.495, 0.009, 0.011);
  box(fixed, dark, 0, 0.733, -0.475, 0.344, 0.079, 0.08, 0.024);
  for (let i = -5; i <= 5; i++)
    box(fixed, i ? satin : red, i * 0.027, 0.74, -0.43, 0.018, 0.009, 0.012);
  box(fixed, trim, 0, 0.69, -0.14, 0.176, 0.037, 0.26, 0.015);
  disc(fixed, satin, 0.034, 0.715, -0.118, 0.044, 0.034).rotation.x = 0;
  disc(fixed, dark, 0.034, 0.734, -0.118, 0.038, 0.006).rotation.x = 0;
  box(fixed, red, -0.039, 0.72, -0.193, 0.031, 0.022, 0.046, 0.01);
  // Angled media panel joins the instrument cluster at its right edge.
  box(fixed, dark, -0.34, 0.989, -0.551, 0.389, 0.178, 0.046, 0.017);
  const cluster = display(interior, -0.34, 0.989, -0.525, 0.371, 0.155, 840);
  box(
    fixed,
    dark,
    0.088,
    0.989,
    -0.526,
    0.477,
    0.178,
    0.046,
    0.017,
  ).rotation.y = -0.125;
  const media = display(interior, 0.084, 0.989, -0.5, 0.461, 0.155, 900);
  media.panel.rotation.y = -0.125;
  for (const s of [-1, 1]) {
    bar(
      s < 0 ? driver : fixed,
      light,
      [s * 0.718, 0.837, -0.847],
      [s * 0.714, 0.776, 0.06],
      0.006,
    );
    box(wheel, satin, s * 0.119, 0.01, -0.032, 0.036, 0.154, 0.012, 0.005);
    box(wheel, red, s * 0.092, 0.057, -0.007, 0.034, 0.023, 0.021, 0.007);
    box(
      wheel,
      satin,
      s * 0.104,
      -0.01,
      0,
      0.136,
      0.062,
      0.035,
      0.013,
    ).rotation.z = s * 0.095;
    box(wheel, dark, s * 0.11, -0.006, 0.017, 0.107, 0.052, 0.023, 0.011);
    for (let j = -1; j <= 1; j++)
      box(
        wheel,
        j ? satin : graphite,
        s * 0.11 + 0.026 * j,
        -0.005,
        0.032,
        0.015,
        j ? 0.006 : 0.029,
        0.009,
        0.002,
      );
    bar(wheel, graphite, [s * 0.034, -0.04, 0], [s * 0.057, -0.151, 0], 0.018);
    bar(
      wheel,
      satin,
      [s * 0.025, -0.063, 0.021],
      [s * 0.042, -0.141, 0.012],
      0.005,
    );
  }
  // Flat-bottom rim with a twelve o'clock marker.
  const rim = (a) => [
    0.178 * Math.sin(a),
    Math.max(-0.149, 0.178 * Math.cos(a)),
    0,
  ];

  const curve = new T.CatmullRomCurve3(
    Array.from(
      { length: 60 },
      (_, j) => new T.Vector3(...rim((j * Math.PI) / 30)),
    ),
    true,
  );
  wheel.add(
    new T.Mesh(new T.TubeGeometry(curve, 96, 0.019, 12, true), leather),
  );
  box(wheel, red, 0, 0.178, 0, 0.016, 0.04, 0.04, 0.006);
  disc(wheel, leather, 0, 0, 0.01, 0.079, 0.059);
  const logo = display(wheel, 0, 0, 0.041, 0.067, 0.067, 160);
  logo.panel.material.transparent = true;
  roundel(logo.ctx, 80, 80, 77);
  logo.tex.needsUpdate = true;
  let last = "",
    color = 47;
  function draw(car, lights) {
    const speed = Math.round(Math.abs(car.v) * 3.6),
      rpm = Math.round((car.rpm || 820) / 50) * 50;
    const gear = car.v < -0.01 ? "R" : speed ? "D" : "P";
    const key = [speed, rpm, gear, lights, color].join("/");
    if (last === key) return;
    last = key;
    const c = cluster.ctx;
    const bg = c.createLinearGradient(0, 0, 840, 0);
    ["#113354", "#040814", "#050813", "#500c23"].forEach((v, i) =>
      bg.addColorStop(i / 3, v),
    );
    c.fillStyle = bg;
    c.fillRect(0, 0, 840, 360);
    for (const s of [-1, 1]) {
      c.save();
      c.translate(420, 0);
      c.scale(s, 1);
      for (let i = 0; i < 36; i++) {
        c.fillStyle =
          i / 36 < (s < 0 ? speed / 250 : rpm / 7200)
            ? s < 0
              ? "#37cfff"
              : "#ff254a"
            : "#434959";
        c.fillRect(203 + Math.abs(i - 18) * 5, 303 - i * 7, i % 6 ? 28 : 52, 5);
      }
      c.restore();
    }
    c.textAlign = "center";
    c.fillStyle = "white";
    c.font = "bold 126px Arial";
    c.fillText(speed, 420, 213);
    c.font = "29px Arial";
    c.fillText("km/h", 420, 259);
    c.fillText(rpm + " rpm", 699, 197);
    c.font = "bold 55px Arial";
    c.fillText(gear, 128, 201);
    badge(c, 380, 69, 0.9);
    if (lights) {
      c.fillStyle = "#59ffaa";
      c.fillRect(144, 70, 44, 8);
    }
    cluster.tex.needsUpdate = true;
    const m = media.ctx;
    m.fillStyle = "#070e1f";
    m.fillRect(0, 0, 900, 360);
    badge(m, 42, 65, 1.1);
    m.fillStyle = "white";
    m.font = "bold 31px Arial";
    m.fillText("M  HYBRID", 195, 62);
    for (const [i, title] of ["MOTOR", "HIZ", "FAR"].entries()) {
      const x = 42 + i * 279;
      m.fillStyle = "#15233b";
      m.fillRect(x, 101, 255, 191);
      m.fillStyle = "#" + light.color.getHexString();
      m.fillRect(x, 101, 255, 7);
      m.fillStyle = "#99b9d9";
      m.font = "26px Arial";
      m.fillText(title, x + 21, 157);
      m.fillStyle = "white";
      m.font = "bold 38px Arial";
      m.fillText(
        [rpm + " rpm", speed + " km/h", lights ? "Açık" : "Kapalı"][i],
        x + 21,
        239,
      );
    }
    m.font = "25px Arial";
    m.fillText(
      "21.0°                  M A R M A R A                   21.0°",
      153,
      333,
    );
    media.tex.needsUpdate = true;
  }
  return {
    draw,
    setAmbient(n) {
      color = n;
      light.color.copy(ambientColor(n));
    },
  };
}
