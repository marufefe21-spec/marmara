import fs from "node:fs";
import { PNG } from "pngjs";
const N = 2 ** 12,
  tiles = new Map();
export async function terrain() {
  let rows = [];
  for (let z = -4500; z <= 4500; z += 25) {
    let row = [];
    for (let x = -6000; x <= 6000; x += 25) {
      let lat = 41 - z / 111054,
        lon = 28.63 + x / 84135;
      let u = (N * (lon + 180)) / 360,
        v =
          (N * (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI)) / 2;
      const id = Math.floor(u) + "/" + Math.floor(v),
        path = "work/" + id.replace("/", "-") + ".png";
      if (!tiles.has(id)) {
        if (!fs.existsSync(path)) {
          let r = await fetch(
            "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/" +
              id +
              ".png",
          );
          if (!r.ok) throw Error(id + ": " + r.status);
          fs.writeFileSync(path, Buffer.from(await r.arrayBuffer()));
        }
        tiles.set(id, PNG.sync.read(fs.readFileSync(path)).data);
      }
      let d = tiles.get(id),
        i =
          4 * ((Math.floor(v * 256) % 256) * 256 + (Math.floor(u * 256) % 256));
      row.push(
        Math.round((d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768) * 10) / 10,
      );
    }
    rows.push(row);
  }
  return rows;
}
