import * as T from "three";

function avatar() {
  const body = new T.Group();
  const materials = new Map();
  function part(parent, color, shape, x, y, z) {
    if (!materials.has(color))
      materials.set(color, new T.MeshLambertMaterial({ color }));
    const mesh = new T.Mesh(shape, materials.get(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const ball = (r, h) => new T.CapsuleGeometry(r, h, 4, 10);
  const box = (...args) => new T.BoxGeometry(...args);
  const teal = 0x146563,
    navy = 0x243247,
    skin = 0xbf8059,
    cream = 0xffedce,
    rust = 0xdf6735;
  part(body, teal, ball(0.226, 0.31), 0, 1.165, 0).scale.z = 0.74;
  part(body, navy, ball(0.18, 0.09), 0, 0.891, 0).scale.z = 0.78;
  part(body, skin, ball(0.095, 0.085), 0, 1.47, 0);
  part(body, skin, ball(0.146, 0.076), 0, 1.644, -0.02);
  part(body, 0x382b28, ball(0.15, 0.05), 0, 1.665, 0.006);
  part(body, rust, ball(0.173, 0.01), 0, 1.77, 0).scale.y = 0.78;
  part(body, rust, box(0.27, 0.032, 0.17), 0, 1.751, -0.16);
  part(body, teal, ball(0.17, 0.05), 0, 1.36, 0.074).scale.y = 0.59;
  part(body, navy, box(0.343, 0.407, 0.16), 0, 1.178, 0.155);
  part(body, rust, box(0.29, 0.19, 0.05), 0, 1.104, 0.247);
  part(body, cream, box(0.104, 0.043, 0.02), 0, 1.308, 0.241);
  const limbs = [];
  for (const side of [-1, 1]) {
    const joint = (parent, x, y) => {
      const j = new T.Group();
      j.position.set(x, y, 0);
      parent.add(j);
      return j;
    };
    const hip = joint(body, 0.103 * side, 0.851),
      knee = joint(hip, 0, -0.38),
      arm = joint(body, 0.255 * side, 1.347),
      elbow = joint(arm, 0, -0.305);
    part(hip, navy, ball(0.102, 0.224), 0, -0.19, 0);
    part(knee, navy, ball(0.085, 0.21), 0, -0.174, 0);
    part(knee, cream, box(0.182, 0.113, 0.29), 0, -0.389, -0.047);
    part(knee, 0x313746, box(0.182, 0.032, 0.296), 0, -0.443, -0.047);
    part(arm, teal, ball(0.091, 0.205), 0, -0.128, 0);
    part(elbow, teal, ball(0.079, 0.152), 0, -0.102, 0);
    part(elbow, skin, ball(0.065, 0.045), 0, -0.264, 0);
    limbs.push({ side, hip, knee, arm, elbow });
  }
  return { body, limbs };
}

export function followCamera(scene, camera, menu, worldMap, vehicles) {
  const { body, limbs } = avatar();
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.32, 18),
    new T.MeshBasicMaterial({
      color: 0x142632,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(body, shadow);
  const button = document.createElement("button");
  button.id = "camera";
  button.style.cssText =
    "display:block;width:100%;font-size:12px;padding:8px;border-radius:10px;background:#254854";
  document.querySelector("aside").append(button);
  const badge = document.querySelector("header i");
  badge.textContent = "03";
  let third = true,
    phase = 0,
    blend = 0,
    distance = 4.5,
    heading = 0;
  function label() {
    button.textContent = "Kamera · " + (third ? "3. şahıs" : "1. şahıs");
    button.title = "Kamera değiştir (C)";
    button.setAttribute("aria-label", button.textContent + " · Değiştir (C)");
  }
  label();
  button.onclick = () => {
    third = !third;
    label();
    button.blur();
  };
  addEventListener("keydown", (e) => {
    if (
      !menu.open &&
      !e.repeat &&
      e.code === "KeyC" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    )
      button.click();
  });
  const dir = new T.Vector3(),
    pivot = new T.Vector3();

  return (p, dt, dx, dz, run) => {
    if (vehicles.active) {
      body.visible = shadow.visible = false;
      vehicles.view(third);
      const name = third ? "Dış kamera" : "Kokpit";
      if (button.textContent !== name) {
        button.textContent = name;
        button.setAttribute("aria-label", name + " · Kamera değiştir (C)");
      }
      return;
    }
    if (!button.textContent.startsWith("Kamera")) label();
    let { x, z, h, yaw, pitch } = p;
    if (!third) {
      body.visible = shadow.visible = false;
      camera.position.set(x, h + 1.82, z);
      camera.rotation.set(pitch, -yaw, 0, "YXZ");
      return;
    }
    const travel = Math.hypot(dx, dz);
    phase += travel * (run ? 2.55 : 3.65);
    blend += ((travel > 0.0001 ? 1 : 0) - blend) * (1 - Math.exp(-18 * dt));
    if (travel > 0.0001) heading = Math.atan2(-dx, -dz);
    else if (blend < 0.03) heading = -yaw;
    body.rotation.y +=
      Math.atan2(
        Math.sin(heading - body.rotation.y),
        Math.cos(heading - body.rotation.y),
      ) *
      (1 - Math.exp(-18 * dt));
    const swing = blend * (run ? 0.84 : 0.52);
    for (const { side, hip, knee, arm, elbow } of limbs) {
      const s = Math.sin(phase) * side;
      hip.rotation.x = s * swing;
      knee.rotation.x = -Math.max(0, Math.cos(phase) * side) * swing * 1.18;
      arm.rotation.x = -s * swing;
      elbow.rotation.x = 0.18 + swing * 0.87;
    }
    body.position.set(
      x,
      h + 0.02 + Math.abs(Math.sin(phase)) * 0.052 * blend,
      z,
    );
    shadow.position.set(x, h + 0.075, z);
    pivot.set(x, h + 1.43, z);
    const tilt = T.MathUtils.clamp(pitch - 0.22, -1.1, 0.3);
    dir.set(
      -Math.sin(yaw) * Math.cos(tilt),
      -Math.sin(tilt),
      Math.cos(yaw) * Math.cos(tilt),
    );
    // Use the same indexed footprint and terrain checks as locomotion.
    let limit = 4.5;
    for (let d = 0.18; d <= 4.81; d += 0.18) {
      const u = x + dir.x * d,
        v = z + dir.z * d,
        y = pivot.y + dir.y * d;
      if (
        !worldMap.allowed(u, v) ||
        worldMap.ground(u, v) > y - 0.16 ||
        (h < worldMap.base(x, z) - 4 && y > h + 4.05)
      ) {
        limit = Math.max(0.06, d - 0.3);
        break;
      }
    }
    distance = Math.min(limit, distance + dt * 6);
    body.visible = shadow.visible = distance > 0.82;
    camera.position.copy(pivot).addScaledVector(dir, distance);
    camera.rotation.set(tilt, -yaw, 0, "YXZ");
  };
}
