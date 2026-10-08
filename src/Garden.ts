import * as THREE from 'three';
import { gardenTrees, gardenLanterns } from './world-layout';
import { walkable } from './navigation';

type Item = { p: number[]; s: number[]; color: string; rx?: number; ry?: number; rz?: number };

// Original procedural assets, batched so the garden's detail adds few draw calls.
export function createGarden(world: THREE.Group, pavilion: THREE.Group) {
  let seed = 2718;
  const random = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const material = (color: string) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .88 }));
    return materials.get(color)!;
  };
  function object(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, p: number[], s = [1, 1, 1]) {
    const mesh = new THREE.Mesh(geometry, material(color)); mesh.position.set(p[0], p[1], p[2]); mesh.scale.set(s[0], s[1], s[2]);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const orb = new THREE.IcosahedronGeometry(1, 1);
  function box(parent: THREE.Object3D, color: string, p: number[], s: number[]) { return object(parent, cube, color, p, s); }
  function batch(parent: THREE.Object3D, geometry: THREE.BufferGeometry, items: Item[], castShadow = true) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: .92 }), items.length);
    const dummy = new THREE.Object3D();
    items.forEach((item, i) => {
      dummy.position.set(item.p[0], item.p[1], item.p[2]); dummy.scale.set(item.s[0], item.s[1], item.s[2]); dummy.rotation.set(item.rx ?? 0, item.ry ?? 0, item.rz ?? 0); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(item.color));
    });
    mesh.castShadow = castShadow; mesh.receiveShadow = true; mesh.computeBoundingSphere(); parent.add(mesh); return mesh;
  }
  function branch(parent: THREE.Object3D, a: number[], b: number[], radius: number) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start);
    const twig = object(parent, new THREE.CylinderGeometry(radius * .6, radius, direction.length(), 7), '#785e68', start.add(end).multiplyScalar(.5).toArray());
    twig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  }
  function sign(parent: THREE.Object3D, words: string, p: number[], width: number, height: number, ink = '#554566') {
    const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const draw = (text: string) => { ctx.fillStyle = '#fff0d4'; ctx.fillRect(0, 0, 768, 256); ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '600 110px sans-serif'; ctx.fillText(text, 384, 136, 710); };
    draw(words);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture })); mesh.position.set(p[0], p[1], p[2]); parent.add(mesh);
    return (text: string) => { draw(text); texture.needsUpdate = true; };
  }

  // Curved ceramic roof tiles. Each segment follows a swept eave profile.
  const roofVertices: number[] = [], roofIndices: number[] = [];
  for (let i = 0; i <= 32; i++) {
    const z = (i / 32 * 2 - 1) * 1.48, t = Math.abs(z) / 1.42;
    for (const x of [-1.82, 1.82]) roofVertices.push(x, 2.805 - .88 * t + .28 * t ** 5, z);
    if (i < 32) { const j = i * 2; roofIndices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
  }
  const roofGeometry = new THREE.BufferGeometry(); roofGeometry.setAttribute('position', new THREE.Float32BufferAttribute(roofVertices, 3)); roofGeometry.setIndex(roofIndices); roofGeometry.computeVertexNormals();
  const roofBase = object(pavilion, roofGeometry, '#746086', [0, 0, 0]); (roofBase.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  box(pavilion, '#f1e3cc', [0, 2.04, 0], [2.4, .36, 1.9]);
  for (const x of [-1.2, 1.2]) {
    const gable = new THREE.BufferGeometry(); gable.setAttribute('position', new THREE.Float32BufferAttribute([x, 2.2, -1.13, x, 2.78, 0, x, 2.2, 1.13], 3)); gable.computeVertexNormals();
    const panel = object(pavilion, gable, '#eedec7', [0, 0, 0]); (panel.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  }
  box(pavilion, '#8a6471', [0, 2.17, 1.02], [2.53, .11, .12]);
  const tiles: Item[] = [];
  for (const side of [-1, 1]) for (let row = 0; row < 8; row++) for (let col = 0; col < 17; col++) {
    const t = (row + .5) / 8, z = side * t * 1.42;
    const y = 2.83 - .88 * t + .28 * t ** 5;
    tiles.push({ p: [-1.7 + col * .2125, y, z], s: [.205, .085, .24], color: ['#725e9c', '#826aa9', '#66568e', '#9278b6'][(col + row * 3) % 4], rx: side * Math.atan((.88 - 1.4 * t ** 4) / 1.42) });
  }
  batch(pavilion, new THREE.CylinderGeometry(.5, .5, 1, 8).rotateX(Math.PI / 2), tiles);
  for (const side of [-1, 1]) {
    const points = Array.from({ length: 21 }, (_, i) => { const t = i / 20; return new THREE.Vector3(side * 1.82, 2.83 - .88 * t + .28 * t ** 5, t * 1.45); });
    for (const signZ of [-1, 1]) object(pavilion, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p.x, p.y, p.z * signZ))), 20, .065, 6, false), '#c4a2cc', [0, 0, 0]);
  }
  box(pavilion, '#665480', [0, 2.87, 0], [3.65, .13, .18]);
  for (const x of [-1.82, 1.82]) object(pavilion, orb, '#c7a4cd', [x, 2.91, 0], [.14, .14, .14]);
  for (const x of [-1.14, 1.14]) box(pavilion, '#8a6471', [x, 1.15, 1.02], [.09, 1.65, .09]);
  for (const y of [.51, 1.61]) box(pavilion, '#966c79', [0, y, 1.03], [2.35, .08, .06]);
  for (const x of [-.78, .78]) for (let i = -1; i <= 1; i++) {
    box(pavilion, '#94717c', [x + i * .095, 1.23, 1.088], [.018, .56, .025]);
    box(pavilion, '#94717c', [x, 1.23 + i * .14, 1.09], [.32, .018, .025]);
  }
  const planters: Item[] = [];
  for (const x of [-.83, .83]) {
    box(pavilion, '#b58375', [x, .79, 1.18], [.55, .17, .25]);
    for (let i = 0; i < 14; i++) planters.push({ p: [x + (random() - .5) * .5, .91 + random() * .1, 1.18 + (random() - .5) * .2], s: [.07, .07, .07], color: ['#e797b9', '#ffc4ce', '#b5c786'][i % 3] });
  }
  batch(pavilion, orb, planters);
  // Carved garden gate and warm paper lanterns frame the Rinae entrance.
  for (const x of [-4.25, -2.35]) {
    box(world, '#806371', [x, .9, .75], [.13, 1.8, .13]);
    box(world, '#bd9a9e', [x, .17, .75], [.25, .32, .25]);
  }
  box(world, '#806371', [-3.3, 1.79, .75], [2.28, .15, .18]);
  box(world, '#a9859f', [-3.3, 1.93, .75], [2.5, .1, .32]);
  box(world, '#fff0d4', [-3.3, 1.66, .86], [.82, .28, .06]);
  sign(world, 'RINAE', [-3.3, 1.66, .895], .76, .23);
  const lanternMaterial = new THREE.MeshStandardMaterial({ color: '#ffd7a0', emissive: '#ffac52', emissiveIntensity: .45, roughness: .7 });
  for (const [i, p] of gardenLanterns.entries()) {
    const y = i < 2 ? 1.37 : 1.02;
    if (i >= 2) box(world, '#7c6669', [p.x, .48, p.z], [.08, .94, .08]);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.19, 12, 10), lanternMaterial); lamp.scale.set(1, 1.25, 1); lamp.position.set(p.x, y, p.z + (i < 2 ? .2 : 0)); world.add(lamp);
    for (const dy of [-.22, .22]) box(world, '#795c65', [lamp.position.x, y + dy, lamp.position.z], [.23, .045, .23]);
    for (let r = 0; r < 5; r++) object(world, new THREE.TorusGeometry(.183 * Math.sin((r + 1) / 6 * Math.PI), .008, 3, 12).rotateX(Math.PI / 2), '#ba7e69', [lamp.position.x, y - .2 + r * .1, lamp.position.z]);
  }

  const blossoms: Item[] = [];
  for (const [index, t] of gardenTrees.entries()) {
    const tree = new THREE.Group(); tree.position.set(t.x, 0, t.z); tree.scale.setScalar(t.scale); world.add(tree);
    branch(tree, [0, 0, 0], [.08, 1.7, 0], .13);
    for (let b = 0; b < 5; b++) {
      const angle = b * 2.4, bx = Math.cos(angle) * .65, bz = Math.sin(angle) * .65, by = 1.6 + random() * .65;
      branch(tree, [.03, .9, 0], [bx, by, bz], .07);
      for (let i = 0; i < 13; i++) {
        const dx = (random() - .5) * .8, dz = (random() - .5) * .8;
        const size = .19 + random() * .2;
        blossoms.push({ p: [t.x + (bx + dx) * t.scale, (by + random() * .5) * t.scale, t.z + (bz + dz) * t.scale], s: [size * 1.4 * t.scale, size * t.scale, size * 1.25 * t.scale], color: (index < 5 ? ['#da85ad', '#f3afc5', '#ffd0cf', '#c974a3'] : ['#9db76c', '#c3ce85', '#80a76d', '#b7c777'])[i % 4] });
      }
    }
  }
  batch(world, orb, blossoms);

  // Grassy borders stay clear of buildings, water, and the walking paths.
  const trails = [
    [[-5.5, 2.4], [-3.1, 1.5], [-1.1, .65], [.2, -.15], [1.8, -1.6], [3, -3.7]],
    [[-4.5, -1.3], [-2.2, -.65], [-.4, .4], [1.5, .65], [4.2, .4], [5.9, .8]],
    [[.1, .2], [.27, 1.5], [.27, 4.35], [1.8, 5]],
    [[-3.3, -.1], [-3.3, .8], [-4.7, 1.3], [-6.05, 1.25], [-6, -1.5], [-5.5, -3.7], [-3.5, -4.4]],
    [[-6, 2], [-5.5, 4.2], [-2.8, 5.25], [0, 5.65], [3.5, 5], [5.8, 3], [6.3, 0], [5, -3.5], [2.6, -5.2], [-1, -5.8], [-4.6, -4.9]],
    [[-3.8, 1.55], [-4.1, 3.4], [-3.7, 4.9], [-2.4, 5.2]],
  ].map(points => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, .035, z))));
  const trailSamples = trails.flatMap(curve => curve.getPoints(110));
  const nearTrail = (x: number, z: number) => trailSamples.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < .36);
  const blades: Item[] = [], flowers: Item[] = [], stones: Item[] = [], fallen: Item[] = [];
  for (let i = 0; i < 10500; i++) {
    const x = (random() - .5) * 16.2, z = (random() - .5) * 14.4;
    if (!walkable({ x, z }) || nearTrail(x, z) || Math.hypot(x, z - .2) < 1.2) continue;
    const outer = (x / 6.5) ** 2 + (z / 5.9) ** 2 > 1;
    if (!outer && random() > .27) continue;
    const h = .12 + random() * (outer ? .3 : .12);
    blades.push({ p: [x, h / 2 - .005, z], s: [.035 + random() * .07, h, .04], color: ['#879f57', '#9fb567', '#b5c67d', '#718f57'][i % 4], ry: random() * 6.28, rz: (random() - .5) * .35 });
    if (i % 11 === 0) flowers.push({ p: [x, h + .025, z], s: [.055, .028, .055], color: ['#fff0cb', '#f5b3b9', '#c7a3d2'][i % 3] });
  }
  const grass = batch(world, new THREE.ConeGeometry(.5, 1, 3), blades, false);
  const wind = { value: 0 };
  const grassMaterial = grass.material as THREE.MeshStandardMaterial;
  grassMaterial.onBeforeCompile = shader => {
    shader.uniforms.uGardenTime = wind;
    shader.vertexShader = 'uniform float uGardenTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uGardenTime + instanceMatrix[3].x * 1.5 + instanceMatrix[3].z) * (position.y + 0.5) * 0.22;');
  };
  batch(world, orb, flowers, false);
  for (const curve of trails) for (let i = 0; i < 95; i++) {
    const p = curve.getPoint(i / 94), tangent = curve.getTangent(i / 94);
    if (!walkable(p) || (p.z > 1.8 && p.z < 4.3 && Math.abs(p.x - .27) < .6)) continue;
    for (const side of [-1, 1]) stones.push({ p: [p.x + tangent.z * side * .37, .032, p.z - tangent.x * side * .37], s: [.13, .065, .15], color: ['#d5c6a2', '#e9d9b9', '#c5bc98'][i % 3], ry: i * .8 });
  }
  // Larger flagstones lead through the flowering garden.
  for (let i = 0; i < 38; i++) {
    const p = trails[3].getPoint(i / 37), tangent = trails[3].getTangent(i / 37);
    if (!walkable(p)) continue;
    stones.push({ p: [p.x, .037, p.z], s: [.43, .045, .25], color: i % 2 ? '#e0cbb6' : '#f0dec3', ry: Math.atan2(tangent.x, tangent.z) });
  }
  batch(world, new THREE.DodecahedronGeometry(.5, 0), stones);
  for (let i = 0; i < 190; i++) {
    const t = gardenTrees[i % 5], angle = random() * 6.28, radius = random() * 1.5;
    fallen.push({ p: [t.x + Math.cos(angle) * radius, .042, t.z + Math.sin(angle) * radius], s: [.055, .009, .085], color: i % 2 ? '#efb0c1' : '#f9d4ce', ry: angle });
  }
  batch(world, orb, fallen, false);

  const flutter: Item[] = Array.from({ length: 28 }, (_, i) => ({ p: [-6.2 + random() * 2, .5 + random() * 2.3, -3 + random() * 4], s: [.045, .015, .08], color: i % 2 ? '#ffced7' : '#f1aac7' }));
  const petals = batch(world, orb, flutter, false);
  const dummy = new THREE.Object3D();
  return {
    update(time: number, reduced: boolean, night: boolean) {
      wind.value = reduced ? 0 : time * .0012;
      lanternMaterial.emissiveIntensity = night ? 2.1 : .45;
      if (!reduced) flutter.forEach((petal, i) => {
        dummy.position.set(petal.p[0] + Math.sin(time * .0005 + i) * .45, .25 + ((petal.p[1] - time * .00025 + 100) % 2.5), petal.p[2] + Math.sin(time * .0003 + i) * .25);
        dummy.scale.set(...petal.s as [number, number, number]); dummy.rotation.set(time * .0007 + i, i, time * .0005); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
    },
  };
}
