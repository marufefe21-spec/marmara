export function height(rows, x, z) {
  const u = Math.max(0, Math.min(479.999, x / 25 + 240)),
    v = Math.max(0, Math.min(359.999, z / 25 + 180)),
    i = Math.floor(u),
    j = Math.floor(v);
  const sample = (r) => r[i] + (u - i) * (r[i + 1] - r[i]);
  return sample(rows[j]) * (1 - v + j) + sample(rows[j + 1]) * (v - j);
}
