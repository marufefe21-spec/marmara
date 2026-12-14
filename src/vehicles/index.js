import { ambientColor } from "./cla-cabin.js";
import { engineSpeed, vehicleAudio } from "./audio.js";
import * as T from "three";
import { fleet } from "./fleet.js";
import { offset, drive, exitSpot, parking } from "./physics.js";
import { vehicle } from "./model.js";
import "./vehicles.css";
export function garage(scene, camera, w, player, menu) {
  const $ = (q) => document.querySelector(q);
  const oldKeys = $("#keys").textContent;
  const hud = document.createElement("section");
  hud.id = "motor";
  hud.innerHTML =
    '<button id="board"></button><button id="lights">Far</button><output id="meter"><span></span><div><b></b> km/sa　<i></i></div></output><button id="halt">Dur</button><div id="pedals"><button id="brake">Fren<br>Geri</button><button id="gas">Gaz</button></div><div id="soundControls" hidden><button id="horn" aria-label="Korna" title="Korna (H)">Korna</button><button id="mute" aria-label="Sesi kapat" aria-pressed="false">Ses açık</button></div><output id="warning"></output>';
  document.body.append(hud);
  const audio = vehicleAudio(),
    sound = $("#soundControls"),
    horn = $("#horn"),
    mute = $("#mute");
  const detailed = () => ["cla", "egea"].includes(spec().body);
  function playHorn(on) {
    if (on && (!active || transition || !detailed() || menu.open)) return;
    if (on) audio.unlock();
    horn.classList.toggle("held", on);
    audio.honk(on);
  }
  horn.onpointerdown = (e) => {
    horn.setPointerCapture(e.pointerId);
    playHorn(true);
  };
  horn.onpointerup =
    horn.onlostpointercapture =
    horn.onpointercancel =
      () => playHorn(false);
  mute.onclick = () => {
    audio.unlock();
    const off = audio.toggle();
    mute.setAttribute("aria-pressed", off);
    mute.setAttribute("aria-label", off ? "Sesi aç" : "Sesi kapat");
    mute.textContent = off ? "Ses kapalı" : "Ses açık";
    mute.blur();
  };
  const field = document.createElement("label");
  field.textContent = "Test aracı ";
  const select = document.createElement("select");
  select.id = "fleet";
  fleet.forEach((spec, i) => select.add(new Option(spec.name, i)));
  field.append(select);
  field.style.cssText = "display:block;margin-bottom:12px";
  menu.querySelector("p").after(field);

  const ambient = document.createElement("label");
  ambient.innerHTML =
    '<span></span><input aria-label="CLA ambiyans rengi" type="range" min="0" max="63" step="1" value="47">';
  const slider = ambient.querySelector("input");
  ambient.style.cssText =
    "display:none;margin-bottom:14px;align-items:center;gap:14px;flex-wrap:wrap";
  slider.style.cssText = "width:210px;max-width:100%;height:26px";
  field.after(ambient);
  slider.oninput = () => {
    const n = Number(slider.value);
    ambient.querySelector("span").textContent =
      "Ambiyans  " + (n + 1) + " / 64";
    slider.style.accentColor = "#" + ambientColor(n).getHexString();
    model?.setAmbient?.(n);
  };
  const cars = new Map();
  let active = false,
    lights = false,
    car,
    model,
    gas = false,
    reverse = false,
    stop = false,
    timer;
  const spec = () => fleet[select.selectedIndex];
  function warn(msg) {
    clearTimeout(timer);
    $("#warning").textContent = msg;
    timer = setTimeout(() => ($("#warning").textContent = ""), 2500);
  }
  function place() {
    if (model) scene.remove(model.root);
    const i = select.selectedIndex;
    if (!cars.has(i)) cars.set(i, vehicle(spec(), i));
    model = cars.get(i);
    ambient.style.display = spec().body === "cla" ? "flex" : "none";
    slider.oninput();
    car = parking(w, player, spec());
    if (car) {
      scene.add(model.root);
      drive(w, car, spec(), 0.05, 0, 0, false);
      model.update(car, false, false);
    } else warn("Aracı çağırmak için açık bir alana geç");
  }

  let transition = null,
    lookUntil = 0,
    lastYaw = 0,
    inCabin = false;
  function reset() {
    playHorn(false);
    audio.stop();
    sound.hidden = true;
    transition = null;
    inCabin = false;
    lookUntil = 0;
    $("#board").disabled = false;

    active = lights = gas = reverse = stop = false;
    document.body.classList.remove("driving");
    $("#keys").textContent = oldKeys;
    select.disabled = false;
    $("#lights").setAttribute("aria-pressed", "false");
  }
  function travel() {
    reset();
    place();
  }
  select.onchange = () => {
    if (!active && !transition) place();
  };
  const near = () =>
    car && Math.hypot(car.x - player.x, car.z - player.z) <= 5.8;
  function board() {
    if (menu.open || transition) return;
    if (active) {
      if (Math.abs(car.v) > 0.35) return warn("İnmek için önce dur");
      let spot = exitSpot(w, car, spec());
      if (!spot) return warn("İniş alanı kapalı. Aracı biraz ilerlet.");

      playHorn(false);
      audio.stop();
      sound.hidden = true;
      if (startDoor(spot)) return;
      Object.assign(player, spot);
      car.v = 0;
      reset();
      model.update(car, false, false);
    } else {
      if (!near()) {
        place();
        if (!car) return;
      }

      if (detailed()) audio.unlock();
      if (startDoor(null)) return;
      enter();
    }
    $("#board").blur();
  }
  function startDoor(spot) {
    if (!detailed() || spec().model) return false;
    // A narrow parking space can obstruct the driver's side.
    for (const f of [0, 0.48, 0.9])
      if (!w.allowed(...offset(car, -1.76, f))) return false;
    car.v = 0;
    audio.door(false);
    transition = { spot, prev: performance.now(), progress: 0, angle: 0 };
    select.disabled = true;
    $("#board").disabled = true;
    $("#board").blur();
    return true;
  }
  function enter() {
    if (detailed()) {
      sound.hidden = false;
      audio.start(spec().body === "cla");
    }
    lastYaw = car.yaw;
    active = true;
    select.disabled = true;
    document.body.classList.add("driving");
    Object.assign(player, {
      x: car.x,
      z: car.z,
      yaw: car.yaw,
      pitch: 0,
      h: car.h,
    });
    $("#keys").textContent =
      "W Gaz　S Fren / geri　A D Direksiyon　Boşluk Dur　C Kamera　L Far　E İn" +
      (detailed() ? "　H Korna" : "");
  }
  $("#board").onclick = board;
  $("#lights").onclick = () => {
    lights = !lights;
    $("#lights").setAttribute("aria-pressed", lights);
    $("#lights").blur();
  };
  for (let key of ["gas", "brake", "halt"]) {
    let b = $("#" + key);
    function hold(v) {
      if (key === "gas") gas = v;
      else if (key === "halt") stop = v;
      else reverse = v;
      b.classList.toggle("held", v);
    }
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      hold(true);
    };
    b.onlostpointercapture = b.onpointercancel = () => hold(false);
  }
  addEventListener("keydown", (e) => {
    if (menu.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (active && e.code === "Space") {
      stop = true;
      e.preventDefault();
    }
    if (e.repeat) return;
    if (e.code === "KeyH") playHorn(true);
    if (e.code === "KeyE") board();
    if (active && e.code === "KeyL") $("#lights").click();
  });
  addEventListener("keyup", (e) => {
    if (e.code === "KeyH") playHorn(false);
    if (e.code === "Space") stop = false;
  });
  let unfocused = false,
    paused = false;
  addEventListener("focus", () => {
    unfocused = false;
    paused = menu.open;
    audio.pause(paused);
  });
  addEventListener("blur", () => {
    unfocused = paused = true;
    playHorn(false);
    audio.pause(true);
    gas = reverse = stop = false;
    if (car) car.v = 0;
  });
  const eye = new T.Vector3();
  const quality = $("#quality");
  scene.onBeforeRender = (renderer, world, viewCamera) => {
    if (viewCamera === camera && active && inCabin && !transition)
      model.renderMirrors?.(
        renderer,
        world,
        camera,
        model.root,
        quality.selectedIndex,
      );
  };
  function update(dt, right, forward) {
    if (paused !== (menu.open || unfocused)) {
      paused = menu.open || unfocused;
      audio.pause(paused);
      if (paused) playHorn(false);
    }
    if (transition) {
      const now = performance.now();
      transition.progress += Math.min(0.135, (now - transition.prev) / 1550);
      transition.prev = now;
      const t = transition.progress;
      transition.angle =
        1.08 * T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, 0.405);
      if (t < 1) {
        $("#board").textContent = transition.spot
          ? "İniyorsun…"
          : "Biniyorsun…";
        return;
      }
      audio.door(true);
      const { spot } = transition;
      transition = null;
      $("#board").disabled = false;
      if (spot) {
        Object.assign(player, spot);
        reset();
        model.update(car, false, false);
      } else enter();
    }
    const label = active
      ? "İn · E"
      : near()
        ? "Araca bin · E"
        : "Araç çağır · E";
    if ($("#board").textContent !== label) $("#board").textContent = label;
    if (!active) return;
    const throttle = reverse
      ? -1
      : gas
        ? 1
        : matchMedia("(pointer:coarse)").matches && Math.abs(forward) < 0.55
          ? 0
          : forward;
    const previousYaw = car.yaw;
    if (!menu.open)
      drive(w, car, spec(), dt, right, throttle, stop || (gas && reverse));

    if (detailed() && !menu.open) {
      const load = engineSpeed(car, throttle, dt, spec().body === "cla");
      if (!paused) audio.update(car, load, inCabin);
    }
    const yawDiff = player.yaw - previousYaw;
    if (inCabin && Math.abs(player.yaw - lastYaw) > 0.00001)
      lookUntil = performance.now() + 1650;
    const hold = inCabin && performance.now() < lookUntil;
    Object.assign(player, {
      x: car.x,
      z: car.z,
      h: car.h,
      street: car.street || "Test sürüşü",
      yaw:
        car.yaw +
        T.MathUtils.clamp(yawDiff, -1.6, 1.6) *
          (hold ? 1 : Math.exp(-dt * 3.4)),
    });
    lastYaw = player.yaw;
    const speed = Math.round(Math.abs(car.v) * 3.6);
    $("#meter span").textContent = spec().name;
    $("#meter b").textContent = speed;
    $("#meter i").textContent =
      car.v < -0.05
        ? "R"
        : speed
          ? "D" + Math.min(6, 1 + Math.floor(speed / 34))
          : "P";
  }
  function view(third) {
    if (transition) {
      model.update(car, false, lights, transition.angle);
      const at = new T.Vector3(-0.55, 0.86, -0.19)
        .applyQuaternion(model.root.quaternion)
        .add(model.root.position);
      const pos = new T.Vector3(-3.28, 1.62, 2.09)
        .applyQuaternion(model.root.quaternion)
        .add(model.root.position);
      for (let d = 0.1; d <= 1; d += 0.05) {
        eye.lerpVectors(at, pos, d);
        if (!w.allowed(eye.x, eye.z) || w.ground(eye.x, eye.z) > eye.y - 0.14) {
          pos.lerpVectors(at, pos, Math.max(0.08, d - 0.06));
          break;
        }
      }
      camera.position.copy(pos);
      camera.lookAt(at);
      return;
    }
    const cockpit = !third;
    inCabin = cockpit && detailed();
    model.update(car, cockpit, lights);
    if (cockpit) {
      eye
        .set(-0.34, inCabin ? 1.207 : model.eye, inCabin ? 0.315 : 0.18)
        .applyQuaternion(model.root.quaternion)
        .add(model.root.position);
      camera.position.copy(eye);
      camera.rotation.set(
        car.pitch -
          (inCabin ? 0.174 : 0.103) +
          player.pitch * (inCabin ? 0.63 : 0.38),
        -player.yaw,
        car.roll * 0.6,
        "YXZ",
      );
    } else {
      let height = spec().height + 0.28,
        tilt = T.MathUtils.clamp(
          0.24 - player.pitch * 0.55 - car.pitch * 0.6,
          0.04,
          0.73,
        );
      let distance = 7.25 + Math.abs(car.v) * 0.028;
      const tunnel = car.h < w.base(car.x, car.z) - 4;
      if (tunnel) tilt = Math.min(0.16, tilt);
      for (let d = 1.8; d < distance; d += 0.35) {
        let x = car.x - Math.sin(player.yaw) * d,
          z = car.z + Math.cos(player.yaw) * d;
        if (
          !w.allowed(x, z) ||
          w.ground(x, z) > car.h + height + Math.sin(tilt) * d - 0.18
        ) {
          distance = Math.max(1.4, d - 0.45);
          break;
        }
      }
      camera.position.set(
        car.x - Math.sin(player.yaw) * distance,
        car.h + height + Math.tan(tilt) * distance,
        car.z + Math.cos(player.yaw) * distance,
      );
      camera.rotation.set(-tilt - 0.065, -player.yaw, 0, "YXZ");
    }
  }
  function canWalk(x, z) {
    if (!car) return true;
    let u = x - car.x,
      v = z - car.z,
      c = Math.cos(car.yaw),
      s = Math.sin(car.yaw);
    return (
      Math.abs(u * c + v * s) > spec().width / 2 + 0.14 ||
      Math.abs(u * s - v * c) > spec().length / 2 + 0.14
    );
  }
  travel();
  return {
    get active() {
      return active || !!transition;
    },
    travel,
    update,
    view,
    canWalk,
  };
}
