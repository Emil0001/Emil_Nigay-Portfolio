import { bridge, coolantBasin, sceneryColliders, districtSize } from './world-layout.ts';

export type Point = { x: number; z: number };
export type Obstacle = Point & { width: number; depth: number; rotation?: number };
export type Collider = (Obstacle & { kind: 'box' }) | (Point & { kind: 'circle'; radius: number });
export type NavigationArea = { colliders: Collider[]; contains: (point: Point) => boolean };
export const PLAYER_RADIUS = 0.21;
export const obstacles: Obstacle[] = [
  { x: -3.3, z: -1.9, width: 2.9, depth: 2.6 },
  { x: 1.65, z: -3.2, width: 2.65, depth: 2.35 },
  { x: 3.55, z: 0.9, width: 2.2, depth: 2.2 },
  { x: -2.4, z: 3.7, width: 2.75, depth: 2.1 },
];
const district: NavigationArea = {
  colliders: [...obstacles.map((o) => ({ ...o, kind: 'box' as const })), ...sceneryColliders],
  contains: (p) => {
    if ((p.x / districtSize.walkX) ** 2 + (p.z / districtSize.walkZ) ** 2 > 1) return false;
    const overWater =
      ((p.x - coolantBasin.x) / (coolantBasin.radiusX + PLAYER_RADIUS)) ** 2 +
        ((p.z - coolantBasin.z) / (coolantBasin.radiusZ + PLAYER_RADIUS)) ** 2 <
      1;
    const onBridge =
      Math.abs(p.x - bridge.x) <= bridge.width / 2 - PLAYER_RADIUS &&
      p.z >= bridge.startZ &&
      p.z <= bridge.endZ;
    return !overWater || onBridge;
  },
};

export function intersects(p: Point, collider: Collider): boolean {
  if (collider.kind === 'circle')
    return Math.hypot(p.x - collider.x, p.z - collider.z) < collider.radius + PLAYER_RADIUS;
  const angle = collider.rotation ?? 0,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  const dx = p.x - collider.x,
    dz = p.z - collider.z;
  // Inverse of Three.js rotation around the y axis, with a round character footprint.
  const x = cos * dx - sin * dz,
    z = sin * dx + cos * dz;
  const qx = Math.max(Math.abs(x) - collider.width / 2, 0);
  const qz = Math.max(Math.abs(z) - collider.depth / 2, 0);
  return Math.hypot(qx, qz) < PLAYER_RADIUS;
}

export function walkable(p: Point, area: NavigationArea = district): boolean {
  return area.contains(p) && !area.colliders.some((c) => intersects(p, c));
}

// Check the entire swept movement, not only its endpoint: thin rails cannot be skipped.
export function canTravel(from: Point, to: Point, area: NavigationArea = district): boolean {
  const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.035));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    if (!walkable({ x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t }, area))
      return false;
  }
  return true;
}

export function moveWithCollisions(from: Point, to: Point, area?: NavigationArea): Point {
  if (canTravel(from, to, area)) return to;
  const alongX = { x: to.x, z: from.z },
    alongZ = { x: from.x, z: to.z };
  if (canTravel(from, alongX, area)) return alongX;
  if (canTravel(from, alongZ, area)) return alongZ;
  return from;
}

export function surfaceHeight(p: Point): number {
  if (Math.abs(p.x - bridge.x) <= bridge.width / 2 && p.z >= bridge.startZ && p.z <= bridge.endZ) {
    const t = (p.z - bridge.startZ) / (bridge.endZ - bridge.startZ);
    return 0.08 + Math.sin(t * Math.PI) * 0.26;
  }
  return Math.hypot(p.x, p.z - 0.2) < 0.95 ? 0.08 : 0.035;
}

// A fine grid fits between bridge rails. Exact endpoints connect by swept, collision-free edges.
export function findPath(start: Point, end: Point, area: NavigationArea = district): Point[] {
  if (!walkable(start, area) || !walkable(end, area)) return [];
  const step = 0.15;
  const key = (p: Point) => Math.round(p.x / step) + ',' + Math.round(p.z / step);
  const snap = (p: Point) => ({
    x: Math.round(p.x / step) * step,
    z: Math.round(p.z / step) * step,
  });
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
  function connector(p: Point): Point | undefined {
    const center = snap(p),
      candidates: Point[] = [];
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++)
        candidates.push(snap({ x: center.x + x * step, z: center.z + z * step }));
    return candidates
      .sort((a, b) => distance(a, p) - distance(b, p))
      .find((candidate) => canTravel(p, candidate, area));
  }
  const from = connector(start),
    to = connector(end);
  if (!from || !to) return [];
  const open = [from],
    previous = new Map<string, Point>(),
    cost = new Map([[key(from), 0]]);
  const closed = new Set<string>();
  for (let loops = 0; open.length && loops < 20000; loops++) {
    open.sort(
      (a, b) => cost.get(key(a))! + distance(a, to) - (cost.get(key(b))! + distance(b, to)),
    );
    const current = open.shift()!,
      id = key(current);
    if (id === key(to)) {
      const path = [end];
      let p = current;
      while (previous.has(key(p))) {
        path.unshift(p);
        p = previous.get(key(p))!;
      }
      path.unshift(from);
      return path;
    }
    if (closed.has(id)) continue;
    closed.add(id);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const next = snap({ x: current.x + dx * step, z: current.z + dz * step });
      if (closed.has(key(next)) || !canTravel(current, next, area)) continue;
      const score = cost.get(id)! + distance(current, next);
      if (score < (cost.get(key(next)) ?? Infinity)) {
        previous.set(key(next), current);
        cost.set(key(next), score);
        open.push(next);
      }
    }
  }
  return [];
}
