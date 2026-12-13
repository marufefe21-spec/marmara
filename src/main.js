import { garage } from "./vehicles/index.js";
import { navigatorFor } from "./map/routes.js";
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
  const nav = navigatorFor(m, w),
    note = menu.querySelector("p");
  const buttons = document.createElement("div"),
    travel = document.createElement("button"),
    routeMode = document.createElement("button"),
    stop = document.createElement("button");
  buttons.style.cssText = "display:flex;gap:6px;margin:8px 0;flex-wrap:wrap";
  buttons.append(travel, routeMode, stop);
  $("#dest").before(buttons);
  travel.textContent = "Hızlı yolculuk";
  routeMode.textContent = "GPS rotası";
  stop.textContent = "Bitir";
  let routing = false,
    arrival = "";
  function mode(isRoute) {
    routing = isRoute;
    for (let b of [travel, routeMode]) {
      const active = (b === routeMode) === routing;
      b.style.background = active ? "#226257" : "#142d3d";
      b.setAttribute("aria-pressed", active);
    }
    note.textContent = nav.active
      ? "Aktif rota · " + target.name
      : routing
        ? "Yürüyerek gideceğin hedefi seç"
        : "Hızlı yolculuk için bir konum seç";
    stop.hidden = !nav.active;
  }
  travel.onclick = () => mode(false);
  routeMode.onclick = () => mode(true);
  stop.onclick = () => {
    nav.stop();
    mode(false);
    arrival = "";
    menu.close();
  };
  let vehicles,
    player = {},
    target;
  function go(l) {
    nav.stop();
    arrival = "";
    mode(false);
    target = l;
    Object.assign(player, w.spawn(l === m.landmarks[5] ? [2270, -940] : l.p), {
      pitch: -0.035,
      street: "",
    });
    if (l === m.landmarks[5])
      player.yaw = Math.atan2(l.p[0] - player.x, player.z - l.p[1]);
    Object.assign(player, w.surface(player.x, player.z, player.h));
    vehicles?.travel();
    menu.close();
  }
  m.landmarks.forEach((l, i) => {
    let b = document.createElement("button");
    b.textContent = i + 1 + "　" + l.name;
    b.onclick = () => {
      if (!routing) return go(l);
      if (vehicles.active) {
        note.textContent = "Yaya GPS için önce araçtan in";
        return;
      }
      if (!nav.start([player.x, player.z], l)) {
        mode(true);
        note.textContent = "Bir yola yaklaşıp tekrar dene.";
        return;
      }
      arrival = "";
      target = l;
      mode(true);
      menu.close();
    };
    $("#dest").append(b);
  });
  go(m.landmarks[0]);
  function toggle() {
    if (menu.open) menu.close();
    else {
      mode(nav.active);
      menu.showModal();
      menu.scrollTop = 0;
    }
  }
  $("#atlas").onclick = $("#map").onclick = $("#close").onclick = toggle;
  const input = controls(player, toggle);
  vehicles = garage(scene, camera, w, player, menu);
  const follow = followCamera(scene, camera, menu, w, vehicles);
  document.querySelector("header i").textContent = "05";
  let time = performance.now(),
    hud = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - time) / 1000));
    time = now;
    let [right, forward, run] = input(),
      a = player.yaw;
    vehicles.update(dt, right, forward);
    a = player.yaw;
    let step =
      menu.open || vehicles.active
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
      if ((u || v) && vehicles.canWalk(x, z) && w.allowed(x, z)) {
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
      if (vehicles.active && nav.active) nav.stop();
      const route = nav.update([x, z]);
      draw(player, route?.points);
      $("#street").textContent = player.street || target.name;
      $("#alt").textContent =
        Math.round(h) + " m rakım  ·  " + (41 - z / 111054).toFixed(4) + "° K";
      const aim = route?.aim || target.p;
      let du = aim[0] - x,
        dv = aim[1] - z;
      $("#guide").textContent =
        target.name +
        " · " +
        (route?.aim
          ? "GPS " + Math.round(route.remaining)
          : Math.hypot(du, dv).toFixed(1)) +
        " m " +
        ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
          ((Math.round(((Math.atan2(du, -dv) - a) * 4) / Math.PI) % 8) + 8) % 8
        ];
      if (route?.arrived || route?.error) {
        arrival = route.arrived
          ? "Varış · " + route.arrived
          : "Rota bağlantısı kesildi";
        setTimeout(() => {
          arrival = "";
        }, 4500);
      }
      if (arrival) $("#guide").textContent = arrival;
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
