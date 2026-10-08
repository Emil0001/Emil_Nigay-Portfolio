import type { Collider, NavigationArea, Point } from './navigation';

export const islandSize = { radius: 8.5, walkX: 8.1, walkZ: 7.25 };
export const gardenTrees = [
  { x: -6.35, z: -2.9, scale: 1.15 }, { x: -6.6, z: -.65, scale: .9 },
  { x: -5.7, z: -4.65, scale: .95 }, { x: -3.65, z: -5.6, scale: .8 },
  { x: -6.3, z: 3.35, scale: .85 }, { x: 5.9, z: -3.9, scale: .95 },
  { x: 6.7, z: 1.9, scale: .95 }, { x: 4.8, z: 4.8, scale: .8 },
  { x: -2.7, z: 6.1, scale: .75 }, { x: .4, z: -6.3, scale: .85 },
];
export const gardenLanterns = [
  { x: -4.25, z: .75 }, { x: -2.35, z: .75 },
  { x: -5.45, z: 1.9 }, { x: -6.9, z: 1.9 },
  { x: 1.8, z: 5.8 }, { x: 5.8, z: -.6 },
];

// Shared by the visible scenery and navigation, so their footprints stay aligned.
export const trees = [
  { x: -5.15, z: -1.8, scale: 1.03, color: '#d8a9b5', shape: 0 },
  { x: -4.6, z: -3.3, scale: .77, color: '#dbaab8', shape: 0 },
  { x: -1.28, z: -3.6, scale: 1, color: '#87a66f', shape: 1 },
  { x: -.35, z: -4.55, scale: .7, color: '#a4b878', shape: 1 },
  { x: 3.4, z: -2.65, scale: .8, color: '#97b180', shape: 0 },
  { x: 4.83, z: -1.55, scale: .8, color: '#779973', shape: 1 },
  { x: 4.7, z: 2.6, scale: .74, color: '#9cbe8c', shape: 0 },
  { x: -4.65, z: .2, scale: .68, color: '#95af7b', shape: 0 },
  { x: -4.5, z: 4.55, scale: .68, color: '#96b078', shape: 0 },
  { x: 2.8, z: 3.55, scale: .68, color: '#81aa8c', shape: 1 },
];
export const bushes: [number, number, number][] = [[-5, 1.2, .4], [-4.45, 3.5, .33], [-1.8, -2.4, .35], [2.5, -4.3, .3], [4.9, -.2, .38], [4.3, 3.35, .32], [-.7, 5.3, .34], [-2.6, -4, .3]];
export const bridge = { x: .27, startZ: 1.9, endZ: 4.2, width: .96, railOffset: .5 };
export const pond = { x: .9, z: 3.05, radiusX: 1.05 * 1.15, radiusZ: 1.05 * .77 };
export const sparkPositions: Point[] = [{ x: -7.1, z: 2.8 }, { x: -1.3, z: -6.25 }, { x: 7.25, z: -.6 }, { x: 2.4, z: 6 }, { x: -.65, z: 2.15 }];
export const doorways: Record<'rinae' | 'fineteacher' | 'wiki' | 'glotr', Point> = {
  rinae: { x: -3.3, z: -.1 }, fineteacher: { x: 1.65, z: -1.45 },
  wiki: { x: 3.55, z: 2.65 }, glotr: { x: -2.4, z: 5.2 },
};
export const sceneryColliders: Collider[] = [
  ...gardenTrees.map(t => ({ kind: 'circle' as const, x: t.x, z: t.z, radius: .22 * t.scale })),
  ...gardenLanterns.map(p => ({ kind: 'circle' as const, ...p, radius: .17 })),
  ...trees.map(t => ({ kind: 'circle' as const, x: t.x, z: t.z, radius: .36 * t.scale })),
  ...bushes.map(([x, z, r]) => ({ kind: 'circle' as const, x, z, radius: r * 1.15 })),
  { kind: 'box', x: 2.65, z: 2.65, width: .98, depth: .5, rotation: -.5 }, // bench
  { kind: 'box', x: -1.42, z: 1.78, width: .59, depth: .3 }, // mailbox and flag
  { kind: 'box', x: .8, z: -.85, width: .76, depth: .16 }, // signpost
  { kind: 'box', x: -.53, z: -5.03, width: 2.72, depth: .07 }, // fence
  { kind: 'circle', x: .15, z: -2.7, radius: .17 }, // FineTeacher pencil
  { kind: 'box', x: -3.43, z: 5.35, width: .62, depth: .43 }, // market produce crate
  ...[-1.14, 1.14].map(x => ({ kind: 'circle' as const, x: -2.4 + x, z: 5.19, radius: .05 })),
  ...[-1, 1].map(side => ({ kind: 'box' as const, x: bridge.x + side * bridge.railOffset, z: (bridge.startZ + bridge.endZ) / 2, width: .06, depth: bridge.endZ - bridge.startZ })),
];

export const sideMonitor = { x: -5.48, z: -.95, rotation: Math.PI / 2, width: 2.4 };

export function roomArea(id: string): NavigationArea {
  const colliders: Collider[] = [
    { kind: 'box', x: 0, z: -3.02, width: 5.4, depth: 1.1 },
    { kind: 'circle', x: -4.5, z: 2.8, radius: .42 },
    { kind: 'circle', x: 4.6, z: 3.2, radius: .42 },
    { kind: 'circle', x: -5.1, z: -3.9, radius: .15 },
    { kind: 'circle', x: 5.1, z: -3.9, radius: .15 },
  ];
  if (id !== 'rinae') colliders.push({ kind: 'box', x: sideMonitor.x, z: sideMonitor.z, width: sideMonitor.width + .2, depth: .2, rotation: sideMonitor.rotation });
  if (id === 'rinae' || id === 'fineteacher') colliders.push(
    { kind: 'box', x: 4.65, z: -3.4, width: 1.5, depth: .55 },
    { kind: 'box', x: 3.5, z: .8, width: 1.5, depth: .2 },
    { kind: 'circle', x: -2.35, z: .4, radius: .38 },
  );
  else if (id === 'wiki') colliders.push(
    ...[3.5, 4.6].map(x => ({ kind: 'box' as const, x, z: -2.5, width: .84, depth: .85 })),
    { kind: 'circle', x: 3.4, z: .8, radius: .55 },
  );
  else colliders.push(
    { kind: 'box', x: 4.335, z: -2.4, width: 1.69, depth: .76 },
    { kind: 'box', x: 3.35, z: .95, width: 2, depth: .8 },
  );
  return { colliders, contains: p => Math.abs(p.x) < 5.3 && p.z > -4.05 && p.z < 4.15 };
}
