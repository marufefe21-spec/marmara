import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const lerp = T.MathUtils.lerp;
function interpolate(sections, z) {
  let j = 1;
  while (j < sections.length - 1 && sections[j][0] < z) j++;
  const a = sections[j - 1],
    b = sections[j],
    p = sections[j - 2] || a,
    q = sections[j + 1] || b;
  const d = b[0] - a[0],
    u = (z - a[0]) / d;
  return a.map(
    (v, i) =>
      lerp(v, b[i], u * u * (3 - 2 * u)) +
      d *
        u *
        (1 - u) *
        (((1 - u) * (b[i] - p[i])) / (b[0] - p[0]) -
          (u * (q[i] - v)) / (q[0] - a[0])),
  );
}

// Soft envelope reflections describe the shoulder and sill without another render pass.
function lacquer(material, strength) {
  const m = material.clone();
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec3 reflected=reflect(-normalize(vViewPosition),normal);
 float elevation=inverseTransformDirection(reflected,viewMatrix).y;
 float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 vec3 strip=mix(vec3(.024,.032,.05),vec3(.38,.53,.72),smoothstep(-.09,.36,elevation));
 strip+=vec3(.33,.42,.52)*(1.-smoothstep(.0,.084,abs(elevation-.192)));
 strip+=vec3(.09,.13,.18)*(1.-smoothstep(.0,.035,abs(elevation+.36)));
 outgoingLight=mix(outgoingLight,strip,clamp((.115+rim*.34)*${strength.toFixed(2)},.0,.64));
 #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => "cla_finish_" + strength;
  return m;
}
export function buildShell(
  {
    outside,
    paint,
    beam,
    tail,
    chrome,
    trim,
    rubber,
    block,
    mesh,
    wheels,
    spec,
  },
  profile,
) {
  const { sections, panel } = profile;
  const section = (z) => interpolate(sections, z);
  const skin = lacquer(paint, 1.26),
    glass = lacquer(
      new T.MeshPhongMaterial({ color: 0x0b1622, side: T.DoubleSide }),
      0.72,
    );
  const black = new T.MeshPhongMaterial({
      color: 0x101318,
      side: T.DoubleSide,
    }),
    seam = new T.MeshBasicMaterial({ color: 0x111822, side: T.DoubleSide });
  const graphite = new T.MeshPhongMaterial({
    color: 0x2c303a,
    shininess: 56,
    specular: 0x6a7582,
  });
  const red = new T.MeshBasicMaterial({ color: 0xa00924, side: T.DoubleSide });
  const hinge = new T.Group(),
    door = new T.Group();
  hinge.position.set(-0.85, 0, -0.948);
  door.position.copy(hinge.position).negate();
  const openingGlass = lacquer(
    new T.MeshPhongMaterial({
      color: 0x122232,
      side: T.DoubleSide,
      transparent: true,
    }),
    0.72,
  );
  hinge.userData.onSwing = (angle) => {
    openingGlass.opacity = 1 - 0.65 * Math.min(1, angle * 3);
  };
  hinge.add(door);
  outside.add(hinge);
  const half = spec.length / 2,
    ax = spec.base / 2,
    arch = profile.arch ?? 0.356,
    hub = spec.radius ?? 0.333;
  function patch(g, m, n, k, fn) {
    const coords = [],
      uv = [],
      ix = [];
    for (let j = 0; j <= k; j++)
      for (let i = 0; i <= n; i++) {
        const a = coords.length / 3,
          b = a + n + 1;
        coords.push(...fn(i / n, j / k));
        uv.push(i / n, j / k);
        if (i < n && j < k) ix.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    return mesh(g, geo, m);
  }
  function stroke(g, m, fn, r, n = 20) {
    const pts = Array.from(
      { length: n + 1 },
      (_, i) => new T.Vector3(...fn(i / n)),
    );
    mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, r, 6), m);
  }
  // Rounded plan view, with a recessed lower bumper and a short upturned lip.
  function wrap(x, y, z) {
    if (profile.wrap) return profile.wrap(x, y, z, half);
    if (z > 1.72) {
      // Roll the deck over the shoulders. Tuck the diffuser under the bumper.
      const f = (z - 1.72) / (half - 1.72);
      const edge = Math.abs(x) / 0.82;
      const low = 1 - T.MathUtils.smoothstep(y, 0.16, 0.53);
      const deck = T.MathUtils.smoothstep(y, 0.63, 1.035);
      const round = 0.16 * edge ** 2 + 0.107 * edge ** 6;
      const inset =
        0.089 * low +
        0.092 * deck +
        0.016 * Math.exp(-(((y - 0.59) / 0.071) ** 2));
      return [x, y, z - f * f * (round + inset)];
    }
    const u = Math.max(0, (Math.abs(z) - 1.68) / (half - 1.68));
    return [
      x,
      y,
      z -
        Math.sign(z) *
          u *
          u *
          (0.127 * x * x +
            0.447 * Math.abs(x) ** 5 +
            0.056 * Math.max(0, 0.54 - y) +
            0.069 * T.MathUtils.smoothstep(y, 0.584, 0.793) +
            0.035 * Math.exp(-(((y - 0.36) / 0.065) ** 2))),
    ];
  }

  function base(z) {
    return (
      0.023 * T.MathUtils.smoothstep(z, 1.72, half) +
      0.128 +
      0.077 * Math.max(0, Math.abs(z) - 1.56)
    );
  }
  function side(s, z, t, cut = false) {
    const [, w, h] = section(z),
      d = Math.abs(Math.abs(z) - ax);
    const y = lerp(
      cut ? hub + Math.sqrt(Math.max(0, arch * arch - d * d)) : base(z),
      h,
      t,
    );
    const y0 = (y - base(z)) / (h - base(z));
    const swell = Math.exp(-(((Math.abs(z) - ax) / 0.462) ** 2));
    const sculpt =
      (1 - swell) *
      (0.021 * Math.exp(-(((y0 - 0.41 - 0.067 * z) / 0.192) ** 2)) -
        0.009 * Math.exp(-(((y0 - 0.196 - 0.055 * z) / 0.056) ** 2)));
    if (profile.flank) return wrap(s * profile.flank(w, z, y0, swell), y, z);
    const x =
      w -
      (0.128 + 0.135 * T.MathUtils.smoothstep(z, 1.68, half)) *
        (y0 - (0.713 - 0.17 * T.MathUtils.smoothstep(z, 1.68, half))) ** 2 -
      sculpt -
      (0.032 - 0.017 * T.MathUtils.smoothstep(z, 1.72, half)) * y0 ** 14 -
      0.01 * (1 - swell) * Math.exp(-(((y0 - 0.816) / 0.081) ** 2));
    return wrap(s * x, y, z);
  }
  function belt(s, z) {
    const [, , h, b] = section(z);
    return wrap(s * b, h + 0.018, z);
  }
  function shoulder(s, z, t) {
    const a = side(s, z, 1),
      b = belt(s, z);
    return a.map(
      (v, i) =>
        lerp(v, b[i], t) +
        (i === 1 ? (z > 1.7 ? 0.004 : 0.012) * Math.sin(Math.PI * t) : 0),
    );
  }
  function top(z, u) {
    const [, , h, , , y] = section(z),
      x = u * section(z)[4];
    const rise = y - h;
    return wrap(
      x,
      y +
        (profile.bonnet?.(z, u) ?? 0) -
        (0.019 + rise * 0.064 + 0.032 * T.MathUtils.smoothstep(z, 1.83, half)) *
          u *
          u,
      z,
    );
  }
  function pillar(s, z, t) {
    const a = belt(s, z),
      b = top(z, s);
    return a.map(
      (v, i) =>
        lerp(v, b[i], t) + (i === 0 ? s * 0.017 * Math.sin(Math.PI * t) : 0),
    );
  }
  const breakAt =
    profile.breakAt ??
    ((t) => 0.162 + 0.141 * t - 0.047 * Math.sin(t * Math.PI));
  const leading = (t) => -0.959 + 0.049 * t * t;
  for (const s of [-1, 1]) {
    const front = s < 0 ? door : outside;
    const fn = (z, t) => side(s, z, t);
    const bounds = [
      () => -half,
      () => -ax - arch,
      () => -ax + arch,
      leading,
      breakAt,
      () => ax - arch,
      () => ax + arch,
      () => half,
    ];
    for (let i = 0; i < bounds.length - 1; i++) {
      const a = bounds[i],
        b = bounds[i + 1],
        cut = i === 1 || i === 5,
        g = i === 3 ? front : outside;
      const position = (u, t) =>
        lerp(a(t), b(t), cut ? (1 - Math.cos(Math.PI * u)) / 2 : u);
      patch(g, skin, cut ? 40 : 24, 22, (u, t) =>
        side(s, position(u, t), t, cut),
      );
      if (cut) {
        const lip = (u) => side(s, position(u, 0), 0, true);
        stroke(outside, skin, lip, 0.014, 38);
        patch(outside, black, 40, 1, (u, t) => {
          const p = lip(u);
          p[0] -= s * t * 0.26;
          return p;
        });
        for (const u of [0, 1]) {
          const z = position(u, 0);
          patch(outside, black, 1, 10, (v, t) => {
            const p = fn(z, (t * (hub - base(z))) / (section(z)[2] - base(z)));
            p[0] -= s * v * 0.26;
            return p;
          });
        }
      }
    }
    for (const zFn of [
      leading,
      breakAt,
      (t) => (profile.backDoor ?? 0.935) + 0.355 * t ** 3,
    ]) {
      stroke(
        outside,
        seam,
        (t) => {
          const z = zFn(t),
            p = fn(z, t);
          p[0] += s * 0.003;
          return p;
        },
        0.004,
      );
    }
    for (const [a, b, g] of [
      [-half, leading(1), outside],
      [leading(1), breakAt(1), front],
      [breakAt(1), half, outside],
    ]) {
      patch(g, skin, 52, 7, (u, t) => shoulder(s, lerp(a, b, u), t));
    }
    // Continuous teardrop window opening. The B pillar remains on the chassis.
    for (const [a, b, g, m] of [
      [-half, -0.91, outside, skin],
      [-0.91, breakAt(1), front, glass],
      [breakAt(1), profile.windowEnd ?? 1.566, outside, glass],
      [profile.windowEnd ?? 1.566, half, outside, skin],
    ]) {
      const win = m === glass;
      const lower = (z) =>
        win
          ? (profile.lower?.(z) ??
            0.026 + 0.715 * Math.max(0, (z - 0.95) / 0.616) ** 2)
          : 0;
      const upper = (z) =>
        win
          ? (profile.upper?.(z) ??
            0.946 - 0.185 * Math.max(0, (z - 0.91) / 0.656) ** 2)
          : 1;
      patch(g, win && g === door ? openingGlass : m, 42, 8, (u, v) => {
        const z = lerp(a, b, u);
        return pillar(s, z, lerp(lower(z), upper(z), v));
      });
      if (win) {
        patch(g, skin, 42, 3, (u, v) => {
          const z = lerp(a, b, u);
          return pillar(s, z, v * lower(z));
        });
        patch(outside, skin, 42, 3, (u, v) => {
          const z = lerp(a, b, u);
          return pillar(s, z, lerp(upper(z), 1, v));
        });
        for (const f of [lower, upper])
          stroke(
            outside,
            black,
            (u) => {
              const z = lerp(a, b, u);
              return pillar(s, z, f(z));
            },
            0.009,
            34,
          );
      }
    }
    patch(outside, black, 4, 12, (u, t) => {
      const p = pillar(s, breakAt(1) + 0.002 + 0.082 * u - 0.083 * t, t * 0.95);
      p[0] += 0.005 * s;
      return p;
    });
    patch(outside, black, 3, 9, (u, t) => {
      const p = pillar(
        s,
        (profile.quarter ?? 1.148) + 0.018 * u - 0.12 * t,
        0.09 + 0.84 * t,
      );
      p[0] += 0.004 * s;
      return p;
    });
    if (profile.sideDetail) {
      profile.sideDetail({
        outside,
        front,
        skin,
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
      });
      continue;
    }
    for (const z of [0.138, 1.047]) {
      const g = z < 0.5 ? front : outside;
      const [x, y] = fn(z, 0.877);
      block(g, black, x, y, z, 0.025, 0.041, 0.181, 0.012).rotation.x = -0.078;
      block(
        g,
        skin,
        x + s * 0.017,
        y + 0.01,
        z,
        0.033,
        0.029,
        0.172,
        0.014,
      ).rotation.x = -0.078;
    }
    block(outside, black, s * 0.817, 0.148, 0, 0.095, 0.068, 1.993, 0.028);
    stroke(
      outside,
      chrome,
      (u) => [
        s * 0.865,
        0.165 + 0.011 * Math.sin(Math.PI * u),
        lerp(-0.986, 0.986, u),
      ],
      0.007,
    );
    block(
      front,
      black,
      s * 0.87,
      0.964,
      -0.698,
      0.163,
      0.038,
      0.092,
      0.018,
    ).rotation.z = s * 0.29;
    block(front, black, s * 0.986, 1.002, -0.678, 0.218, 0.107, 0.155, 0.053);
    block(front, chrome, s * 0.993, 1.003, -0.605, 0.161, 0.072, 0.008, 0.004);
    block(front, beam, s * 1.014, 1.005, -0.745, 0.115, 0.008, 0.011, 0.004);
    for (const dir of [-1, 1]) {
      const lens = (u, v) => {
        const z = dir * lerp(dir < 0 ? 1.926 : 1.982, half, u);
        const p = fn(
          z,
          dir < 0
            ? 0.942 - u * (0.163 - 0.135 * v)
            : 0.883 - u * (0.137 - 0.138 * v),
        );
        p[0] += s * 0.0025;
        return p;
      };
      patch(outside, dir < 0 ? glass : red, 26, 8, lens);
      stroke(outside, dir < 0 ? beam : tail, (u) => lens(u, 0.74), 0.008);
    }
    for (const x of [0.416])
      stroke(
        outside,
        skin,
        (u) => top(lerp(-2.19, -0.994, u), s * (x + 0.14 * u)),
        0.005,
      );
    stroke(
      outside,
      seam,
      (u) => top(lerp(-2.296, -1.006, u), s * (0.81 + 0.103 * u)),
      0.004,
    );
  }
  // Bowed windshield, black panoramic roof and the sloping rear backlight.
  const [roofA, roofB, rearGlass] = profile.roof ?? [-0.092, 0.86, 1.865];
  const join = (z, u) =>
    z + (0.995 - u * u) * (z === -0.94 ? -0.135 : z === rearGlass ? 0.086 : 0);
  for (const [a, b, m] of [
    [-half, -0.94, skin],
    [-0.94, roofA, glass],
    [roofA, roofB, black],
    [roofB, rearGlass, glass],
    [rearGlass, half, skin],
  ]) {
    patch(outside, m, 40, 32, (u, v) => {
      const k = u * 2 - 1;
      return top(lerp(join(a, k), join(b, k), v), k);
    });
    if (m !== skin)
      for (const s of [-1, 1])
        stroke(outside, skin, (u) => top(lerp(a, b, u), s), 0.024);
  }
  if (profile.deck) profile.deck({ outside, top, black, tail, patch, stroke });
  else {
    stroke(outside, skin, (u) => top(2.318, 1.99 * u - 0.995), 0.009);
    block(outside, tail, 0, 1.097, 1.794, 0.374, 0.022, 0.037, 0.01);
  }
  block(outside, black, 0, 0.172, 0, 1.376, 0.067, 3.34, 0.03);
  // Close each overhang along the curved lower edge instead of projecting a box below it.
  for (const end of [-1, 1]) {
    patch(outside, black, 32, 16, (u, v) => {
      const z = end * lerp(ax + arch, half, v);
      return wrap((u * 2 - 1) * side(1, z, 0)[0], base(z), z);
    });
  }
  for (const sign of [-1, 1]) {
    const rear = sign > 0,
      z = sign * half;
    const canvas = document.createElement("canvas");
    canvas.width = 1680;
    canvas.height = 800;
    const c = canvas.getContext("2d");
    c.translate(840, 0);
    c.scale(sign, 1);
    const path = (d, col, border, w = 6) => {
      const p = new Path2D(d);
      c.fillStyle = col;
      c.fill(p);
      if (border) {
        c.strokeStyle = border;
        c.lineWidth = w;
        c.stroke(p);
      }
      return p;
    };
    const oval = (x, y, r, h, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
      c.fill();
    };
    const silver = c.createLinearGradient(0, 80, 0, 570);
    ["#596979", "#eff7ff", "#82919f", "#e1f2ff"].forEach((color, i) =>
      silver.addColorStop(i / 3, color),
    );
    panel(c, rear, path, oval, silver);
    c.save();
    c.translate(0, rear ? (profile.plate ?? 508) : 553);
    c.scale(1, rear ? 1 : (profile.frontScale ?? 1.3));
    c.fillStyle = "#131821";
    c.fillRect(-273, -61, 546, 122);
    c.fillStyle = "#fafafa";
    c.fillRect(-265, -54, 530, 108);
    c.fillStyle = "#104eaf";
    c.fillRect(-265, -54, 37, 108);
    c.fillStyle = "white";
    c.font = "bold 21px Arial";
    c.fillText("TR", -260, 40);
    c.fillStyle = "#101420";
    c.font = "bold 90px Arial";
    c.textAlign = "center";
    c.fillText(profile.number ?? "34 MR 006", 16, 32, 438);
    c.restore();
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const decal = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const [, , h, b, r] = section(z);
    function bumper(u, t, offset = 0) {
      const ratio = u * 2 - 1,
        edge = side(1, z, t),
        x = edge[0] * ratio;
      const topX = Math.abs(ratio) * side(1, z, 1)[0];
      const high =
        topX <= r
          ? top(z, topX / r)[1]
          : topX <= b
            ? lerp(top(z, 1)[1], h + 0.018, (topX - r) / (b - r))
            : shoulder(
                1,
                z,
                (side(1, z, 1)[0] - topX) / (side(1, z, 1)[0] - b),
              )[1];
      const y = edge[1] + (high - h) * t ** 4;

      const p = wrap(x, y, z);
      const blend = (1 - ratio ** 6) * Math.sin(Math.PI * t);
      // Relief around the plate, intake surrounds and rear valance.
      const a = Math.abs(ratio);
      if (profile.relief) p[2] += blend * profile.relief(rear, a, t);
      else if (rear) {
        p[2] -=
          blend *
          (0.038 *
            Math.exp(-(((t - 0.36) / 0.093) ** 2)) *
            Math.max(0, 1 - (a / 0.42) ** 6) +
            0.019 * Math.exp(-(((t - 0.195) / 0.088) ** 2)));
      } else {
        const intake =
          T.MathUtils.smoothstep(a, 0.48, 0.71) *
          Math.exp(-(((t - 0.31) / 0.16) ** 4));
        p[2] +=
          blend *
          (0.043 * intake - 0.026 * Math.exp(-(((t - 0.119) / 0.054) ** 2)));
      }

      p[2] += sign * offset;
      return p;
    }
    patch(outside, skin, 76, 22, bumper);
    patch(outside, decal, 76, 22, (u, t) => bumper(u, t, 0.003));
    if (profile.face) {
      profile.face({
        outside,
        bumper,
        rear,
        block,
        mesh,
        chrome,
        black,
        beam,
        tail,
        stroke,
        patch,
      });
      continue;
    }
    for (const s of [-1, 1]) {
      stroke(
        outside,
        rear ? tail : beam,
        (u) =>
          bumper(
            0.5 + s * (rear ? 0.164 + 0.318 * u : 0.287 + 0.199 * u),
            rear ? 0.816 + 0.024 * u : 0.777 + 0.122 * u,
            0.008,
          ),
        0.008,
      );
      if (!rear)
        stroke(
          outside,
          chrome,
          (u) => bumper(0.5 + s * (0.019 + 0.46 * u), 0.055 + 0.017 * u, 0.009),
          0.004,
        );
    }
  }
  if (profile.wheels)
    profile.wheels({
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
    });
  else
    // Low-profile tyres, recessed brake rotors and five split Y spokes.
    for (const s of [-1, 1])
      for (const axle of [-1, 1]) {
        const steer = new T.Group(),
          spin = new T.Group();
        steer.position.set(s * 0.794, 0.333, axle * ax);
        outside.add(steer);
        steer.add(spin);
        wheels.push({ steer, spin, front: axle < 0 });
        const disc = (r, d, m, x) => {
          mesh(spin, new T.CylinderGeometry(r, r, d, 48), m, s * x).rotation.z =
            Math.PI / 2;
        };
        disc(0.331, 0.223, rubber, 0);
        disc(0.264, 0.008, trim, 0.112);
        disc(0.256, 0.011, black, 0.116);
        disc(0.189, 0.006, rubber, 0.124);
        disc(0.155, 0.004, black, 0.128);
        disc(0.051, 0.013, trim, 0.139);
        disc(0.03, 0.008, chrome, 0.151);
        disc(0.026, 0.008, black, 0.156);
        for (let j = 0; j < 3; j++) {
          const a = (2 * Math.PI * j) / 3;
          block(
            spin,
            chrome,
            s * 0.161,
            0.012 * Math.cos(a),
            0.012 * Math.sin(a),
            0.002,
            0.026,
            0.003,
          ).rotation.x = a;
        }

        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          const strut = (a0, r0, a1, r1, width) => {
            const y = r0 * Math.cos(a0),
              z = r0 * Math.sin(a0),
              dy = r1 * Math.cos(a1) - y,
              dz = r1 * Math.sin(a1) - z;
            block(
              spin,
              graphite,
              s * 0.136,
              y + dy / 2,
              z + dz / 2,
              0.016,
              Math.hypot(dy, dz),
              width,
            ).rotation.x = Math.atan2(dz, dy);
          };
          strut(a, 0.032, a, 0.084, 0.024);
          for (const j of [-1, 1]) strut(a, 0.074, a + j * 0.129, 0.259, 0.014);
        }
      }
  function batch(g) {
    const sets = new Map();
    for (const part of [...g.children]) {
      if (!part.isMesh) continue;
      part.updateMatrix();
      part.geometry.applyMatrix4(part.matrix);
      if (!sets.has(part.material)) sets.set(part.material, []);
      const geo = part.geometry;
      if (!geo.index)
        geo.setIndex(
          Array.from({ length: geo.attributes.position.count }, (_, i) => i),
        );
      sets.get(part.material).push(geo);
      g.remove(part);
    }
    for (const [m, geos] of sets) mesh(g, mergeGeometries(geos), m);
  }
  batch(door);
  batch(outside);
  for (const { spin } of wheels) batch(spin);
  return hinge;
}
