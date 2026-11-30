import * as THREE from 'three';
import { createJetExhaust } from './JetExhaust';

// Original AV-style utility shuttle: armored cabin, swept wing roots and paired
// vectoring turbine nacelles. +Z is forward. There are no automobile components.
export function createHoverShip(parent: THREE.Group) {
  const ship = new THREE.Group();
  ship.name = 'EN-04 aerial shuttle';
  parent.add(ship);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const cyan = '#68f9f0',
    amber = '#ffc86d',
    coral = '#ff5b99';
  function material(color: string, lit = false) {
    const key = color + lit;
    if (!materials.has(key))
      materials.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          metalness: lit ? 0.1 : 0.4,
          roughness: lit ? 0.35 : 0.53,
          emissive: lit ? color : '#000000',
          emissiveIntensity: lit ? 1.5 : 0,
        }),
      );
    return materials.get(key)!;
  }
  function part(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    color: string,
    p: number[],
    s = [1, 1, 1],
    lit = false,
  ) {
    const mesh = new THREE.Mesh(geometry, material(color, lit));
    mesh.position.set(p[0], p[1], p[2]);
    mesh.scale.set(s[0], s[1], s[2]);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function box(parent: THREE.Object3D, color: string, p: number[], s: number[], lit = false) {
    return part(parent, cube, color, p, s, lit);
  }
  function hull(
    parent: THREE.Object3D,
    sections: { z: number; width: number; low: number; high: number; roof: number }[],
    color: string,
  ) {
    const positions: number[] = [],
      indices: number[] = [];
    for (const s of sections)
      positions.push(
        -s.width * 0.75,
        s.low,
        s.z,
        s.width * 0.75,
        s.low,
        s.z,
        s.width,
        s.low + 0.13,
        s.z,
        s.width,
        s.high - 0.13,
        s.z,
        s.roof,
        s.high,
        s.z,
        -s.roof,
        s.high,
        s.z,
        -s.width,
        s.high - 0.13,
        s.z,
        -s.width,
        s.low + 0.13,
        s.z,
      );
    for (let r = 0; r < sections.length - 1; r++)
      for (let e = 0; e < 8; e++) {
        const a = r * 8 + e,
          b = r * 8 + ((e + 1) % 8);
        indices.push(a, b, a + 8, b, b + 8, a + 8);
      }
    for (let i = 1; i < 7; i++) {
      indices.push(0, i + 1, i);
      const end = (sections.length - 1) * 8;
      indices.push(end, end + i, end + i + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const object = part(parent, geometry, color, [0, 0, 0]);
    (object.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    return object;
  }
  hull(
    ship,
    [
      { z: -1.5, width: 0.47, low: -0.27, high: 0.52, roof: 0.36 },
      { z: -0.8, width: 0.7, low: -0.3, high: 0.78, roof: 0.48 },
      { z: 0.58, width: 0.61, low: -0.27, high: 0.7, roof: 0.42 },
      { z: 1.44, width: 0.43, low: -0.09, high: 0.43, roof: 0.3 },
      { z: 1.76, width: 0.29, low: 0.03, high: 0.25, roof: 0.22 },
    ],
    '#61778d',
  );
  hull(
    ship,
    [
      { z: -1.54, width: 0.4, low: -0.38, high: -0.15, roof: 0.36 },
      { z: 0.6, width: 0.5, low: -0.4, high: -0.16, roof: 0.43 },
      { z: 1.63, width: 0.24, low: -0.17, high: 0.06, roof: 0.21 },
    ],
    '#26394d',
  );
  // Cockpit glazing is inset into the prow, divided by a central armored mullion.
  const cockpit = hull(
    ship,
    [
      { z: 0.4, width: 0.46, low: 0.4, high: 0.735, roof: 0.36 },
      { z: 0.78, width: 0.44, low: 0.37, high: 0.65, roof: 0.33 },
      { z: 1.43, width: 0.32, low: 0.26, high: 0.43, roof: 0.25 },
    ],
    '#0b3044',
  );
  (cockpit.material as THREE.MeshStandardMaterial).roughness = 0.2;
  for (const side of [-1, 1]) {
    const frame = box(ship, '#a3b2bf', [side * 0.33, 0.54, 0.97], [0.036, 0.035, 0.89]);
    frame.rotation.x = 0.4;
    box(ship, cyan, [side * 0.295, 0.236, 1.625], [0.17, 0.032, 0.035], true);
    box(ship, '#2e4155', [side * 0.637, 0.25, -0.13], [0.055, 0.51, 0.97]);
    box(ship, '#8496a6', [side * 0.669, 0.25, -0.13], [0.017, 0.41, 0.86]);
    box(ship, '#192c40', [side * 0.681, 0.34, -0.22], [0.012, 0.22, 0.4]);
    box(ship, amber, [side * 0.693, 0.12, -0.19], [0.012, 0.02, 0.45], true);
    for (let i = 0; i < 4; i++) {
      const rib = box(ship, '#32495d', [side * 0.68, 0.19, -0.53 + i * 0.26], [0.04, 0.5, 0.035]);
      rib.rotation.z = side * -0.13;
    }
    box(ship, '#193246', [side * 0.57, -0.16, 0.34], [0.06, 0.12, 0.65]);
    box(ship, cyan, [side * 0.585, -0.2, 0.35], [0.03, 0.02, 0.44], true);
    // Swept, thick wing roots carry the engines rather than looking like wheels.
    const wing = box(ship, '#354a61', [side * 0.95, 0.04, -0.3], [0.8, 0.14, 0.68]);
    wing.rotation.y = side * -0.22;
    wing.rotation.z = side * -0.12;
    const wingLight = box(ship, amber, [side * 1.08, 0.11, -0.15], [0.48, 0.015, 0.028], true);
    wingLight.rotation.y = side * -0.22;
    const fin = box(ship, '#5b7188', [side * 0.47, 0.77, -1.23], [0.045, 0.65, 0.55]);
    fin.rotation.z = side * -0.25;
    fin.rotation.x = -0.35;
    box(ship, coral, [side * 0.47, 0.99, -1.39], [0.035, 0.13, 0.035], true);
  }
  const centerFrame = box(ship, '#748ba2', [0, 0.535, 1.025], [0.035, 0.038, 0.91]);
  centerFrame.rotation.x = 0.4;
  box(ship, '#31475d', [0, 0.78, -0.17], [0.6, 0.075, 1.03]);
  for (let i = 0; i < 7; i++)
    box(ship, '#142a3b', [0, 0.82, -0.58 + i * 0.11], [0.43, 0.035, 0.045]);
  box(ship, '#96a6ae', [0, 0.56, -1.51], [0.66, 0.045, 0.05]);
  box(ship, coral, [0, 0.23, -1.55], [0.65, 0.035, 0.025], true);
  box(ship, '#1d2c40', [0, 0.06, 1.76], [0.28, 0.1, 0.06]);
  part(ship, new THREE.SphereGeometry(0.07, 12, 8), cyan, [0, 0.085, 1.805], [1, 0.55, 0.35], true);
  // Two large vectoring engines, with deep intakes, turbine vanes and exhaust cores.
  const nacelles: THREE.Group[] = [],
    exhausts: ReturnType<typeof createJetExhaust>[] = [];
  for (const side of [-1, 1]) {
    const engine = new THREE.Group();
    engine.position.set(side * 1.19, -0.02, -0.34);
    ship.add(engine);
    nacelles.push(engine);
    part(engine, new THREE.CylinderGeometry(0.27, 0.31, 0.92, 12), '#4f6278', [0, 0, 0]);
    part(engine, new THREE.CylinderGeometry(0.3, 0.3, 0.07, 12), '#273c51', [0, 0.47, 0]);
    part(engine, new THREE.CylinderGeometry(0.25, 0.25, 0.018, 16), '#081c2d', [0, 0.512, 0]);
    part(engine, new THREE.CylinderGeometry(0.075, 0.075, 0.025, 10), '#718da2', [0, 0.53, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const vane = box(
        engine,
        '#3b5870',
        [Math.cos(a) * 0.155, 0.528, Math.sin(a) * 0.155],
        [0.15, 0.017, 0.045],
      );
      vane.rotation.y = -a + 0.4;
    }
    for (const y of [-0.32, 0.25]) {
      const collar = part(
        engine,
        new THREE.TorusGeometry(0.285, 0.027, 6, 32),
        y < 0 ? cyan : '#9caab4',
        [0, y, 0],
        [1, 1, 1],
        y < 0,
      );
      collar.rotation.x = Math.PI / 2;
    }
    for (const x of [-0.21, 0.21]) box(engine, '#233a51', [x, 0, 0.19], [0.055, 0.66, 0.065]);
    part(engine, new THREE.CylinderGeometry(0.2, 0.24, 0.13, 16), '#162d42', [0, -0.5, 0]);
    part(
      engine,
      new THREE.CylinderGeometry(0.16, 0.16, 0.028, 16),
      cyan,
      [0, -0.576, 0],
      [1, 1, 1],
      true,
    );
    exhausts.push(createJetExhaust(engine, side < 0 ? 0 : 2.7));
  }
  // A compact keel thruster stabilizes the cabin, independent of the main engines.
  part(ship, new THREE.CylinderGeometry(0.14, 0.14, 0.09, 12), '#20364c', [0, -0.37, 0.55]);
  const keel = part(
    ship,
    new THREE.TorusGeometry(0.11, 0.023, 6, 24),
    cyan,
    [0, -0.43, 0.55],
    [1, 1, 1],
    true,
  );
  keel.rotation.x = Math.PI / 2;
  // Hull designation and diagonal maintenance markings, drawn on original plates.
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#263b50';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#d4dde4';
  ctx.font = '700 61px monospace';
  ctx.fillText('EN / 04', 30, 82);
  ctx.fillStyle = '#ffc86d';
  ctx.font = '20px monospace';
  ctx.fillText('AERIAL TRANSIT', 32, 125);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.245),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    plate.position.set(side * 0.706, 0.32, -0.8);
    plate.rotation.y = (side * Math.PI) / 2;
    ship.add(plate);
  }
  ship.scale.setScalar(0.88);
  return {
    ship,
    update(time: number, reduced: boolean) {
      const a = reduced ? -0.25 : time * 0.00011;
      ship.position.set(
        reduced ? 8 : Math.cos(a) * 10.7,
        reduced ? 4.05 : 4.0 + Math.sin(time * 0.00045) * 0.18,
        reduced ? -3 : Math.sin(a) * 8.4 - 3,
      );
      ship.rotation.set(
        reduced ? 0 : Math.sin(time * 0.0005) * 0.018,
        reduced ? -Math.PI / 3 : Math.atan2(-10.7 * Math.sin(a), 8.4 * Math.cos(a)),
        reduced ? 0 : -0.075 + Math.sin(time * 0.00035) * 0.012,
      );
      nacelles.forEach((engine, i) => {
        engine.rotation.x = reduced ? 0.64 : 0.64 + Math.sin(time * 0.00055 + i) * 0.06;
      });
      exhausts.forEach((exhaust) => exhaust.update(time, reduced));
    },
  };
}
