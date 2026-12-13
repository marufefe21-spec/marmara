import fs from "node:fs";
import parser from "osm-pbf-parser";
import { pipeline } from "node:stream/promises";
export async function extract() {
  fs.mkdirSync("work", { recursive: true });
  if (!fs.existsSync("work/marmara.pbf")) {
    const r = await fetch(
      "https://download.openstreetmap.fr/extracts/europe/turkey/marmara-latest.osm.pbf",
    );
    if (!r.ok) throw Error(r.status);
    await pipeline(r.body, fs.createWriteStream("work/region-temp.pbf"));
    fs.renameSync("work/region-temp.pbf", "work/marmara.pbf");
  }
  const nodes = new Set(),
    ways = new Set(),
    elements = [];
  await pipeline(
    fs.createReadStream("work/marmara.pbf"),
    parser(),
    async (stream) => {
      for await (const block of stream)
        for (let o of block) {
          if (o.type === "node") {
            if (
              o.lon < 28.51 ||
              o.lon > 28.72 ||
              o.lat < 40.93 ||
              o.lat > 41.05
            )
              continue;
            nodes.add(o.id);
          } else if (o.type === "way") {
            if (!o.refs.some((id) => nodes.has(id))) continue;
            ways.add(o.id);
            o.nodes = o.refs;
            delete o.refs;
          } else if (!o.members.some((m) => ways.has(m.id))) continue;
          else o.members.forEach((m) => (m.ref = m.id));
          elements.push(o);
        }
    },
  );
  return elements;
}
