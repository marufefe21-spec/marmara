import { source } from "./osm.js";
import { terrain } from "./dem.js";
import { outline, pixel } from "./outline.js";
import {
  project,
  inside,
  bounds,
  segment,
  edges,
  box,
} from "../src/map/geo.js";
import fs from "node:fs";
import convert from "osmtogeojson";
import RBush from "rbush";
import intersects from "@turf/boolean-intersects";
const border = outline.map(project),
  polygon = { type: "Polygon", coordinates: [outline] };
const raw = await source();
const dem = await terrain();
const buildings = [],
  roads = [],
  places = [],
  parks = [],
  coasts = [],
  index = new RBush();
const colors = [
  "#dbcab4",
  "#e0d9cc",
  "#c7b5a8",
  "#c9cacf",
  "#cc9e82",
  "#c5c3af",
  "#ddc699",
  "#b6bcc3",
];
const positive = (s) => (Number.parseFloat(s) > 0 ? Number.parseFloat(s) : 0);
const active = (v) => v && v !== "no";
const center = (p) =>
  p
    .reduce(([a, b], [x, z]) => [a + x / p.length, b + z / p.length], [0, 0])
    .map(Math.round);
function read(type, coords, t, id) {
  if (type.startsWith("Multi")) {
    coords.forEach((c, i) => read(type.slice(5), c, t, id + "-" + i));
    return;
  }
  if (!["Point", "LineString", "Polygon"].includes(type)) return;
  let path =
    type === "Point"
      ? [project(coords)]
      : (type === "Polygon" ? coords[0] : coords).map(project);
  if (t.natural === "coastline") {
    coasts.push(path);
    return;
  }
  if (type === "Polygon" && coords.some((r) => r[0].join() != r.at(-1).join()))
    return;
  if (!intersects(polygon, { type, coordinates: coords })) return;
  let name = t["name:tr"] || t.name || t["addr:housename"] || t.brand;
  if (type === "Polygon" && active(t.building)) {
    let seed = Number(id.split("/")[1].split("-")[0]) || 1;
    let h = positive(t.height),
      levels =
        positive(t["building:levels"]) ||
        (h
          ? Math.max(1, Math.round(h / 3))
          : t.building === "industrial"
            ? 2
            : 3 + (seed % 5));
    let b = {
      id,
      path,
      holes: coords.slice(1).map((r) => r.map(project)),
      name,
      levels,
      h: h || levels * 3.1,
      color:
        t["building:colour"] ||
        t["building:color"] ||
        colors[seed % colors.length],
      signs: [],
    };
    buildings.push(b);
    index.insert({ ...bounds(path), b });
  }
  if (
    t.highway &&
    type === "LineString" &&
    !["construction", "proposed"].includes(t.highway)
  ) {
    let major = ["trunk", "motorway", "primary", "secondary"].includes(
      t.highway,
    );
    let tunnel = !!active(t.tunnel),
      bridge = !!active(t.bridge);
    roads.push({
      id,
      path,
      name,
      ref: t.ref,
      kind: t.highway,
      major,
      width:
        positive(t.width) ||
        positive(t.lanes) * 3.3 ||
        (major
          ? 11
          : ["path", "steps", "cycleway", "footway"].includes(t.highway)
            ? 2
            : 6),
      layer: Number(t.layer) || (tunnel ? -1 : bridge ? 1 : 0),
      bridge,
      tunnel,
    });
  }
  if (
    type === "Polygon" &&
    (t.leisure === "park" || t.landuse === "grass" || t.natural === "wood")
  )
    parks.push(path);
  if (
    name &&
    (t.shop ||
      t.amenity ||
      t.office ||
      t.tourism ||
      t.landuse === "residential" ||
      t.place ||
      t.leisure ||
      t.craft)
  )
    places.push({
      id,
      name,
      shop: t.shop,
      amenity: t.amenity,
      p: center(path),
    });
}
const features = convert({
  elements: raw.filter(
    (o) => o.type !== "relation" || o.tags?.type === "multipolygon",
  ),
}).features;
for (let { geometry: g, properties: t, id } of features)
  if (g) read(g.type, g.coordinates, t, id);
for (let place of places) {
  let [x, z] = place.p,
    best = 15,
    match;
  for (let { b } of index.search(box(x, z, 15))) {
    if (inside(place.p, b.path) && !b.holes.some((h) => inside(place.p, h))) {
      match = b;
      break;
    }
    edges(b.path, (a, c) => {
      let d = segment(place.p, a, c)[0];
      if (d < best) {
        best = d;
        match = b;
      }
    });
  }
  if (match) {
    place.building = match.id;
    if (place.name !== match.name) match.signs.push(place);
  }
}
const landmarks = [
  ["Büyükçekmece Plajı", 108, 161],
  ["Büyükçekmece Adalet Sarayı", 60, 125],
  ["TÜYAP Fuar ve Kongre Merkezi", 347, 67],
  ["İnnovia 2", 583, 129],
  ["İnnovia 3", 582, 89],
  ["Beylikdüzü Migros AVM", 581, 253],
  ["Atatürk Kültür ve Sanat Merkezi", 475, 292],
  ["Beylikdüzü OSB", 619, 353],
  ["Gürpınar Sahil", 158, 524],
].map(([name, x, y]) => ({ name, p: project(pixel(x, y)) }));
console.log({
  roads: roads.length,
  buildings: buildings.length,
  places: places.length,
  signs: places.filter((p) => p.building).length,
  tunnels: roads.filter((r) => r.tunnel).length,
  coasts: coasts.map((c) => [c.length, c[0], c.at(-1)]).slice(0, 20),
});
if (!coasts.length || buildings.length < 1000 || roads.length < 1000)
  throw Error("Incomplete extract");
fs.mkdirSync("public", { recursive: true });
fs.writeFileSync(
  "public/map.json",
  JSON.stringify({
    border,
    coasts,
    dem,
    buildings,
    roads,
    places,
    parks,
    landmarks,
  }),
);
