import { edges, segment } from "./geo.js";
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// OSM intersections share a vertex. Do not join crossing lines by proximity.
export function network(m, w) {
  const nodes = new Map();
  function node(p) {
    let key = p.join();
    if (!nodes.has(key)) nodes.set(key, { p, links: [] });
    return nodes.get(key);
  }
  for (const road of m.roads) {
    if (["busway", "platform", "trunk", "trunk_link"].includes(road.kind))
      continue;
    edges(road.path, (p, q) => {
      let len = distance(p, q);
      if (!len) return;
      const n = Math.ceil(len / 9);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        if (!w.allowed(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
          return;
      }
      const a = node(p),
        b = node(q);
      const cost =
        len *
        (["primary", "secondary", "primary_link"].includes(road.kind)
          ? 1.35
          : 1);
      a.links.push([b, cost, road]);
      b.links.push([a, cost, road]);
    });
  }
  let main = [];
  for (let n of nodes.values()) {
    if (n.seen) continue;
    const part = [n];
    n.seen = true;
    for (const a of part)
      for (const [b] of a.links)
        if (!b.seen) {
          part.push(b);
          b.seen = true;
        }
    if (part.length > main.length) main = part;
  }
  function nearest(p) {
    let best = Infinity,
      result;
    for (const a of main) {
      const d = (p[0] - a.p[0]) ** 2 + (p[1] - a.p[1]) ** 2;
      if (d < best) {
        best = d;
        result = a;
      }
    }
    return result;
  }
  function route(from, to) {
    const start = nearest(from),
      end = nearest(to);
    if (!start || distance(from, start.p) > 180 || distance(to, end.p) > 300)
      return null;
    let heap = [],
      scores = new Map([[start, 0]]),
      previous = new Map();
    function push(n, g) {
      let item = { n, g, f: g + distance(n.p, end.p) },
        i = heap.length;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heap[parent].f <= item.f) break;
        heap[i] = heap[parent];
        i = parent;
      }
      heap[i] = item;
    }
    function pop() {
      const first = heap[0],
        tail = heap.pop();
      if (heap.length) {
        let i = 0;
        while (2 * i + 1 < heap.length) {
          let j = 2 * i + 1;
          if (j + 1 < heap.length && heap[j + 1].f < heap[j].f) j++;
          if (tail.f <= heap[j].f) break;
          heap[i] = heap[j];
          i = j;
        }
        heap[i] = tail;
      }
      return first;
    }
    push(start, 0);
    while (heap.length) {
      let { n, g } = pop();
      if (g !== scores.get(n)) continue;
      if (n === end) {
        let points = [n.p],
          roads = [];
        while (n !== start) {
          let e = previous.get(n);
          roads.push(e.road);
          n = e.n;
          points.push(n.p);
        }
        points.reverse();
        roads.reverse();
        return {
          points,
          roads,
          remaining: points.reduce(
            (s, p, i) => (i ? s + distance(p, points[i - 1]) : 0),
            0,
          ),
        };
      }
      for (let [b, cost, road] of n.links) {
        if (g + cost >= (scores.get(b) ?? Infinity)) continue;
        scores.set(b, g + cost);
        previous.set(b, { n, road });
        push(b, g + cost);
      }
    }
    return null;
  }
  return { route, size: main.length };
}

export function navigatorFor(m, w) {
  let graph, goal, path, previous, info;
  function stop() {
    goal = path = previous = info = null;
  }
  function start(p, target) {
    stop();
    graph ??= network(m, w);
    goal = target;
    path = graph.route(p, goal.p);
    if (!path) {
      stop();
      return false;
    }
    return true;
  }
  function update(p) {
    if (!goal) return null;
    if (previous && distance(p, previous) < 0.6) return info;
    previous = p;
    let line = path.points,
      closest = Infinity,
      idx = 0,
      anchor = line[0];
    for (let i = 1; i < Math.min(12, line.length); i++) {
      let [d, t, x, z] = segment(p, line[i - 1], line[i]);
      if (d < closest) {
        closest = d;
        idx = i - 1;
        anchor = [x, z];
      }
    }
    if (distance(p, anchor) > 30) {
      path = graph.route(p, goal.p);
      if (!path) {
        stop();
        return { error: true };
      }
      line = path.points;
      idx = 0;
      anchor = line[0];
    }
    if (idx) {
      line.splice(0, idx);
      path.roads.splice(0, idx);
    }
    const points = [anchor, ...line.slice(1)];
    let remaining = distance(p, anchor),
      aim = anchor;
    for (let i = 1; i < points.length; i++) {
      if (remaining < 14) aim = points[i];
      remaining += distance(points[i - 1], points[i]);
    }
    if (remaining < 9) {
      const name = goal.name;
      stop();
      return { arrived: name };
    }
    info = {
      points,
      aim,
      remaining,
      name: goal.name,
      street: path.roads[0]?.name,
    };
    return info;
  }
  return {
    start,
    stop,
    update,
    get active() {
      return !!goal;
    },
    get path() {
      return path;
    },
  };
}
