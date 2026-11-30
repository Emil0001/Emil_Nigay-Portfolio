import * as THREE from 'three';
import { createHoverShip } from './HoverShip';
import { createCyberBuildings } from './CyberBuildings';
import {
  bridge,
  streetLamps,
  serviceUnits,
  outerLamps,
  signalPosts,
  districtSize,
  sparkPositions,
} from './world-layout';
import { surfaceHeight } from './navigation';

// Authored geometry for an original floating city. Prop positions share the existing
// collision map: lamps replace trunks, service units replace shrubs and market crates.
export function createCyberDistrict(scene: THREE.Scene, signAnisotropy: number) {
  const world = new THREE.Group();
  scene.add(world);
  const scenery = new THREE.Group();
  scene.add(scenery);
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cylinders = new THREE.CylinderGeometry(1, 1, 1, 12);
  const orb = new THREE.IcosahedronGeometry(1, 1);
  const cyan = '#51f6ef',
    violet = '#b77bff',
    pink = '#ff49a9',
    yellow = '#e9fc7a';
  let seed = 2049;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  function material(color: string, lit = false) {
    const key = color + lit;
    if (!materials.has(key))
      materials.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          roughness: lit ? 0.3 : 0.58,
          metalness: lit ? 0.15 : 0.48,
          emissive: lit ? color : '#000000',
          emissiveIntensity: lit ? 1.65 : 0,
        }),
      );
    return materials.get(key)!;
  }
  function shape(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    color: string,
    p: number[],
    s = [1, 1, 1],
    lit = false,
  ) {
    const object = new THREE.Mesh(geometry, material(color, lit));
    object.position.set(p[0], p[1], p[2]);
    object.scale.set(s[0], s[1], s[2]);
    object.castShadow = !lit;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(parent: THREE.Object3D, color: string, p: number[], s: number[], lit = false) {
    return shape(parent, cube, color, p, s, lit);
  }
  function cylinder(
    parent: THREE.Object3D,
    color: string,
    p: number[],
    radius: number,
    height: number,
    lit = false,
  ) {
    return shape(parent, cylinders, color, p, [radius, height, radius], lit);
  }
  function ring(parent: THREE.Object3D, color: string, p: number[], radius: number, tube = 0.025) {
    const object = shape(
      parent,
      new THREE.TorusGeometry(radius, tube, 6, 64),
      color,
      p,
      [1, 1, 1],
      true,
    );
    object.rotation.x = Math.PI / 2;
    return object;
  }
  function sign(
    parent: THREE.Object3D,
    text: string,
    color: string,
    p: number[],
    w: number,
    h: number,
    rotate = 0,
  ) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#10192b';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.strokeRect(6, 6, 1012, 244);
    ctx.fillStyle = color;
    ctx.font = '700 104px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 135, 920);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = signAnisotropy;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    panel.position.set(p[0], p[1], p[2]);
    panel.rotation.y = rotate;
    parent.add(panel);
    return panel;
  }
  function facade(
    parent: THREE.Object3D,
    w: number,
    d: number,
    h: number,
    color: string,
    rows: number,
    cols: number,
    lit = true,
  ) {
    const items: { x: number; y: number; z: number; sx: number; sy: number; side: boolean }[] = [];
    for (const side of [false, true])
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          if (!side && r < 2 && c === Math.floor(cols / 2)) continue;
          items.push({
            x: side ? w / 2 + 0.01 : (((c - (cols - 1) / 2) * w) / cols) * 0.83,
            y: 0.6 + (r * (h - 0.9)) / rows,
            z: side ? (((c - (cols - 1) / 2) * d) / cols) * 0.8 : d / 2 + 0.013,
            sx: (w / cols) * 0.5,
            sy: ((h - 0.9) / rows) * 0.48,
            side,
          });
        }
    const windows = new THREE.InstancedMesh(cube, material(color, lit), items.length);
    const dummy = new THREE.Object3D();
    items.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.set(p.side ? 0.025 : p.sx, p.sy, p.side ? p.sx : 0.025);
      dummy.updateMatrix();
      windows.setMatrixAt(i, dummy.matrix);
      windows.setColorAt(i, new THREE.Color(i % 5 === 0 ? '#233c50' : color));
    });
    parent.add(windows);
  }
  // A beveled basalt-and-metal platform, lit along its suspended mechanical edge.
  const platform = (radius: number, height: number, y: number, color: string) => {
    const object = cylinder(world, color, [0, y, 0], radius, height);
    object.scale.z *= 0.9;
    return object;
  };
  platform(districtSize.radius - 0.45, 0.8, -0.75, '#0e1427');
  platform(districtSize.radius, 0.35, -0.36, '#2a344a');
  const ground = platform(districtSize.radius, 0.14, -0.07, '#182138');
  for (const y of [-0.18, -0.55])
    ring(world, y === -0.18 ? cyan : violet, [0, y, 0], districtSize.radius, 0.032).scale.z = 0.9;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2,
      x = Math.cos(a) * 8.22,
      z = Math.sin(a) * 7.4;
    const panel = box(world, '#39435d', [x, -0.45, z], [0.22, 0.52, 0.45]);
    panel.rotation.y = -a;
    const marker = box(
      world,
      i % 4 ? cyan : pink,
      [x * 1.016, -0.4, z * 1.016],
      [0.025, 0.24, 0.25],
      true,
    );
    marker.rotation.y = -a;
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.ShadowMaterial({ opacity: 0.18 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -3.8;
  shadow.receiveShadow = true;
  scene.add(shadow);
  // Pavement panels and lit routes make the navigable space easy to read.
  const tiles = new THREE.InstancedMesh(cube, material('#263249'), 300);
  const tileDummy = new THREE.Object3D();
  let tileCount = 0;
  for (let x = -8; x <= 8; x++)
    for (let z = -7; z <= 7; z++)
      if ((x / 8.3) ** 2 + (z / 7.2) ** 2 < 1) {
        tileDummy.position.set(x, 0.007, z);
        tileDummy.scale.set(0.94, 0.015, 0.94);
        tileDummy.updateMatrix();
        tiles.setMatrixAt(tileCount++, tileDummy.matrix);
      }
  tiles.count = tileCount;
  tiles.receiveShadow = true;
  world.add(tiles);
  const routes = [
    [
      [-5.5, 2.4],
      [-3.1, 1.5],
      [-1.1, 0.65],
      [0.2, -0.15],
      [1.8, -1.6],
      [3, -3.7],
    ],
    [
      [-4.5, -1.3],
      [-2.2, -0.65],
      [-0.4, 0.4],
      [1.5, 0.65],
      [4.2, 0.4],
      [5.9, 0.8],
    ],
    [
      [-6, 2],
      [-5.5, 4.2],
      [-2.8, 5.25],
      [0, 5.65],
      [3.5, 5],
      [5.8, 3],
      [6.3, 0],
      [5, -3.5],
      [2.6, -5.2],
      [-1, -5.8],
      [-4.6, -4.9],
    ],
  ];
  for (const [i, points] of routes.entries()) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([x, z]) => new THREE.Vector3(x, 0.026, z)),
    );
    shape(
      world,
      new THREE.TubeGeometry(curve, 100, 0.014, 4, false),
      i === 2 ? violet : cyan,
      [0, 0, 0],
      [1, 1, 1],
      true,
    );
    for (let j = 0; j < 36; j++) {
      const p = curve.getPoint(j / 35);
      box(world, '#526480', [p.x, 0.029, p.z], [0.13, 0.01, 0.07]);
    }
  }
  cylinder(world, '#0c1329', [0, 0.025, 0.2], 0.95, 0.035);
  ring(world, cyan, [0, 0.05, 0.2], 0.85);
  ring(world, violet, [0, 0.055, 0.2], 0.64, 0.018);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = box(
      world,
      cyan,
      [Math.cos(a) * 0.76, 0.057, 0.2 + Math.sin(a) * 0.76],
      [0.1, 0.01, 0.03],
      true,
    );
    spoke.rotation.y = -a;
  }
  const createBuilding = (id: string, x: number, z: number) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.userData.project = id;
    world.add(group);
    return group;
  };
  const architecture = createCyberBuildings(world, signAnisotropy);
  const { rinae, fine, wiki, glotr } = architecture;
  // Ground props continue to match the existing navigation footprints.
  box(world, '#28354c', [0.15, 0.8, -2.7], [0.13, 1.6, 0.13]);
  box(world, '#ffac70', [0.15, 1.55, -2.7], [0.2, 0.05, 0.2], true);
  box(world, '#394157', [-3.43, 0.26, 5.35], [0.62, 0.5, 0.43]);
  box(world, yellow, [-3.43, 0.48, 5.58], [0.4, 0.035, 0.025], true);
  // Street lamps, utility columns, vents, and holographic junction markers.
  for (const [i, t] of [...streetLamps, ...outerLamps].entries()) {
    cylinder(world, '#405068', [t.x, 0.75 * t.scale, t.z], 0.075, 1.5 * t.scale);
    box(world, '#243349', [t.x, 1.65 * t.scale, t.z], [0.45 * t.scale, 0.25, 0.22]);
    box(
      world,
      i % 3 ? cyan : pink,
      [t.x, 1.53 * t.scale, t.z + 0.015],
      [0.37 * t.scale, 0.035, 0.19],
      true,
    );
    cylinder(world, '#4a566e', [t.x, 0.1, t.z], 0.19 * t.scale, 0.2);
  }
  for (const [i, p] of signalPosts.entries()) {
    cylinder(world, '#3a4860', [p.x, 0.47, p.z], 0.11, 0.94);
    ring(world, i % 2 ? pink : cyan, [p.x, 0.96, p.z], 0.17, 0.026);
  }
  serviceUnits.forEach(([x, z, r]) => {
    cylinder(world, '#35425a', [x, r * 0.32, z], r * 0.7, r * 0.65);
    ring(world, violet, [x, r * 0.66, z], r * 0.65, 0.014);
  });
  box(world, '#2c3951', [2.65, 0.25, 2.65], [0.98, 0.5, 0.45]).rotation.y = -0.5;
  box(world, cyan, [2.65, 0.52, 2.65], [0.85, 0.02, 0.4], true);
  for (let i = 0; i < 7; i++) {
    const x = -1.85 + i * 0.44;
    box(world, '#43526a', [x, 0.27, -5.03], [0.065, 0.49, 0.065]);
    if (i < 6) box(world, violet, [x + 0.22, 0.35, -5.03], [0.44, 0.025, 0.035], true);
  }
  const mailbox = createBuilding('contact', -1.45, 1.78);
  cylinder(mailbox, '#3d4c61', [0, 0.44, 0], 0.06, 0.88);
  box(mailbox, '#222b42', [0, 0.92, 0], [0.4, 0.46, 0.25]);
  sign(mailbox, '@', pink, [0, 0.94, 0.135], 0.35, 0.35);
  const signpost = createBuilding('about', 0.8, -0.85);
  cylinder(signpost, '#3d4c61', [0, 0.56, 0], 0.06, 1.12);
  sign(signpost, 'EMIL', cyan, [0, 0.95, 0.05], 0.76, 0.25);
  // A coolant basin and industrial catwalk retain the previous water/bridge footprint.
  const bank = cylinder(world, '#37445b', [0.9, 0.035, 3.05], 1.2, 0.05);
  bank.scale.x *= 1.15;
  bank.scale.z *= 0.77;
  const basin = cylinder(world, '#086475', [0.9, 0.065, 3.05], 1.05, 0.04);
  basin.scale.x *= 1.15;
  basin.scale.z *= 0.77;
  ring(world, cyan, [0.9, 0.093, 3.05], 1.05, 0.018).scale.set(1.15, 0.77, 1);
  const walkSurfaces: THREE.Object3D[] = [ground];
  for (let i = 0; i < 17; i++) {
    const z = bridge.startZ + (i / 16) * (bridge.endZ - bridge.startZ);
    walkSurfaces.push(
      box(
        world,
        '#556177',
        [bridge.x, surfaceHeight({ x: bridge.x, z }) - 0.04, z],
        [bridge.width, 0.08, 0.15],
      ),
    );
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const z = bridge.startZ + (i / 16) * (bridge.endZ - bridge.startZ),
        x = bridge.x + side * bridge.railOffset;
      box(world, cyan, [x, surfaceHeight({ x: bridge.x, z }) + 0.35, z], [0.04, 0.035, 0.17], true);
      if (i % 4 === 0)
        box(world, '#435169', [x, surfaceHeight({ x: bridge.x, z }) + 0.17, z], [0.04, 0.4, 0.04]);
    }
  // Depth layers of skyline silhouettes sit outside the playable district.
  for (let i = 0; i < 27; i++) {
    const a = Math.PI + (i / 26) * Math.PI,
      radius = 16 + random() * 10;
    const x = Math.cos(a) * radius,
      z = Math.sin(a) * radius - 6,
      height = 2.5 + random() * 5;
    const tower = new THREE.Group();
    tower.position.set(x, -3.4, z);
    scenery.add(tower);
    box(tower, '#26344c', [0, height / 2, 0], [1.2 + random(), height, 1.3]);
    facade(
      tower,
      1.3,
      1.3,
      height,
      i % 4 ? '#3a7798' : '#8c417a',
      Math.floor(height * 1.5),
      3,
      false,
    );
    if (i % 3 === 0) {
      box(tower, '#485a7a', [0, height + 0.6, 0], [0.04, 1.2, 0.04]);
      shape(tower, orb, pink, [0, height + 1.2, 0], [0.05, 0.05, 0.05], true);
    }
  }
  const hoverShip = createHoverShip(scenery);
  // Soft dust, authored as one instanced draw call, rather than a rain overlay.
  const dust = new THREE.InstancedMesh(orb, material('#7492bb', true), 70);
  const dustDummy = new THREE.Object3D();
  for (let i = 0; i < 70; i++) {
    dustDummy.position.set((random() - 0.5) * 35, random() * 7 + 1, (random() - 0.5) * 28);
    dustDummy.scale.setScalar(0.006 + random() * 0.013);
    dustDummy.updateMatrix();
    dust.setMatrixAt(i, dustDummy.matrix);
  }
  scenery.add(dust);
  const sparks = sparkPositions.map(({ x, z }, i) => {
    const object = shape(
      world,
      new THREE.OctahedronGeometry(0.16),
      yellow,
      [x, 0.6, z],
      [1, 1, 1],
      true,
    );
    object.userData.spark = i;
    const halo = ring(world, yellow, [x, 0.04, z], 0.23, 0.014);
    return { object, halo, collected: false, x, z };
  });
  return {
    world,
    scenery,
    ground,
    shadow,
    walkSurfaces,
    rinae,
    fine,
    wiki,
    glotr,
    mailbox,
    signpost,
    sparks,
    update(time: number, reduced: boolean) {
      hoverShip.update(time, reduced);
      architecture.update(time, reduced);
    },
  };
}
