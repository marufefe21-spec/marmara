import fs from "node:fs";
import { extract } from "./pbf.js";
export async function source() {
  fs.mkdirSync("work", { recursive: true });
  if (fs.existsSync("work/region.json"))
    return JSON.parse(fs.readFileSync("work/region.json"));
  let elements;
  try {
    const q =
      "[out:json][timeout:180];(nwr[building];way[highway];nwr[shop];nwr[amenity];nwr[name];way[natural=coastline];way[leisure=park];);(._;>>;);out body;".replace(
        "[timeout:180]",
        "[timeout:180][bbox:40.97,28.56,41.036,28.69]",
      );
    let r = await fetch(
      process.env.OVERPASS_URL ||
        "https://overpass.private.coffee/api/interpreter",
      {
        method: "POST",
        body: new URLSearchParams({ data: q }),
        headers: { "User-Agent": "MarmaraCity/1.0 (Beylikduzu 3D map)" },
        signal: AbortSignal.timeout(210000),
      },
    );
    if (!r.ok) throw Error("HTTP " + r.status);
    let json = await r.json();
    if (json.remark || !json.elements?.length)
      throw Error(json.remark || "empty");
    elements = json.elements;
  } catch (e) {
    console.warn("Overpass:", e.message, "→ OSM France Marmara");
    elements = await extract();
  }
  fs.writeFileSync("work/region.json", JSON.stringify(elements));
  return elements;
}
