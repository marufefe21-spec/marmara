import test from "node:test";
import assert from "node:assert/strict";
import { fleet } from "./fleet.js";
import { engineSpeed } from "./audio.js";
import { drive, parking } from "./physics.js";

const m5 = fleet.find((s) => s.body === "m5");
test("M5 wheel travel matches the rolling radius", () => {
  const road = { allowed: () => true, surface: () => ({ h: 0 }) };
  const car = parking(road, { x: 0, z: 0, h: 0, yaw: 0 }, m5);
  const { x, z } = car;
  for (let frame = 0; frame < 120; frame++)
    drive(road, car, m5, 1 / 60, 0, 1, false);
  assert(car.spin < 0);
  assert(
    Math.abs(Math.hypot(car.x - x, car.z - z) + car.spin * m5.radius) < 1e-6,
  );
});
test("M5 revs drop at seven shifts and stay bounded", () => {
  let drops = 0,
    previous = 0;
  for (let speed = 0; speed <= m5.top; speed++) {
    const car = { v: speed / 3.6 };
    for (let step = 0; step < 90; step++) engineSpeed(car, 1, 1 / 60, m5.body);
    assert(car.rpm >= 820 && car.rpm <= 7200);
    if (car.rpm < previous - 100) drops++;
    previous = car.rpm;
  }
  assert.equal(drops, 7);
});
