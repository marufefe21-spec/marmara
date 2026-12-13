import { followCamera } from "./camera.js";
import { lighting } from "./map/light.js";
import "./style.css";
import * as T from "three";
import { world } from "./map/world.js";
import { streaming } from "./map/render.js";
import { controls } from "./ui-mobile/input.js";
import { radar } from "./map/radar.js";
const $ = (s) => document.querySelector(s);
async function start() {
  const embedded = document.querySelector("#embedded");
  const response = embedded
    ? null
    : await fetch(import.meta.env.BASE_URL + "map.json");
  if (response && !response.ok) throw Error("map.json alınamadı");
  const m = embedded ? JSON.parse(embedded.textContent) : await response.json(),
    w = world(m),
    draw = radar(m, w);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.075, 1600);
  let renderer = new T.WebGLRenderer({ canvas: $("#view"), antialias: true });
  const illuminate = lighting(scene, renderer);
  const stream = streaming(scene, w, m),
    quality = $("#quality"),
    menu = $("dialog");
  quality.selectedIndex = matchMedia("(pointer:coarse)").matches ? 0 : 1;
  function resize() {
    camera.fov = innerWidth < innerHeight ? 79 : 66;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [1, 1.4, 2][quality.selectedIndex]),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    scene.fog.far = 300 + quality.selectedIndex * 150;
  }
  onresize = quality.onchange = resize;
  resize();
  let player = {},
    target;
  function go(l) {
    target = l;
    Object.assign(player, w.spawn(l === m.landmarks[5] ? [2270, -940] : l.p), {
      pitch: -0.035,
      street: "",
    });
    if (l === m.landmarks[5])
      player.yaw = Math.atan2(l.p[0] - player.x, player.z - l.p[1]);
    Object.assign(player, w.surface(player.x, player.z, player.h));
    menu.close();
  }
  m.landmarks.forEach((l, i) => {
    let b = document.createElement("button");
    b.textContent = i + 1 + "　" + l.name;
    b.onclick = () => go(l);
    $("#dest").append(b);
  });
  go(m.landmarks[0]);
  function toggle() {
    if (menu.open) menu.close();
    else menu.showModal();
  }
  $("#atlas").onclick = $("#map").onclick = $("#close").onclick = toggle;
  const input = controls(player, toggle);
  const follow = followCamera(scene, camera, menu, w);
  let time = performance.now(),
    hud = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - time) / 1000));
    time = now;
    let [right, forward, run] = input(),
      a = player.yaw;
    let step = menu.open
      ? 0
      : (dt * (run ? 9 : 3.6)) / Math.max(1, Math.hypot(right, forward));
    let dx = step * (Math.cos(a) * right + Math.sin(a) * forward),
      dz = step * (Math.sin(a) * right - Math.cos(a) * forward);
    const beforeX = player.x,
      beforeZ = player.z;
    for (let [u, v] of [
      [dx, 0],
      [0, dz],
    ]) {
      let x = player.x + u,
        z = player.z + v;
      if ((u || v) && w.allowed(x, z)) {
        let s = w.surface(x, z, player.h);
        if (Math.abs(s.h - player.h) < 0.8)
          Object.assign(player, { x, z, ...s });
      }
    }
    let { x, z, h } = player;
    const dirty = stream(x, z, 2 + quality.selectedIndex);
    follow(player, dt, x - beforeX, z - beforeZ, run);
    if (now >= hud) {
      hud = now + 100;
      draw(player);
      $("#street").textContent = player.street || target.name;
      $("#alt").textContent =
        Math.round(h) + " m rakım  ·  " + (41 - z / 111054).toFixed(4) + "° K";
      let du = target.p[0] - x,
        dv = target.p[1] - z;
      $("#guide").textContent =
        target.name +
        " · " +
        Math.hypot(du, dv).toFixed(1) +
        " m " +
        ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
          ((Math.round(((Math.atan2(du, -dv) - a) * 4) / Math.PI) % 8) + 8) % 8
        ];
    }
    illuminate(camera, now, dirty, quality.selectedIndex);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame(time);
  $("#loading").remove();
}
start().catch((e) => {
  $("#loading").textContent = "Başlatılamadı · " + e.message;
  console.error(e);
});
