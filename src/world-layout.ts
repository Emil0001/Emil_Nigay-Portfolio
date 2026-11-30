import type { ProjectId } from './data';
import type { Collider, NavigationArea, Point } from './navigation';

export const districtSize = { radius: 8.5, walkX: 8.1, walkZ: 7.25 };
export const outerLamps = [
  { x: -6.35, z: -2.9, scale: 1.15 },
  { x: -6.6, z: -0.65, scale: 0.9 },
  { x: -5.7, z: -4.65, scale: 0.95 },
  { x: -3.65, z: -5.6, scale: 0.8 },
  { x: -6.3, z: 3.35, scale: 0.85 },
  { x: 5.9, z: -3.9, scale: 0.95 },
  { x: 6.7, z: 1.9, scale: 0.95 },
  { x: 4.8, z: 4.8, scale: 0.8 },
  { x: -2.7, z: 6.1, scale: 0.75 },
  { x: 0.4, z: -6.3, scale: 0.85 },
];
export const signalPosts = [
  { x: -4.25, z: 0.75 },
  { x: -2.35, z: 0.75 },
  { x: -5.45, z: 1.9 },
  { x: -6.9, z: 1.9 },
  { x: 1.8, z: 5.8 },
  { x: 5.8, z: -0.6 },
];

// Shared by the visible scenery and navigation, so their footprints stay aligned.
export const streetLamps = [
  { x: -5.15, z: -1.8, scale: 1.03 },
  { x: -4.6, z: -3.3, scale: 0.77 },
  { x: -1.28, z: -3.6, scale: 1 },
  { x: -0.35, z: -4.55, scale: 0.7 },
  { x: 3.4, z: -2.65, scale: 0.8 },
  { x: 4.83, z: -1.55, scale: 0.8 },
  { x: 4.7, z: 2.6, scale: 0.74 },
  { x: -4.65, z: 0.2, scale: 0.68 },
  { x: -4.5, z: 4.55, scale: 0.68 },
  { x: 2.8, z: 3.55, scale: 0.68 },
];
export const serviceUnits: [number, number, number][] = [
  [-5, 1.2, 0.4],
  [-4.45, 3.5, 0.33],
  [-1.8, -2.4, 0.35],
  [2.5, -4.3, 0.3],
  [4.9, -0.2, 0.38],
  [4.3, 3.35, 0.32],
  [-0.7, 5.3, 0.34],
  [-2.6, -4, 0.3],
];
export const bridge = { x: 0.27, startZ: 1.9, endZ: 4.2, width: 0.96, railOffset: 0.5 };
export const coolantBasin = { x: 0.9, z: 3.05, radiusX: 1.05 * 1.15, radiusZ: 1.05 * 0.77 };
export const sparkPositions: Point[] = [
  { x: -7.1, z: 2.8 },
  { x: -1.3, z: -6.25 },
  { x: 7.25, z: -0.6 },
  { x: 2.4, z: 6 },
  { x: -0.65, z: 2.15 },
];
export const doorways: Record<'rinae' | 'fineteacher' | 'wiki' | 'glotr', Point> = {
  rinae: { x: -3.3, z: -0.1 },
  fineteacher: { x: 1.65, z: -1.45 },
  wiki: { x: 3.55, z: 2.65 },
  glotr: { x: -2.4, z: 5.2 },
};
export const sceneryColliders: Collider[] = [
  ...outerLamps.map((t) => ({ kind: 'circle' as const, x: t.x, z: t.z, radius: 0.22 * t.scale })),
  ...signalPosts.map((p) => ({ kind: 'circle' as const, ...p, radius: 0.17 })),
  ...streetLamps.map((t) => ({ kind: 'circle' as const, x: t.x, z: t.z, radius: 0.36 * t.scale })),
  ...serviceUnits.map(([x, z, r]) => ({ kind: 'circle' as const, x, z, radius: r * 1.15 })),
  { kind: 'box', x: 2.65, z: 2.65, width: 0.98, depth: 0.5, rotation: -0.5 }, // utility bench
  { kind: 'box', x: -1.42, z: 1.78, width: 0.59, depth: 0.3 }, // contact terminal
  { kind: 'box', x: 0.8, z: -0.85, width: 0.76, depth: 0.16 }, // signpost
  { kind: 'box', x: -0.53, z: -5.03, width: 2.72, depth: 0.07 }, // fence
  { kind: 'circle', x: 0.15, z: -2.7, radius: 0.17 }, // FineTeacher utility column
  { kind: 'box', x: -3.43, z: 5.35, width: 0.62, depth: 0.43 }, // market cargo crate
  ...[-1.14, 1.14].map((x) => ({ kind: 'circle' as const, x: -2.4 + x, z: 5.19, radius: 0.05 })),
  ...[-1, 1].map((side) => ({
    kind: 'box' as const,
    x: bridge.x + side * bridge.railOffset,
    z: (bridge.startZ + bridge.endZ) / 2,
    width: 0.06,
    depth: bridge.endZ - bridge.startZ,
  })),
];

export const sideMonitor = { x: -5.48, z: -0.95, rotation: Math.PI / 2, width: 2.4 };

export function roomArea(id: ProjectId): NavigationArea {
  const colliders: Collider[] = [
    { kind: 'box', x: 0, z: -3.02, width: 5.4, depth: 1.1 },
    { kind: 'circle', x: -4.5, z: 2.8, radius: 0.42 },
    { kind: 'circle', x: 4.6, z: 3.2, radius: 0.42 },
    { kind: 'circle', x: -5.1, z: -3.9, radius: 0.15 },
    { kind: 'circle', x: 5.1, z: -3.9, radius: 0.15 },
  ];
  if (id !== 'rinae')
    colliders.push({
      kind: 'box',
      x: sideMonitor.x,
      z: sideMonitor.z,
      width: sideMonitor.width + 0.2,
      depth: 0.2,
      rotation: sideMonitor.rotation,
    });
  if (id === 'rinae' || id === 'fineteacher')
    colliders.push(
      { kind: 'box', x: 4.65, z: -3.4, width: 1.5, depth: 0.55 },
      { kind: 'box', x: 3.5, z: 0.8, width: 1.5, depth: 0.2 },
      { kind: 'circle', x: -2.35, z: 0.4, radius: 0.38 },
    );
  else if (id === 'wiki')
    colliders.push(
      ...[3.5, 4.6].map((x) => ({ kind: 'box' as const, x, z: -2.5, width: 0.84, depth: 0.85 })),
      { kind: 'circle', x: 3.4, z: 0.8, radius: 0.55 },
    );
  else
    colliders.push(
      { kind: 'box', x: 4.335, z: -2.4, width: 1.69, depth: 0.76 },
      { kind: 'box', x: 3.35, z: 0.95, width: 2, depth: 0.8 },
    );
  return { colliders, contains: (p) => Math.abs(p.x) < 5.3 && p.z > -4.05 && p.z < 4.15 };
}
