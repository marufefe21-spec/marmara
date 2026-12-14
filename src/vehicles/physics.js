const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function offset(p, side, front) {
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw);
  return [p.x + s * front + c * side, p.z - c * front + s * side];
}
export function fits(world, car, spec) {
  for (let longitudinal of [-0.49, 0, 0.49])
    for (let lateral of [-0.49, 0, 0.49]) {
      if (
        !world.allowed(
          ...offset(car, spec.width * lateral, spec.length * longitudinal),
        )
      )
        return false;
    }
  return true;
}
export function parking(world, player, spec) {
  for (let [side, front] of [
    [0, 4.5],
    [0, 3.3],
    [2.4, 1],
    [-2.4, 1],
    [0, -4],
  ]) {
    let [x, z] = offset(player, side, front);
    const s = world.surface(x, z, player.h);
    const car = {
      x,
      z,
      ...s,
      yaw: player.yaw,
      v: 0,
      steer: 0,
      pitch: 0,
      roll: 0,
      spin: 0,
      braking: false,
    };
    if (Math.abs(s.h - player.h) < 1.6 && fits(world, car, spec)) return car;
  }
  return null;
}
export function exitSpot(world, car, spec) {
  if (Math.abs(car.v) > 0.35) return null;
  for (let k of [-1, 1])
    for (let f of [0.45, -0.5, 0]) {
      const [x, z] = offset(car, k * (spec.width / 2 + 0.78), f);
      const s = world.surface(x, z, car.h);
      if (world.allowed(x, z) && Math.abs(s.h - car.h) < 0.65)
        return { x, z, ...s, yaw: car.yaw, pitch: -0.05 };
    }
  return null;
}
// Bicycle steering model, lateral grip cap and short swept collision steps.
export function drive(world, c, spec, dt, horizontal, gas, brake) {
  const speed = Math.abs(c.v),
    ratio = speed / (spec.top / 3.6);
  c.steer +=
    ((clamp(horizontal, -1, 1) * 0.59) / (1 + speed * 0.065) - c.steer) *
    (1 - Math.exp(-dt * 8));
  const reverse = gas < 0,
    sign = Math.sign(c.v);
  c.braking = brake || gas * c.v < 0;
  const thrust = clamp((spec.torque * 19) / spec.kg, 2.4, 8.2);
  let a =
    gas * (reverse ? 2.7 : thrust) * Math.max(0.12, 1 - ratio ** 1.55) -
    0.26 * sign -
    0.00022 * c.v * speed -
    Math.sin(c.pitch) * 5;
  if (!gas && speed < 0.32) a = 0;
  if (c.braking) a = -sign * (brake ? 11 : 8.7) * spec.grip;
  let next = c.v + a * dt;
  if (((c.braking || !gas) && next * c.v <= 0) || (!gas && speed < 0.32))
    next = 0;
  c.v = clamp(next, -8, spec.top / 3.6);
  const turn = clamp(
    (c.v * Math.tan(c.steer)) / spec.base,
    (-9.81 * spec.grip) / (speed || 1),
    (9.81 * spec.grip) / (speed || 1),
  );
  let steps = Math.max(1, Math.ceil(Math.abs(c.v * dt) / 0.36));
  for (let i = 0; i < steps; i++) {
    let yaw = c.yaw + (turn * dt) / steps,
      d = (c.v * dt) / steps;
    let x = c.x + Math.sin(yaw) * d,
      z = c.z - Math.cos(yaw) * d;
    let s = world.surface(x, z, c.h);
    if (Math.abs(c.h - s.h) > 0.64 || !fits(world, { x, z, yaw }, spec)) {
      c.v = 0;
      c.braking = true;
      break;
    }
    Object.assign(c, { x, z, yaw, ...s });
    c.spin -= d / (spec.radius ?? 0.33);
  }
  let sample = (side, front) => world.surface(...offset(c, side, front), c.h).h;
  // Four contact patches drive the sprung chassis and individual wheel travel.
  const contacts = [];
  for (let side of [-1, 1])
    for (let axle of [1, -1]) {
      const lateral = side * (spec.width / 2 - 0.073),
        longitudinal = (axle * spec.base) / 2;
      const ground = sample(lateral, longitudinal);
      contacts.push({
        lateral,
        longitudinal,
        ground: clamp(ground - c.h, -0.48, 0.48),
      });
    }
  const rest = contacts.reduce((sum, v) => sum + v.ground, 0) / 4;
  c.bounce =
    (c.bounce || 0) +
    dt * (110 * (rest - (c.lift || 0)) - 16 * (c.bounce || 0));
  c.lift = clamp((c.lift || 0) + dt * c.bounce, -0.11, 0.14);
  const slope = Math.atan2(
    sample(0, spec.base / 2) - sample(0, -spec.base / 2),
    spec.base,
  );
  const bank = Math.atan2(sample(0.75, 0) - sample(-0.75, 0), 1.5);
  const response = 1 - Math.exp(-dt * 10);
  c.pitch += (clamp(slope, -0.36, 0.36) + a * 0.003 - c.pitch) * response;
  c.roll += (clamp(bank, -0.24, 0.24) + turn * c.v * 0.006 - c.roll) * response;
  c.travel = contacts.map((v) =>
    clamp(
      v.ground -
        c.lift -
        v.longitudinal * Math.sin(c.pitch) -
        v.lateral * Math.sin(c.roll),
      -0.105,
      0.105,
    ),
  );
}
