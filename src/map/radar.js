export function radar(m, w) {
  let surface = document.createElement("canvas");
  surface.width = surface.height = 4096;
  let c = surface.getContext("2d");
  c.fillStyle = "#273f46";
  c.fillRect(0, 0, 4096, 4096);
  c.translate(2048, 2048);
  c.scale(0.4, 0.4);
  function path(p, color, width = 0) {
    c.beginPath();
    for (let v of p) c.lineTo(...v);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  path(w.water, "#1b6787");
  m.parks.forEach((p) => path(p, "#408570"));
  m.buildings.forEach((b) => path(b.path, "#40535b"));
  for (let major of [false, true])
    for (let r of m.roads)
      if (r.major === major)
        path(
          r.path,
          r.ref === "D-100" ? "#ffc563" : major ? "#b3c9d0" : "#68838b",
          major ? 12 : 4,
        );
  path(m.border, "#ff6155", 10);
  const ctx = document.querySelector("#map").getContext("2d");
  return ({ x, z, yaw }) => {
    ctx.drawImage(
      surface,
      2048 + x * 0.4 - 210,
      2048 + z * 0.4 - 210,
      420,
      420,
      0,
      0,
      420,
      420,
    );
    ctx.fillStyle = "white";
    ctx.font = "bold 25px Arial";
    ctx.fillText("K ↑", 16, 36);
    for (let [i, { p }] of m.landmarks.entries()) {
      let a = 210 + 0.4 * (p[0] - x),
        b = 210 + 0.4 * (p[1] - z);
      ctx.fillStyle = "#ffcc72";
      ctx.beginPath();
      ctx.arc(a, b, 17, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#102735";
      ctx.fillText(i + 1, a - 7, b + 9);
    }
    ctx.save();
    ctx.translate(210, 210);
    ctx.rotate(yaw);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(16, 16);
    ctx.lineTo(0, 10);
    ctx.lineTo(-16, 16);
    ctx.closePath();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#102735";
    ctx.stroke();
    ctx.fillStyle = "#78ffe2";
    ctx.fill();
    ctx.restore();
  };
}
