import { buildM5 } from "./m5.js";
import { buildCLA } from "./cla-body.js";
import { sedanCabin } from "./cabin.js";
import { buildEgea } from "./egea.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function vehicle(spec, index) {
  const root = new T.Group(),
    shell = new T.Group(),
    outside = new T.Group(),
    interior = new T.Group();
  root.add(shell, interior);
  shell.add(outside);
  const W = spec.width / 2,
    L = spec.length / 2,
    H = spec.height,
    suv = spec.type === "suv",
    short = suv || spec.type === "hatch",
    sport = ["coupe", "sport"].includes(spec.type);
  const paint = new T.MeshPhongMaterial({
    color: spec.color,
    shininess: 85,
    specular: 0x777777,
    side: T.DoubleSide,
  });
  const mat = (color) => new T.MeshPhongMaterial({ color, side: T.DoubleSide });
  const rubber = mat(0x151820),
    trim = mat(0x272d36),
    chrome = mat(0xc3cad3),
    glass = mat(0x25445c),
    leather = mat(0x222831);
  glass.specular.setHex(0x91cfea);
  glass.shininess = 11;
  const bright = (color) => new T.MeshBasicMaterial({ color });
  const tail = bright(0xbb1016),
    beam = bright(0xbad2df),
    led = bright(0xff4d36);
  function mesh(g, geo, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  }
  function block(g, m, x, y, z, w, h, l, r = 0) {
    return mesh(
      g,
      r ? new RoundedBoxGeometry(w, h, l, 2, r) : new T.BoxGeometry(w, h, l),
      m,
      x,
      y,
      z,
    );
  }
  const wheels = [];
  let hinge, cabin;
  const build = { cla: buildCLA, egea: buildEgea, m5: buildM5 }[spec.body];
  if (build)
    hinge = build({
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
    });
  else {
    // Cross sections run from grille to trunk in local coordinates.
    function loft(rows, m) {
      let pts = [];
      let rings = rows.map(([z, y, w, base, bw]) => [
        [-bw, base, z],
        [-w, y - 0.055, z],
        [-w * 0.83, y, z],
        [w * 0.83, y, z],
        [w, y - 0.055, z],
        [bw, base, z],
      ]);
      for (let i = 1; i < rings.length; i++)
        for (let j = 0; j < 6; j++) {
          let a = rings[i - 1],
            b = rings[i],
            k = (j + 1) % 6;
          pts.push(...a[j], ...b[j], ...b[k], ...a[j], ...b[k], ...a[k]);
        }
      for (let ring of [rings[0], rings.at(-1)])
        for (let i = 1; i < 5; i++)
          pts.push(...ring[0], ...ring[i], ...ring[i + 1]);
      let geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      geo.computeVertexNormals();
      mesh(outside, geo, m);
    }
    const waist = H * 0.625,
      back = L * (short ? 0.9 : 0.72),
      rear = back - (short ? 0.26 : 0.63);
    loft(
      [
        [-L, (0.71 * H) / 1.5, W * 0.88, 0.27, W * 0.88],
        [-L + 0.23, waist - 0.1, W, 0.19, W * 0.98],
        [-L * 0.55, waist, W, 0.18, W],
        [L * 0.62, waist + 0.03, W, 0.18, W],
        [L - 0.16, waist, W * 0.99, 0.21, W * 0.96],
        [L, waist - 0.065, W * 0.91, 0.27, W * 0.9],
      ],
      paint,
    );
    loft(
      [
        [-L * 0.54, waist + 0.05, W * 0.92, waist - 0.025, W * 0.93],
        [-L * 0.19, H - 0.04, W * 0.77, waist - 0.025, W * 0.95],
        [rear, H - 0.04, W * 0.78, waist, W * 0.95],
        [back, waist + 0.09, W * 0.91, waist - 0.01, W * 0.93],
      ],
      glass,
    );
    block(
      outside,
      paint,
      0,
      H - 0.05,
      (rear - L * 0.19) / 2,
      W * 1.6,
      0.105,
      rear + L * 0.19 + 0.11,
      0.052,
    );
    block(outside, trim, 0, 0.37, -L, 1.39, 0.25, 0.052, 0.025);
    block(outside, rubber, 0, 0.29, L, 1.48, 0.16, 0.054, 0.026);
    block(outside, chrome, 0, waist - 0.24, L, 0.94, 0.028, 0.045);
    if (sport)
      block(
        outside,
        trim,
        0,
        waist + 0.01,
        L - 0.1,
        W * 1.86,
        0.07,
        0.19,
        0.024,
      );

    for (let side of [-1, 1]) {
      block(outside, trim, side * W, 0.245, 0, 0.07, 0.1, spec.base - 0.56);
      block(
        outside,
        paint,
        side * (W + 0.062),
        waist + 0.05,
        -0.76,
        0.22,
        0.13,
        0.27,
        0.06,
      );
      block(
        outside,
        chrome,
        side * W * 0.958,
        waist,
        0,
        0.034,
        0.035,
        L * 1.15,
      );
      block(
        outside,
        paint,
        side * W * 0.873,
        (waist + H) / 2,
        0.22,
        0.09,
        H - waist - 0.04,
        0.12,
      ).rotation.z = side * 0.29;
      for (let z of [0, 0.92])
        if (z === 0 || spec.type !== "coupe")
          block(outside, chrome, side * W, waist - 0.1, z, 0.048, 0.037, 0.18);
      block(
        outside,
        tail,
        side * W * 0.68,
        waist - 0.164,
        L,
        0.47,
        0.145,
        0.086,
        0.034,
      );
      block(
        outside,
        led,
        side * W * 0.68,
        waist - 0.125,
        L + 0.046,
        0.4,
        0.023,
        0.011,
      );
      block(
        outside,
        beam,
        side * W * 0.68,
        H * 0.43,
        -L,
        0.44,
        0.127,
        0.072,
        0.03,
      );
      block(
        outside,
        chrome,
        side * 0.57,
        0.25,
        L + 0.026,
        0.16,
        0.07,
        0.1,
        0.024,
      );
      for (let front of [-1, 1]) {
        let steer = new T.Group(),
          spin = new T.Group();
        steer.position.set(
          side * (W - 0.073),
          suv ? 0.38 : 0.333,
          front * spec.base * 0.5,
        );
        outside.add(steer);
        steer.add(spin);
        wheels.push({ steer, spin, front: front < 0 });
        const radius = suv ? 0.375 : 0.33;
        for (let [r, depth, m] of [
          [radius, 0.235, rubber],
          [radius * 0.72, 0.244, chrome],
          [radius * 0.63, 0.25, trim],
          [radius * 0.21, 0.27, chrome],
        ]) {
          mesh(spin, new T.CylinderGeometry(r, r, depth, 24), m).rotation.z =
            Math.PI / 2;
        }
        for (let i = 0; i < 5; i++)
          block(
            spin,
            chrome,
            side * 0.131,
            0,
            0,
            0.018,
            radius * 1.3,
            0.027,
          ).rotation.x = (i * Math.PI) / 5;
      }
    }
    function textPanel(g, str, bg, fg, x, y, z, width, height) {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 108;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 108);
      ctx.fillStyle = "#1657b7";
      ctx.fillRect(0, 0, 35, 108);
      ctx.fillStyle = "white";
      ctx.font = "bold 21px Arial";
      ctx.fillText("TR", 3, 90);
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.font = "bold 88px Arial";
      ctx.fillText(str, 273, 86, 448);
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      mesh(
        g,
        new T.PlaneGeometry(width, height),
        new T.MeshBasicMaterial({ map: tex }),
        x,
        y,
        z,
      );
    }
    textPanel(
      outside,
      "34 MR " + String(index + 1).padStart(3, "0"),
      "#f6f7f6",
      "#14202c",
      0,
      waist - 0.36,
      L + 0.042,
      0.63,
      0.14,
    );
    block(outside, tail, 0, waist + 0.108, back, 0.48, 0.04, 0.057);
  }
  const shadow = mesh(
    root,
    new T.PlaneGeometry(W * 2.04, L * 1.99),
    new T.MeshBasicMaterial({
      color: 0x111622,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    0,
    0.047,
    0,
  );
  if (hinge) {
    const mask = document.createElement("canvas");
    mask.width = mask.height = 128;
    const brush = mask.getContext("2d");
    brush.filter = "blur(6px)";
    brush.fillStyle = "#fff";
    brush.beginPath();
    brush.roundRect(13, 11, 102, 106, 15);
    brush.fill();
    shadow.material.map = new T.CanvasTexture(mask);
    shadow.material.opacity = 0.64;
    shadow.scale.set(1.28, 1.16, 1);
  }
  shadow.rotation.x = -Math.PI / 2;
  const eye = H - 0.245;
  if (hinge)
    cabin = sedanCabin({
      spec,
      interior,
      block,
      mesh,
      paint,
      trim,
      leather,
      chrome,
      rubber,
    });
  else {
    block(interior, leather, 0, eye - 0.43, -0.71, 2 * W, 0.35, 0.61, 0.08);
    block(interior, chrome, 0, eye - 0.396, -0.398, 2 * W, 0.021, 0.018);
    block(interior, paint, 0, eye - 0.414, -1.5, 1.75, 0.15, 1.37, 0.07);
    const wheel = new T.Group();
    wheel.position.set(-0.34, eye - 0.306, -0.38);
    wheel.rotation.x = -0.29;
    interior.add(wheel);
    mesh(wheel, new T.TorusGeometry(0.177, 0.021, 8, 36), rubber);
    block(wheel, leather, 0, 0, 0, 0.15, 0.112, 0.075, 0.024);
    block(wheel, chrome, 0, 0.003, -0.01, 0.335, 0.028, 0.023);
    block(wheel, trim, 0, -0.095, 0, 0.054, 0.16, 0.026);
    for (let side of [-1, 1]) {
      block(
        interior,
        trim,
        side * W * 0.96,
        eye,
        -0.61,
        0.104,
        1.72,
        0.13,
      ).rotation.x = -0.71;
      mesh(
        interior,
        new T.CylinderGeometry(0.075, 0.075, 0.018, 28),
        bright(0x1d4052),
        -0.34 + side * 0.09,
        eye - 0.229,
        -0.5,
      ).rotation.x = Math.PI / 2;
    }
    block(interior, trim, 0.12, eye - 0.3, -0.42, 0.39, 0.205, 0.052, 0.018);
    block(
      interior,
      bright(0x2b5766),
      0.12,
      eye - 0.3,
      -0.39,
      0.353,
      0.17,
      0.014,
    );

    const dash = document.createElement("canvas");
    dash.width = 512;
    dash.height = 256;
    const ctx = dash.getContext("2d"),
      texture = new T.CanvasTexture(dash);
    texture.colorSpace = T.SRGBColorSpace;
    mesh(
      interior,
      new T.PlaneGeometry(0.345, 0.161),
      new T.MeshBasicMaterial({ map: texture }),
      0.12,
      eye - 0.3,
      -0.379,
    );
    let lastSpeed = -1;
    function instrument(c) {
      const v = Math.round(Math.abs(c.v) * 3.6);
      if (lastSpeed === v) return;
      lastSpeed = v;
      ctx.fillStyle = "#0f2331";
      ctx.fillRect(0, 0, 512, 256);
      ctx.font = "bold 32px Arial";
      ctx.fillStyle = "#70f3d9";
      ctx.fillText("M A R M A R A", 27, 46);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 112px Arial";
      ctx.fillText(String(v), 24, 171);
      ctx.font = "bold 34px Arial";
      ctx.fillText("km/sa", 245, 170);
      ctx.fillStyle = "#ffbc66";
      ctx.fillText(c.v < 0 ? "R" : v ? "D" : "P", 432, 48);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = i / 24 < v / spec.top ? "#6bf1d1" : "#395765";
        ctx.fillRect(27 + i * 19, 205, 15, 17);
      }
      texture.needsUpdate = true;
    }
    for (const side of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        let angle = i * 0.53;
        block(
          interior,
          bright(0x9de9f4),
          -0.34 + side * 0.09 + Math.sin(angle) * 0.058,
          eye - 0.231 + Math.cos(angle) * 0.058,
          -0.482,
          0.004,
          0.014,
          0.003,
        ).rotation.z = -angle;
      }
    }
    cabin = {
      update(c) {
        instrument(c);
        wheel.rotation.z = -c.steer * 3;
      },
    };
  }
  const headlights = new T.SpotLight(0xfff4cd, 0, 44, 0.52, 0.54, 1.35);
  headlights.position.set(0, 0.8, -L);
  headlights.target.position.set(0, -0.5, -15);
  root.add(headlights, headlights.target);

  if (spec.model)
    new GLTFLoader().load(
      spec.model,
      (gltf) => {
        let model = gltf.scene,
          bounds = new T.Box3().setFromObject(model),
          size = bounds.getSize(new T.Vector3()),
          center = bounds.getCenter(new T.Vector3());
        model.scale.set(spec.width / size.x, H / size.y, spec.length / size.z);
        model.position.set(
          -center.x * model.scale.x,
          -bounds.min.y * model.scale.y,
          -center.z * model.scale.z,
        );
        shell.add(model);
        outside.visible = false;
      },
      undefined,
      () => console.warn("Model yÃ¼klenemedi, standart gÃ¶vde aktif."),
    );
  return {
    root,
    eye,
    renderMirrors: cabin.renderMirrors,
    setAmbient: cabin.setAmbient,
    update(c, cockpit, lights, angle = 0) {
      root.position.set(c.x, c.h + 0.018 + (c.lift || 0), c.z);
      if (hinge) {
        hinge.rotation.y = -angle;
        hinge.userData.onSwing?.(angle);
      }
      if (cockpit || angle > 0) cabin.update(c, lights, angle, cockpit);
      root.rotation.set(c.pitch, -c.yaw, c.roll, "YXZ");
      shell.visible = !cockpit;
      interior.visible = cockpit || angle > 0;
      for (let [i, w] of wheels.entries()) {
        w.steer.position.y =
          (spec.radius ?? (suv ? 0.38 : 0.333)) + (c.travel?.[i] || 0);
        w.spin.rotation.x = c.spin;
        if (w.front) w.steer.rotation.y = -c.steer;
      }
      tail.color.setHex(c.braking ? 0xff4935 : lights ? 0xeb1414 : 0x9b1418);
      beam.color.setHex(lights ? 0xfff9db : 0xa6c3dc);
      headlights.intensity = lights ? 145 : 0;
    },
  };
}
