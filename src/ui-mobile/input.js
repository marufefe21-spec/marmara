export function controls(player, toggle) {
  const keys = new Set(),
    pad = document.querySelector("#pad"),
    run = document.querySelector("#run"),
    canvas = document.querySelector("#view");
  let look = null,
    x = 0,
    z = 0,
    fast = false;
  onkeydown = (e) => {
    keys.add(e.code);
    if (e.code === "KeyM" && !e.repeat) toggle();
  };
  onkeyup = (e) => keys.delete(e.code);
  onblur = () => {
    keys.clear();
    x = z = 0;
    fast = false;
    look = null;
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    look = e;
  };
  canvas.onpointermove = (e) => {
    if (look?.pointerId !== e.pointerId) return;
    player.yaw += (e.clientX - look.clientX) * 0.005;
    player.pitch = Math.max(
      -1.2,
      Math.min(1.2, player.pitch - (e.clientY - look.clientY) * 0.004),
    );
    look = e;
  };
  canvas.onlostpointercapture = () => (look = null);
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    let r = pad.getBoundingClientRect(),
      u = e.clientX - r.left - r.width / 2,
      v = e.clientY - r.top - r.height / 2,
      d = Math.max(38, Math.hypot(u, v));
    x = u / d;
    z = -v / d;
    pad.firstElementChild.style.transform =
      "translate(" + x * 38 + "px," + -z * 38 + "px)";
  };
  pad.onlostpointercapture = () => {
    x = z = 0;
    pad.firstElementChild.style.transform = "";
  };
  run.onpointerdown = (e) => {
    run.setPointerCapture(e.pointerId);
    fast = true;
  };
  run.onlostpointercapture = () => (fast = false);
  return () => [
    x + keys.has("KeyD") - keys.has("KeyA"),
    z + keys.has("KeyW") - keys.has("KeyS"),
    fast || keys.has("ShiftLeft") || keys.has("ShiftRight"),
  ];
}
