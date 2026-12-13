import * as T from "three";
// Repeated bays are mipmapped so windows remain visible beyond the near chunks.
function facade(shop) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d");
  const rect = (x, y, w, h, t) => {
    c.fillStyle = t;
    c.fillRect(x, y, w, h);
  };
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(i * 256, j * 256);
      rect(0, 0, 256, 256, shop ? "#948e86" : "#fffefa");
      const x = shop ? 9 : 38,
        y = shop ? 49 : 43,
        width = 256 - 2 * x,
        h = shop ? 196 : 142;
      rect(0, 0, 256, 14, "#0002");
      rect(0, 249, 256, 7, "#ddd9d5");
      rect(x + 5, y + 10, width + 9, h + 9, "#0003");
      rect(x - 6, y - 6, width + 12, h + 12, "#eae8df");
      rect(x, y, width, h, "#283342");
      const glass = c.createLinearGradient(0, y, 0, y + h);
      glass.addColorStop(0, "#405365");
      glass.addColorStop(0.46, "#91b4cb");
      glass.addColorStop(0.48, "#607d92");
      glass.addColorStop(1, "#24394b");
      rect(x + 5, y + 6, width - 10, h - 12, glass);
      for (let k = 0; k < 13; k++)
        rect(
          x + 5 + (k * (width - 10)) / 13,
          y + h * 0.44 + Math.cos(i * j + k * 47) * 16,
          (width - 10) / 13 + 1,
          37,
          "#1a263455",
        );
      if (!shop) {
        let curtain = (i * 3 + j * 7) % 5;
        rect(x + 5, y + 5, curtain * 12, h - 10, "#d2cec494");
        rect(
          256 - x - 9 - curtain * 8,
          y + 5,
          curtain * 8 + 4,
          h - 10,
          "#eee4df80",
        );
        if (curtain === 3) rect(x + 5, y + 5, width - 10, 69, "#a4a7a7");
        rect(x - 9, y + h, width + 18, 8, "#fff");
      } else {
        rect(0, 0, 256, 47, "#324452");
        rect(0, 39, 256, 5, "#ffe2aa");
        rect(0, 51, 256, 21, "#0006");
        rect(0, 0, 5, 256, "#545864");
      }
      for (let t of [0.34, 0.68]) rect(x + t * width, y, 5, h, "#273843");
      rect(x, y + 29, width, 4, "#273843");
      rect(x, y, width, 15, "#0003");
      c.restore();
    }
  let tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return new T.MeshLambertMaterial({
    map: tex,
    vertexColors: true,
    side: T.DoubleSide,
  });
}
const walls = [facade(false), facade(true)];
export function architecture() {
  let layers = walls.map(() => ({ pos: [], uv: [], col: [] }));
  function wall(g, b, w, x, z, u, v, top, near) {
    const dx = u - x,
      dz = v - z,
      len = Math.hypot(dx, dz),
      n = Math.max(1, Math.round(len / 3.5)),
      floor = b.h / b.levels;
    const bottom = top - b.h,
      shop = b.signs.length > 0 || /AVM|Çarşı|Fuar/.test(b.name);
    function pt(t, y, s = 0) {
      return [x + dx * t + (dz * s) / len, y, z + dz * t - (dx * s) / len];
    }
    const base = Math.min(w.base(x, z), w.base(u, v), bottom) - 2;
    g.quad(pt(0, bottom), pt(1, bottom), pt(1, base), pt(0, base), "#87837e");
    if (len < 1.65) {
      g.quad(pt(0, top), pt(1, top), pt(1, bottom), pt(0, bottom), b.color);
      return;
    }
    function face(y, h, levels, type) {
      if (!levels) return;
      const { pos, col, uv } = layers[type];
      const color = new T.Color(type ? "#ffffff" : b.color)
        .lerp(new T.Color("#ffffff"), 0.24)
        .toArray();
      for (let [k, t] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        pos.push(...pt(k, y + h * t));
        col.push(...color);
        uv.push((k * n) / 4, (t * levels) / 4);
      }
    }
    face(bottom, floor, 1, shop ? 1 : 0);
    face(bottom + floor, b.h - floor, b.levels - 1, 0);
    if (!near) return;
    function strip(y, h, d, color) {
      g.quad(pt(0, y, d), pt(1, y, d), pt(1, y + h, d), pt(0, y + h, d), color);
      g.quad(pt(0, y), pt(1, y), pt(1, y, d), pt(0, y, d), color);
    }
    for (let side of [-1, 1]) {
      strip(top - 0.16, 0.25, 0.22 * side, "#6c6260");
      if (shop) strip(bottom + floor - 0.1, 0.15, 0.58 * side, "#33434d");
      else if (n >= 3 && n < 17) {
        for (let j = 1; j < Math.min(b.levels, 14); j++) {
          let y = bottom + floor * j;
          for (let k = 0; k < n; k += 4) {
            let a = (k + 0.08) / n,
              d = (k + 0.92) / n,
              s = 0.88 * side;
            g.quad(pt(a, y), pt(d, y), pt(d, y, s), pt(a, y, s), "#d4c6b9");
            g.quad(
              pt(a, y, s),
              pt(d, y, s),
              pt(d, y + 0.2, s),
              pt(a, y + 0.2, s),
              "#ede3d6",
            );
            g.quad(
              pt(a, y + 0.2, s),
              pt(d, y + 0.2, s),
              pt(d, y + 0.85, s),
              pt(a, y + 0.85, s),
              "#536876",
            );
            g.quad(
              pt(a, y + 0.85, s),
              pt(d, y + 0.85, s),
              pt(d, y + 0.93, s),
              pt(a, y + 0.93, s),
              "#27323a",
            );
            for (let edge of [a, d])
              g.quad(
                pt(edge, y),
                pt(edge, y, s),
                pt(edge, y + 0.9, s),
                pt(edge, y + 0.9),
                "#c9bcb0",
              );
          }
        }
      }
    }
  }
  function finish(group) {
    layers.forEach(({ pos, col, uv }, i) => {
      if (!pos.length) return;
      const geo = new T.BufferGeometry();
      for (let [key, array, n] of [
        ["position", pos, 3],
        ["color", col, 3],
        ["uv", uv, 2],
      ])
        geo.setAttribute(key, new T.Float32BufferAttribute(array, n));
      geo.computeVertexNormals();
      let mesh = new T.Mesh(geo, walls[i]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.shared = true;
      group.add(mesh);
    });
  }
  return { wall, finish };
}
