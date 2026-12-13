export const project = ([lon, lat]) => [
  Math.round((lon - 28.63) * 841350) / 10,
  Math.round((41 - lat) * 1110540) / 10,
];
export function inside([x, z], poly) {
  let result = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a)
      result = !result;
  }
  return result;
}
export function segment([x, z], [a, b], [c, d]) {
  let dx = c - a,
    dz = d - b;
  let t = Math.min(
    1,
    Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)),
  );
  return [
    Math.hypot(x - a - t * dx, z - b - t * dz),
    t,
    a + t * dx,
    b + t * dz,
  ];
}
export function edges(line, fn) {
  for (let i = 1; i < line.length; i++) fn(line[i - 1], line[i], i);
}
export function bounds(points, p = 0) {
  let x = points.map((a) => a[0]),
    z = points.map((a) => a[1]);
  return {
    minX: Math.min(...x) - p,
    minY: Math.min(...z) - p,
    maxX: Math.max(...x) + p,
    maxY: Math.max(...z) + p,
  };
}
export const box = (x, z, r) => ({
  minX: x - r,
  minY: z - r,
  maxX: x + r,
  maxY: z + r,
});
