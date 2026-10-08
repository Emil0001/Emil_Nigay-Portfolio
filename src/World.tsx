import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canTravel, findPath, moveWithCollisions, surfaceHeight } from './navigation';
import type { Point } from './navigation';
import { trees, bushes, bridge, doorways, roomArea, sparkPositions, sideMonitor, islandSize } from './world-layout';
import { createGarden } from './Garden';
import { createWorldAudio } from './WorldAudio';
import type { PanelId, ProjectId } from './data';
import { projects } from './data';

export interface WorldApi { zoom: (direction: number) => void; reset: () => void; explore: () => void; visit: (id: ProjectId) => void; leave: () => void; sound: () => boolean }
interface Props {
  night: boolean; reducedMotion: boolean; paused: boolean;
  onOpen: (id: PanelId) => void; onReady: () => void; onError: () => void;
  onRoomChange: (id: ProjectId | null) => void;
  onCollect: (count: number) => void;
  apiRef: RefObject<WorldApi | null>;
}

const landmarks: { id: ProjectId; name: string; subtitle: string; color: string; position: [number, number, number] }[] = [
  { id: 'rinae', name: 'Rinae Korean', subtitle: 'A world of learning', color: '#d9ceff', position: [-3.3, 3.5, -1.9] },
  { id: 'fineteacher', name: 'FineTeacher', subtitle: 'Good ideas grow here', color: '#ffc4ae', position: [1.65, 3.6, -3.2] },
  { id: 'wiki', name: 'Wiki Security', subtitle: 'A clearer perspective', color: '#b9d9f6', position: [3.55, 3.35, .9] },
  { id: 'glotr', name: 'Glotr.uz', subtitle: 'The little marketplace', color: '#f7df98', position: [-2.4, 2.75, 3.7] },
];

export default function World(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const youLabel = useRef<HTMLDivElement>(null);
  const exhibitLabel = useRef<HTMLButtonElement>(null);
  const exitLabel = useRef<HTMLButtonElement>(null);
  const currentRoomRef = useRef<ProjectId | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const root = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch { latest.current.onError(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    renderer.domElement.setAttribute('aria-label', 'A colorful 3D island. Click the ground to move the guide, drag to rotate, or choose a labeled building to explore a project.');
    renderer.domElement.setAttribute('role', 'img');
    root.prepend(renderer.domElement);
    const scene = new THREE.Scene();
    const audio = createWorldAudio();
    const camera = new THREE.OrthographicCamera(-10, 10, 8, -8, .1, 100);
    camera.position.set(10, 11, 17);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, .35, 0);
    controls.enableDamping = !latest.current.reducedMotion;
    controls.dampingFactor = .07;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minZoom = .75;
    controls.maxZoom = 2.5;
    controls.zoomSpeed = .55;
    controls.minPolarAngle = .45;
    controls.maxPolarAngle = 1.12;
    controls.rotateSpeed = .65;
    controls.update();
    controls.saveState();

    const hemi = new THREE.HemisphereLight('#fff4e4', '#678b73', 1.45);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff0d6', 2.8);
    sun.position.set(-6, 12, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(root.clientWidth < 700 ? 1024 : 2048, root.clientWidth < 700 ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: .5, far: 45 });
    sun.shadow.normalBias = .045; sun.shadow.bias = -.0003;
    scene.add(sun);
    const fill = new THREE.DirectionalLight('#bccaff', .7); fill.position.set(6, 4, -5); scene.add(fill);

    const materials = new Map<string, THREE.MeshStandardMaterial>();
    const mat = (color: string) => {
      if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0 }));
      return materials.get(color)!;
    };
    function mesh(geometry: THREE.BufferGeometry, color: string, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
      const object = new THREE.Mesh(geometry, mat(color));
      object.position.set(x, y, z); object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
    }
    function box(parent: THREE.Object3D, color: string, size: [number, number, number], position: [number, number, number], radius = .06) {
      return mesh(new RoundedBoxGeometry(...size, 2, Math.min(radius, Math.min(...size) / 2)), color, parent, ...position);
    }
    function sphere(parent: THREE.Object3D, color: string, radius: number, position: [number, number, number], scale?: [number, number, number]) {
      const object = mesh(new THREE.SphereGeometry(radius, 18, 14), color, parent, ...position);
      if (scale) object.scale.set(...scale); return object;
    }
    function cylinder(parent: THREE.Object3D, color: string, radius: number, height: number, position: [number, number, number], radiusBottom = radius) {
      return mesh(new THREE.CylinderGeometry(radius, radiusBottom, height, 32), color, parent, ...position);
    }
    function ring(parent: THREE.Object3D, color: string, radius: number, tube: number, position: [number, number, number]) {
      const object = mesh(new THREE.TorusGeometry(radius, tube, 8, 48), color, parent, ...position); object.rotation.x = -Math.PI / 2; return object;
    }
    function textSign(parent: THREE.Object3D, text: string, color: string, bg: string, width: number, height: number, position: [number, number, number]) {
      const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 768, 192);
      ctx.font = 'bold 80px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text, 384, 100);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
      const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
      object.position.set(...position); parent.add(object); return object;
    }
    function branch(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, radius: number, color: string) {
      const direction = to.clone().sub(from);
      const object = cylinder(parent, color, radius, direction.length(), [0, 0, 0]);
      object.position.copy(from).add(to).multiplyScalar(.5);
      object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      return object;
    }

    const world = new THREE.Group(); scene.add(world);
    function islandShape(radius: number) {
      const shape = new THREE.Shape();
      for (let i = 0; i <= 96; i++) {
        const angle = i / 96 * Math.PI * 2;
        const r = radius * (1 + .022 * Math.sin(angle * 5) + .018 * Math.cos(angle * 3));
        const x = Math.cos(angle) * r, y = Math.sin(angle) * r * .9;
        if (!i) shape.moveTo(x, y); else shape.lineTo(x, y);
      }
      return shape;
    }
    function landLayer(color: string, radius: number, depth: number, y: number) {
      const layer = mesh(new THREE.ExtrudeGeometry(islandShape(radius), { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .14, bevelThickness: .12 }), color, world, 0, y, 0);
      layer.rotation.x = -Math.PI / 2; return layer;
    }
    landLayer('#b5816d', islandSize.radius - .6, .9, -1.45);
    landLayer('#e9bf8e', islandSize.radius, .5, -.75);
    const ground = landLayer('#a7b975', islandSize.radius, .16, -.28);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .12 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -3.8; shadow.receiveShadow = true; scene.add(shadow);

    function path(points: [number, number][], width: number, color: string, height = .025) {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, height, z)));
      const vertices: number[] = [], indices: number[] = [];
      for (let i = 0; i <= 100; i++) {
        const p = curve.getPoint(i / 100), tangent = curve.getTangent(i / 100);
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(width / 2);
        vertices.push(p.x + side.x, height, p.z + side.z, p.x - side.x, height, p.z - side.z);
        if (i < 100) { const j = i * 2; indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geo.setIndex(indices); geo.computeVertexNormals();
      const object = mesh(geo, color, world); object.material.side = THREE.DoubleSide; object.castShadow = false;
    }
    path([[-5.5, 2.4], [-3.1, 1.5], [-1.1, .65], [.2, -.15], [1.8, -1.6], [3, -3.7]], .85, '#eedec4');
    path([[-4.5, -1.3], [-2.2, -.65], [-.4, .4], [1.5, .65], [4.2, .4], [5.9, .8]], .8, '#eedec4');
    path([[.1, .2], [bridge.x, 1.5], [bridge.x, 4.35], [1.8, 5]], .68, '#eedec4');
    path([[-3.3, -.1], [-3.3, .8], [-4.7, 1.3], [-6.05, 1.25], [-6, -1.5], [-5.5, -3.7], [-3.5, -4.4]], .85, '#efd9c0');
    path([[-6, 2], [-5.5, 4.2], [-2.8, 5.25], [0, 5.65], [3.5, 5], [5.8, 3], [6.3, 0], [5, -3.5], [2.6, -5.2], [-1, -5.8], [-4.6, -4.9]], .8, '#e6d3af');
    path([[-3.8, 1.55], [-4.1, 3.4], [-3.7, 4.9], [-2.4, 5.2]], .75, '#eedec4');
    cylinder(world, '#f5e8d1', .95, .055, [0, .052, .2]);
    ring(world, '#e0caa9', .73, .025, [0, .085, .2]);

    // Rinae: an open, tiled learning pavilion with a tiny Hangul sign.
    const rinae = new THREE.Group(); rinae.position.set(-3.3, 0, -1.9); rinae.userData.project = 'rinae'; world.add(rinae);
    box(rinae, '#f1e5cb', [2.9, .24, 2.5], [0, .13, 0], .1);
    box(rinae, '#f8f0df', [2.4, 1.7, 1.9], [0, 1.04, 0]);
    box(rinae, '#aa8bbc', [2.45, .17, 1.94], [0, .39, 0]);
    for (const x of [-1.02, 1.02]) for (const z of [-.83, .83]) cylinder(rinae, '#a188ad', .085, 1.95, [x, 1.19, z]);
    box(rinae, '#7b739b', [.66, 1.12, .065], [0, .98, 1]);
    box(rinae, '#c1dcce', [.5, .91, .055], [0, 1.05, 1.04]);
    for (const x of [-.78, .78]) {
      box(rinae, '#a597b7', [.43, .7, .08], [x, 1.23, .99]);
      box(rinae, '#dfebb8', [.32, .58, .055], [x, 1.23, 1.04]);
      box(rinae, '#a597b7', [.035, .58, .025], [x, 1.23, 1.08]);
      box(rinae, '#a597b7', [.32, .035, .025], [x, 1.25, 1.08]);
    }
    // The detailed ceramic roof and garden are added together below.
    textSign(rinae, '리내', '#695286', '#fbf3e5', .7, .22, [0, 1.75, 1.05]);
    box(rinae, '#e4d5be', [1.05, .12, .38], [0, .08, 1.42]);
    const bookColors = ['#a295d1', '#e8b06d', '#90b2a3'];
    bookColors.forEach((color, i) => { const book = box(rinae, color, [.35, .085, .26], [.76, .32 + i * .09, 1.01]); book.rotation.y = i * .17; });
    const garden = createGarden(world, rinae);

    // FineTeacher: a warm idea studio, with a striped roof and oversized pencil.
    const fine = new THREE.Group(); fine.position.set(1.65, 0, -3.2); fine.userData.project = 'fineteacher'; world.add(fine);
    box(fine, '#f0d7b9', [2.6, .17, 2.3], [0, .1, 0]);
    box(fine, '#f5b19a', [2.25, 1.9, 1.85], [0, 1.12, 0], .11);
    const roofShape = new THREE.Shape(); roofShape.moveTo(-1.38, 0); roofShape.lineTo(0, .93); roofShape.lineTo(1.38, 0); roofShape.closePath();
    const roof = mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 2.15, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 2 }), '#d96650', fine, 0, 2.05, -1.07);
    roof.receiveShadow = true;
    for (let i = 0; i < 10; i++) {
      const ridge = box(fine, '#df8068', [1.67, .045, .035], [-.69, 2.49, -.97 + i * .215], .015); ridge.rotation.z = .59;
      const other = box(fine, '#df8068', [1.67, .045, .035], [.69, 2.49, -.97 + i * .215], .015); other.rotation.z = -.59;
    }
    box(fine, '#a95745', [.6, 1.17, .08], [0, .78, .965]);
    box(fine, '#edddae', [.44, 1, .045], [0, .79, 1.01]);
    sphere(fine, '#bd8958', .04, [.13, .8, 1.05]);
    for (const x of [-.76, .76]) {
      box(fine, '#fff5dc', [.48, .75, .08], [x, 1.15, .98]);
      box(fine, '#80afa8', [.36, .61, .035], [x, 1.15, 1.04]);
      box(fine, '#fff5dc', [.025, .61, .03], [x, 1.15, 1.07]);
      box(fine, '#fff5dc', [.36, .025, .03], [x, 1.15, 1.07]);
    }
    textSign(fine, 'FineTeacher', '#984b3d', '#fff5dc', 1.52, .23, [0, 1.81, .965]);
    box(fine, '#f2cab5', [.38, .9, .4], [.7, 2.62, -.5]);
    const pencil = new THREE.Group(); pencil.position.set(-1.5, .02, .5); pencil.rotation.z = -.13; fine.add(pencil);
    cylinder(pencil, '#e6b556', .095, 1.6, [0, .93, 0]);
    cylinder(pencil, '#f5d0ba', .095, .22, [0, 1.81, 0]);
    mesh(new THREE.ConeGeometry(.095, .3, 6), '#f1d9b4', pencil, 0, .0, 0).rotation.z = Math.PI;

    // Wiki Security: a sky-blue observatory; the telescope turns gently.
    const wiki = new THREE.Group(); wiki.position.set(3.55, 0, .9); wiki.userData.project = 'wiki'; world.add(wiki);
    cylinder(wiki, '#c4d6d7', 1.28, .2, [0, .12, 0]);
    cylinder(wiki, '#a7c9db', .96, 1.75, [0, 1.04, 0]);
    ring(wiki, '#eaf0de', .96, .09, [0, 1.76, 0]);
    const dome = mesh(new THREE.SphereGeometry(1.12, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), '#5988ab', wiki, 0, 1.85, 0);
    dome.receiveShadow = true;
    const telescope = new THREE.Group(); telescope.position.set(0, 2.45, 0); wiki.add(telescope);
    const tube = cylinder(telescope, '#d6e6e2', .21, 1.1, [0, .22, .28]); tube.rotation.x = .95;
    const lens = cylinder(telescope, '#375a70', .24, .11, [0, .54, .73]); lens.rotation.x = .95;
    sphere(wiki, '#e3be61', .1, [0, 3.01, 0]);
    box(wiki, '#567d92', [.5, 1.03, .16], [0, .76, .94]);
    box(wiki, '#e7d4a7', [.38, .9, .08], [0, .76, 1.03]);
    for (const x of [-.61, .61]) { const window = box(wiki, '#e2eee0', [.32, .48, .1], [x, 1.2, .78]); window.rotation.y = x < 0 ? -.5 : .5; }
    textSign(wiki, 'WIKI', '#446779', '#eceddf', .72, .2, [0, 1.53, 1.005]);
    const dish = new THREE.Group(); dish.position.set(1.15, .7, -.1); wiki.add(dish);
    cylinder(dish, '#7c9da5', .045, 1.4, [0, 0, 0]);
    const antenna = mesh(new THREE.SphereGeometry(.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#d8e5d6', dish, 0, .65, 0); antenna.rotation.z = .6;

    // Glotr: a cheerful corner shop with an alternating canvas awning.
    const glotr = new THREE.Group(); glotr.position.set(-2.4, 0, 3.7); glotr.userData.project = 'glotr'; world.add(glotr);
    box(glotr, '#e9d5b2', [2.95, .16, 2.15], [0, .1, 0]);
    box(glotr, '#efce76', [2.45, 1.62, 1.65], [0, .94, 0]);
    box(glotr, '#e4b755', [2.65, .2, 1.9], [0, 1.83, 0]);
    box(glotr, '#f8e5b3', [2.5, .19, 1.72], [0, 2, 0]);
    box(glotr, '#bc9250', [.5, 1.1, .06], [.65, .74, .87]);
    box(glotr, '#8eaead', [.38, .97, .04], [.65, .76, .92]);
    box(glotr, '#fff2cd', [1.3, .87, .075], [-.38, .96, .88]);
    box(glotr, '#96b7aa', [1.13, .7, .045], [-.38, .98, .93]);
    box(glotr, '#fff0c8', [.045, .72, .04], [-.39, .97, .97]);
    for (let i = 0; i < 10; i++) {
      const awning = box(glotr, i % 2 ? '#faf0d7' : '#dc985c', [.25, .07, .78], [-1.13 + i * .25, 1.47, 1.16], .025); awning.rotation.x = .22;
      box(glotr, i % 2 ? '#faf0d7' : '#dc985c', [.25, .19, .07], [-1.13 + i * .25, 1.29, 1.54], .025);
    }
    textSign(glotr, 'glotr.uz', '#8e6630', '#fff0ce', 1.35, .3, [0, 1.79, .975]);
    for (const x of [-1.14, 1.14]) cylinder(glotr, '#ba955e', .038, 1.35, [x, .72, 1.49]);
    box(glotr, '#ba8b5e', [.62, .42, .43], [-1.03, .3, 1.65]);
    for (let i = 0; i < 6; i++) sphere(glotr, i % 2 ? '#c77147' : '#91a659', .095, [-1.22 + i % 3 * .18, .54, 1.55 + Math.floor(i / 3) * .16]);

    // Trees use clusters of soft, sculptural leaves, with a different palette in each garden.
    function tree(x: number, z: number, scale: number, color: string, shape = 0) {
      const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale); world.add(group);
      cylinder(group, '#a08a62', .08, 1.1, [0, .54, 0], .105);
      branch(group, new THREE.Vector3(0, .55, 0), new THREE.Vector3(.28, 1.05, 0), .05, '#a08a62');
      if (shape) { sphere(group, color, .49, [0, 1.4, 0], [1, 1.7, 1]); sphere(group, color, .32, [.25, 1.1, .05]); }
      else { sphere(group, color, .62, [0, 1.35, 0], [1, 1.15, 1]); sphere(group, color, .43, [.33, 1.05, .12]); sphere(group, color, .4, [-.32, 1.12, -.1]); }
    }
    trees.forEach(t => tree(t.x, t.z, t.scale, t.color, t.shape));
    bushes.forEach(([x, z, r], i) => { sphere(world, i % 2 ? '#8eae7c' : '#70956f', r, [x, r * .55, z], [1.3, .85, 1]); });
    // A pocket pond, ripples, stepping stones, and a little footbridge.
    const bank = cylinder(world, '#e7dab9', 1.2, .035, [.9, .04, 3.05]); bank.scale.set(1.15, 1, .77);
    const pond = cylinder(world, '#8ebfc0', 1.05, .04, [.9, .065, 3.05]); pond.scale.set(1.15, 1, .77);
    ring(world, '#c1e0d5', .35, .012, [1.36, .094, 3.09]).scale.set(1.3, .8, 1);
    ring(world, '#b1d6cf', .56, .013, [1.36, .094, 3.09]).scale.set(1.2, .8, 1);
    const walkSurfaces: THREE.Object3D[] = [ground];
    for (let i = 0; i < 17; i++) {
      const z = bridge.startZ + i / 16 * (bridge.endZ - bridge.startZ);
      walkSurfaces.push(box(world, '#c99b6b', [bridge.width, .08, .15], [bridge.x, surfaceHeight({ x: bridge.x, z }) - .04, z], .015));
    }
    for (const side of [-1, 1]) {
      const x = bridge.x + side * bridge.railOffset;
      for (let i = 0; i <= 4; i++) {
        const z = bridge.startZ + i / 4 * (bridge.endZ - bridge.startZ);
        const y = surfaceHeight({ x: bridge.x, z });
        cylinder(world, '#a57e55', .035, .4, [x, y + .16, z]);
        if (i < 4) { const nextZ = z + (bridge.endZ - bridge.startZ) / 4; branch(world, new THREE.Vector3(x, y + .36, z), new THREE.Vector3(x, surfaceHeight({ x: bridge.x, z: nextZ }) + .36, nextZ), .025, '#a57e55'); }
      }
    }
    for (let i = 0; i < 6; i++) { const stone = cylinder(world, '#e7e5c9', .14, .07, [1.25 + i * .22, .04, 1.5 + Math.sin(i * .6) * .3]); stone.scale.z = .75; }
    // Tiny flowers, mushrooms, mail, benches, and fence make the island feel inhabited.
    let seed = 42;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 48; i++) {
      const angle = random() * Math.PI * 2, radius = 4.7 + random() * 1.05;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius * .9;
      cylinder(world, '#689566', .013, .16, [x, .13, z]);
      const blossom = sphere(world, ['#f8ecc0', '#e8a38f', '#c9b4de'][i % 3], .065, [x, .24, z], [1, .48, 1]); blossom.castShadow = false;
    }
    for (let i = 0; i < 7; i++) {
      const x = -1.85 + i * .44;
      box(world, '#e9dfc1', [.065, .49, .065], [x, .27, -5.03], .02);
      if (i < 6) box(world, '#e9dfc1', [.44, .055, .055], [x + .22, .35, -5.03], .02);
    }
    const bench = new THREE.Group(); bench.position.set(2.65, 0, 2.65); bench.rotation.y = -.5; world.add(bench);
    for (const x of [-.35, .35]) box(bench, '#768577', [.07, .38, .32], [x, .2, 0]);
    for (const z of [-.12, 0, .12]) box(bench, '#caa57c', [.93, .06, .09], [0, .42, z], .02);
    box(bench, '#caa57c', [.93, .22, .055], [0, .63, -.19], .03);
    const mailbox = new THREE.Group(); mailbox.position.set(-1.45, 0, 1.78); mailbox.userData.project = 'contact'; world.add(mailbox);
    cylinder(mailbox, '#b29c74', .045, .75, [0, .4, 0]);
    box(mailbox, '#dc8267', [.4, .28, .28], [0, .84, 0], .1);
    box(mailbox, '#834f45', [.2, .025, .02], [0, .85, .15], .005);
    box(mailbox, '#f4d275', [.045, .28, .04], [.24, 1.04, 0]);
    box(mailbox, '#f4d275', [.16, .09, .04], [.31, 1.14, 0]);
    const signpost = new THREE.Group(); signpost.position.set(.8, 0, -.85); signpost.userData.project = 'about'; world.add(signpost);
    cylinder(signpost, '#ac9370', .05, 1.12, [0, .55, 0]);
    box(signpost, '#faf0d5', [.76, .25, .08], [0, .95, 0]);
    textSign(signpost, 'HELLO!', '#657155', '#faf0d5', .7, .2, [0, .96, .051]);
    const balloons = new THREE.Group(); balloons.position.set(-.55, 0, -1.8); world.add(balloons);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * .25, y = 2.3 + (i % 2) * .28;
      branch(balloons, new THREE.Vector3(0, .03, 0), new THREE.Vector3(x, y, 0), .006, '#9f9c81');
      sphere(balloons, ['#ebbb6f', '#bcaddd', '#e6a190'][i], .2, [x, y, 0], [1, 1.25, 1]);
    }

    // The island floats in a living sky, surrounded by fragments of other little worlds.
    const scenery = new THREE.Group(); scene.add(scenery);
    const clouds: THREE.Group[] = [];
    for (const [x, y, z, scale] of [[-10, 1, -7, 1.4], [10, -1, 4, 1.2], [-9, -2, 7, 1], [8, 3, -8, 1.1], [-2, 1.7, -12, .8]]) {
      const cloud = new THREE.Group(); cloud.position.set(x, y, z); cloud.scale.setScalar(scale); scenery.add(cloud); clouds.push(cloud);
      sphere(cloud, '#fff8df', .8, [0, 0, 0], [1.8, .55, 1]);
      sphere(cloud, '#fff8df', .7, [-.6, .25, 0]); sphere(cloud, '#fff8df', .85, [.3, .35, 0]); sphere(cloud, '#fff8df', .5, [1, 0, .1]);
    }
    for (let i = 0; i < 9; i++) {
      const angle = i / 9 * Math.PI * 2;
      const chunk = mesh(new THREE.DodecahedronGeometry(.45 + random() * .5, 0), i % 2 ? '#c59979' : '#d8b590', scenery, Math.cos(angle) * 7.2, -1.8 - random() * .8, Math.sin(angle) * 6.4);
      chunk.scale.set(1, 1.5, 1);
    }
    const satellite = new THREE.Group(); satellite.position.set(-7.4, -.1, -7.7); satellite.scale.setScalar(.72); scenery.add(satellite);
    cylinder(satellite, '#b1ce73', 1.8, .2, [0, 0, 0]);
    cylinder(satellite, '#cc9c73', 1.7, 1.1, [0, -.65, 0], .7);
    cylinder(satellite, '#fcdfac', .46, 2.3, [0, 1.2, 0], .7);
    mesh(new THREE.ConeGeometry(.73, 1.1, 10), '#dc805e', satellite, 0, 2.8, 0);
    const windmill = new THREE.Group(); windmill.position.set(0, 2.1, .65); satellite.add(windmill);
    for (let i = 0; i < 4; i++) { const blade = new THREE.Group(); blade.rotation.z = Math.PI / 2 * i; windmill.add(blade); box(blade, '#fff0bd', [.19, 1.45, .055], [0, .75, 0]); }
    sphere(windmill, '#dfad74', .15, [0, 0, .06]);
    const airship = new THREE.Group(); scenery.add(airship);
    sphere(airship, '#eb986c', .8, [0, 1.3, 0], [1.45, .85, .8]);
    sphere(airship, '#f8d69b', .78, [0, 1.3, 0], [1.15, .87, .82]);
    box(airship, '#b57e57', [.72, .3, .43], [0, .08, 0]);
    for (const x of [-.3, .3]) branch(airship, new THREE.Vector3(x, .2, .1), new THREE.Vector3(x, 1, .3), .014, '#9c8666');
    const airshipPropeller = box(airship, '#886c50', [.055, .75, .06], [-1.2, 1.25, 0]);
    airship.scale.setScalar(.8);
    const sparks = sparkPositions.map(({ x, z }, i) => {
      const spark = mesh(new THREE.OctahedronGeometry(.16, 0), '#ffe88b', world, x, .6, z);
      spark.userData.spark = i;
      const halo = ring(world, '#e3e99c', .23, .014, [x, .04, z]);
      return { object: spark, halo, collected: false, x, z };
    });
    let collectedCount = 0;

    // Each doorway leads to a separate, walkable 3D exhibition room.
    const rooms = new Map<ProjectId, { group: THREE.Group; floor: THREE.Mesh; screens: THREE.Object3D[]; exit: THREE.Object3D }>();
    const textureLoader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    function buildRoom(id: ProjectId) {
      const cached = rooms.get(id); if (cached) return cached;
      const project = projects.find(p => p.id === id)!;
      const group = new THREE.Group(); scene.add(group); group.visible = false;
      const floor = box(group, '#f7ddb0', [11.8, .38, 9.5], [0, -.2, 0], .18);
      box(group, project.color, [11.8, 4.4, .25], [0, 2, -4.5], .12);
      box(group, project.color, [.25, 4.4, 9.5], [-5.75, 2, 0], .12);
      for (let i = 0; i < 16; i++) box(group, '#e7c897', [11.35, .014, .025], [0, .002, -4.1 + i * .56], .004);
      for (const x of [-5.1, 5.1]) {
        cylinder(group, '#bf956b', .15, 3.85, [x, 1.95, -3.9]);
        sphere(group, '#fff0b3', .29, [x, 3.96, -3.9]);
      }
      textSign(group, project.name, project.ink, project.color, 4.5, .64, [0, 3.62, -4.34]);
      textSign(group, id === 'rinae' ? 'LEARN / BUILD / GROW' : id === 'wiki' ? 'MAKING THE COMPLEX CLEAR' : id === 'glotr' ? 'A WORLD OF POSSIBILITIES' : 'GOOD IDEAS GROW HERE', project.ink, project.color, 3.8, .2, [0, 3.04, -4.33]);
      const screens: THREE.Object3D[] = [];
      function framedImage(src: string, x: number, z: number, rotation: number, width: number) {
        const stand = new THREE.Group(); stand.position.set(x, 1.8, z); stand.rotation.y = rotation; group.add(stand);
        box(stand, '#4b5260', [width + .2, width / 1.8 + .2, .17], [0, 0, 0], .075);
        const material = new THREE.MeshBasicMaterial({ color: '#fffdf5' });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 1.8), material); screen.position.z = .1; stand.add(screen);
        textureLoader.load(src, texture => { texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); material.map = texture; material.needsUpdate = true; loadedTextures.push(texture); });
        screens.push(stand);
        return stand;
      }
      framedImage(project.images[0].src, 0, -3.8, 0, 4.8);
      if (project.images[1]) {
        // The left wall faces +X: keep the frame parallel to it, with clearance
        // between its back and the wall's inner face at x = -5.625.
        box(group, '#4b5260', [.06, .4, .6], [-5.595, 1.8, sideMonitor.z], .015);
        framedImage(project.images[1].src, sideMonitor.x, sideMonitor.z, sideMonitor.rotation, sideMonitor.width);
      }
      box(group, '#c59169', [5.4, .16, 1.1], [0, .6, -3.02]);
      for (const x of [-2.2, 2.2]) box(group, '#b17c59', [.14, .66, .72], [x, .25, -3.02]);
      const rug = box(group, id === 'rinae' ? '#b5a0d4' : id === 'wiki' ? '#789fb7' : id === 'glotr' ? '#dfad59' : '#df9785', [5.8, .028, 3.65], [.4, .015, .3], .1);
      rug.receiveShadow = true;
      for (let i = 0; i < 3; i++) box(group, '#f5e6c8', [5.1, .007, .04], [.4, .034, -1.1 + i * 1.42], .01);
      if (id === 'rinae' || id === 'fineteacher') {
        // Shelves of books and a sculptural letter / idea board.
        box(group, '#b88a62', [1.5, 2.5, .55], [4.65, 1.3, -3.4]);
        for (let shelf = 0; shelf < 3; shelf++) {
          box(group, '#e7c6a0', [1.4, .08, .59], [4.65, .6 + shelf * .73, -3.38]);
          for (let b = 0; b < 6; b++) box(group, ['#9c7abd', '#ebc361', '#80a9a0', '#de947b'][b % 4], [.15, .45 + b % 2 * .1, .35], [4.07 + b * .21, .3 + shelf * .73, -3.27], .015);
        }
        const board = box(group, '#f9f0d3', [1.5, 1.3, .12], [3.5, 1.55, .8]); screens.push(board);
        textSign(group, id === 'rinae' ? '가 나 다' : 'IDEAS!', '#8c72ac', '#f9f0d3', 1.2, .46, [3.5, 1.7, .88]);
        for (const x of [3, 4]) cylinder(group, '#a5825e', .035, 1.8, [x, .85, .8]);
        const stool = cylinder(group, '#e7b268', .38, .16, [-2.35, .45, .4]); stool.receiveShadow = true;
        for (const x of [-2.57, -2.13]) cylinder(group, '#ac825e', .04, .4, [x, .2, .4]);
      } else if (id === 'wiki') {
        for (const x of [3.5, 4.6]) {
          box(group, '#45677d', [.84, 2.35, .85], [x, 1.22, -2.5]);
          for (let row = 0; row < 6; row++) { box(group, '#7097aa', [.65, .2, .04], [x, .37 + row * .34, -2.04]); sphere(group, '#cbe986', .036, [x + .22, .37 + row * .34, -2]); }
        }
        const globe = sphere(group, '#70aab8', .55, [3.4, 1.3, .8]);
        ring(group, '#e7ce82', .62, .027, [3.4, 1.3, .8]).rotation.x = .4;
        cylinder(group, '#638799', .25, .65, [3.4, .47, .8]); screens.push(globe);
      } else {
        for (let i = 0; i < 5; i++) { const crate = box(group, ['#edc174', '#d6a16a', '#e8b683'][i % 3], [.82, .65, .76], [3.9 + i % 2 * .87, .34 + Math.floor(i / 2) * .65, -2.4]); box(crate, '#f6dfab', [.1, .66, .765], [0, 0, 0], .01); }
        const stand = box(group, '#e3b06b', [2, .7, .8], [3.35, .38, .95]); screens.push(stand);
        for (let i = 0; i < 5; i++) sphere(group, ['#d88867', '#a4b66d', '#b19bd2'][i % 3], .18, [2.65 + i * .32, .94, .9]);
      }
      for (const [x, z] of [[-4.5, 2.8], [4.6, 3.2]]) {
        cylinder(group, '#dca586', .36, .55, [x, .28, z], .26);
        for (let i = 0; i < 4; i++) { const leaf = sphere(group, '#79a16d', .26, [x + Math.cos(i * 1.8) * .28, .8 + i * .15, z + Math.sin(i * 1.8) * .2], [.7, 1.7, .7]); leaf.rotation.z = Math.cos(i * 1.8) * .5; }
      }
      const exit = cylinder(group, '#e9bc6e', .68, .055, [0, .04, 3.7]);
      ring(group, '#fff0bd', .72, .027, [0, .09, 3.7]);
      const info = { group, floor, screens, exit }; rooms.set(id, info); return info;
    }

    // The visitor's guide: a round orange explorer with a cream cap and backpack.
    const guide = new THREE.Group(); guide.position.set(0, .07, 1.2); world.add(guide);
    const body = new THREE.Group(); guide.add(body);
    sphere(body, '#df9863', .2, [0, .36, 0], [1, 1.2, .82]);
    sphere(body, '#f2c79c', .19, [0, .68, 0]);
    const cap = mesh(new THREE.SphereGeometry(.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#f8e7bb', body, 0, .71, 0); cap.castShadow = true;
    cylinder(body, '#e3c999', .24, .035, [0, .71, .01]);
    for (const x of [-.065, .065]) sphere(body, '#484637', .023, [x, .67, .176]);
    box(body, '#ba6b4a', [.24, .27, .12], [0, .4, -.17], .05);
    box(body, '#f3d28b', [.18, .07, .13], [0, .41, -.235], .02);
    for (const x of [-.13, .13]) box(body, '#a25d48', [.035, .28, .04], [x, .42, .12], .01);
    const scarf = ring(body, '#a781b1', .14, .038, [0, .57, 0]);
    const scarfTail = box(body, '#a781b1', [.075, .24, .035], [.11, .42, -.16], .018);
    sphere(body, '#e99f85', .032, [-.11, .635, .15]); sphere(body, '#e99f85', .032, [.11, .635, .15]);
    const legs = [-.095, .095].map(x => box(guide, '#785a45', [.115, .15, .17], [x, .11, .01], .045));
    const arms = [-.23, .23].map(x => sphere(body, '#f2c79c', .065, [x, .39, .025], [1, 1.4, 1]));
    const destination = ring(world, '#fcf1c6', .24, .027, [0, .12, 1.2]); destination.visible = false;
    const targetHalo = ring(world, '#e9ecc0', .37, .014, [0, .12, 1.2]); targetHalo.visible = false;
    let walking: Point[] = [];
    let currentRoom: ProjectId | null = null;
    let pendingRoom: ProjectId | null = null;
    let transitionTimer: ReturnType<typeof setTimeout> | null = null;
    let speed = 0;
    let outsidePosition: Point = { x: 0, z: 1.2 };
    function enter(id: ProjectId) {
      if (currentRoom) rooms.get(currentRoom)!.group.visible = false;
      outsidePosition = { x: guide.position.x, z: guide.position.z };
      walking = []; pendingRoom = null; currentRoom = id; currentRoomRef.current = id;
      const room = buildRoom(id); room.group.visible = true;
      renderer.shadowMap.needsUpdate = true;
      world.visible = false; scenery.visible = false; shadow.visible = false;
      room.group.add(guide); guide.position.set(0, .07, 2.3); guide.rotation.y = Math.PI;
      controls.target.set(0, .6, -.2); camera.position.set(9, 10, 15); camera.zoom = 1.16;
      resize();
      camera.updateProjectionMatrix(); controls.update();
      root.dataset.room = id; delete root.dataset.traveling; delete root.dataset.transitioning;
      latest.current.onRoomChange(id);
      // Paint the room before showing its information; it remains explorable after closing.
      renderer.render(scene, camera);
      latest.current.onOpen(id);
      audio.chime();
    }
    function leave() {
      cancelJourney();
      if (!currentRoom) return;
      rooms.get(currentRoom)!.group.visible = false;
      world.add(guide); guide.position.set(outsidePosition.x, .07, outsidePosition.z);
      currentRoom = null; currentRoomRef.current = null; pendingRoom = null; walking = [];
      world.visible = true; scenery.visible = true; shadow.visible = true;
      renderer.shadowMap.needsUpdate = true;
      controls.reset(); camera.zoom = 1; camera.updateProjectionMatrix();
      resize();
      delete root.dataset.room; latest.current.onRoomChange(null);
    }
    function visit(id: ProjectId) {
      if (currentRoom) leave();
      cancelJourney();
      walking = findPath({ x: guide.position.x, z: guide.position.z }, doorways[id]);
      if (!walking.length) return;
      pendingRoom = id; root.dataset.traveling = id;
      destination.position.set(doorways[id].x, .09, doorways[id].z); targetHalo.position.copy(destination.position);
      destination.visible = targetHalo.visible = true;
    }
    function cancelJourney() {
      if (transitionTimer) { clearTimeout(transitionTimer); transitionTimer = null; }
      pendingRoom = null; walking = [];
      delete root.dataset.traveling; delete root.dataset.transitioning;
    }
    function finishWalk() {
      if (pendingRoom && !transitionTimer && Math.hypot(guide.position.x - doorways[pendingRoom].x, guide.position.z - doorways[pendingRoom].z) < .1) {
        const id = pendingRoom;
        root.dataset.transitioning = 'true';
        transitionTimer = setTimeout(() => { transitionTimer = null; enter(id); }, latest.current.reducedMotion ? 0 : 280);
      }
    }
    const interactive = [rinae, fine, wiki, glotr, mailbox, signpost];
    const pointer = new THREE.Vector2(), raycaster = new THREE.Raycaster();
    let down: { x: number; y: number } | null = null;
    let hovered: THREE.Object3D | null = null;
    function ray(event: PointerEvent) {
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
    }
    function projectHit() {
      const hit = raycaster.intersectObjects(currentRoom ? [...rooms.get(currentRoom)!.screens, rooms.get(currentRoom)!.exit] : [...interactive, ...sparks.filter(s => !s.collected).map(s => s.object)], true)[0];
      if (!hit) return null;
      if (currentRoom) return hit.object;
      let object: THREE.Object3D | null = hit.object;
      while (object && !object.userData.project && object.userData.spark === undefined) object = object.parent;
      return object;
    }
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onMove = (e: PointerEvent) => { ray(e); hovered = projectHit(); renderer.domElement.style.cursor = down ? 'grabbing' : hovered ? 'pointer' : 'grab'; };
    const onCancel = () => { down = null; renderer.domElement.style.cursor = 'grab'; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { onCancel(); return; }
      onCancel(); ray(e);
      const hit = projectHit();
      if (hit) {
        if (currentRoom) { if (hit === rooms.get(currentRoom)!.exit) leave(); else latest.current.onOpen(currentRoom); return; }
        if (hit.userData.spark !== undefined) {
          const spark = sparks[hit.userData.spark];
          cancelJourney(); walking = findPath({ x: guide.position.x, z: guide.position.z }, { x: spark.x, z: spark.z }); return;
        }
        const id = hit.userData.project as PanelId;
        if (id === 'about' || id === 'contact' || id === 'resume') latest.current.onOpen(id); else visit(id);
        return;
      }
      const land = raycaster.intersectObjects(currentRoom ? [rooms.get(currentRoom)!.floor] : walkSurfaces)[0];
      if (land) {
        cancelJourney();
        const target = { x: land.point.x, z: land.point.z };
        walking = findPath({ x: guide.position.x, z: guide.position.z }, target, currentRoom ? roomArea(currentRoom) : undefined);
        if (walking.length) { destination.position.set(target.x, surfaceHeight(target) + .025, target.z); targetHalo.position.copy(destination.position); destination.visible = targetHalo.visible = true; }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onCancel);
    renderer.domElement.addEventListener('pointerleave', onCancel);
    const keys = new Set<string>();
    const keydown = (e: KeyboardEvent) => {
      if (latest.current.paused || (e.target as HTMLElement)?.closest('input,textarea,select')) return;
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) { e.preventDefault(); keys.add(key); cancelJourney(); }
      if (key === 'escape') leave();
      if (key === 'e' && currentRoom) latest.current.onOpen(currentRoom);
      else if (key === 'e') { const nearby = landmarks.find(l => Math.hypot(guide.position.x - doorways[l.id].x, guide.position.z - doorways[l.id].z) < 1); if (nearby) visit(nearby.id); }
    };
    const keyup = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const blur = () => keys.clear();
    window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', blur);
    let width = 1, height = 1;
    function resize() {
      if (root.clientWidth < 1 || root.clientHeight < 1) return;
      width = root.clientWidth; height = root.clientHeight;
      renderer.setSize(width, height);
      const aspect = width / Math.max(height, 1);
      const vertical = Math.max(currentRoom ? 12.6 : 15.8, (currentRoom ? 15 : 19.8) / aspect);
      camera.left = -vertical * aspect / 2; camera.right = vertical * aspect / 2;
      camera.top = vertical / 2; camera.bottom = -vertical / 2;
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize); observer.observe(root); resize();
    latest.current.apiRef.current = {
      zoom: direction => { camera.zoom = THREE.MathUtils.clamp(camera.zoom + direction * .2, .75, 2.5); camera.updateProjectionMatrix(); },
      reset: () => { controls.reset(); camera.zoom = 1; camera.updateProjectionMatrix(); },
      explore: () => { walking = findPath({ x: guide.position.x, z: guide.position.z }, { x: -.8, z: .5 }); camera.zoom = 1.08; camera.updateProjectionMatrix(); },
      visit,
      leave,
      sound: () => audio.toggle(),
    };
    let previousTime = 0, alive = true, ready = false, frameNumber = 0;
    const projected = new THREE.Vector3();
    const eveningSky = new THREE.Color('#abb9df'), daySky = new THREE.Color('#fff9e5');
    const eveningSun = new THREE.Color('#ffb97b'), daySun = new THREE.Color('#fff4dc');
    let isVisible = true;
    const visibility = () => { isVisible = !document.hidden; };
    document.addEventListener('visibilitychange', visibility);
    const contextLost = (e: Event) => { e.preventDefault(); latest.current.onError(); };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);

    function render(time: number) {
      if (!alive) return;
      const dt = Math.min((time - previousTime) / 1000, .1); previousTime = time;
      if (!isVisible) return;
      const { night, reducedMotion, paused } = latest.current;
      controls.enabled = !paused;
      controls.enableDamping = !reducedMotion;
      if (paused) return;
      controls.update();
      hemi.color.lerp(night ? eveningSky : daySky, .06);
      hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, night ? .8 : 1.45, .06);
      sun.color.lerp(night ? eveningSun : daySun, .06);
      sun.intensity = THREE.MathUtils.lerp(sun.intensity, night ? 1.6 : 2.8, .06);
      speed = THREE.MathUtils.damp(speed, walking.length || keys.size ? 2.8 : 0, 7, dt);
      if (keys.size) {
        const forward = new THREE.Vector3(); camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x);
        const move = new THREE.Vector3();
        if (keys.has('w') || keys.has('arrowup')) move.add(forward);
        if (keys.has('s') || keys.has('arrowdown')) move.sub(forward);
        if (keys.has('d') || keys.has('arrowright')) move.add(right);
        if (keys.has('a') || keys.has('arrowleft')) move.sub(right);
        if (move.lengthSq()) {
          move.normalize().multiplyScalar(dt * Math.max(speed, .15));
          const from = { x: guide.position.x, z: guide.position.z };
          const next = moveWithCollisions(from, { x: from.x + move.x, z: from.z + move.z }, currentRoom ? roomArea(currentRoom) : undefined);
          walking = Math.hypot(next.x - from.x, next.z - from.z) > .0001 ? [next] : [];
        }
      }
      if (walking.length) {
        const startX = guide.position.x, startZ = guide.position.z;
        let remaining = dt * Math.max(speed, .15);
        // Consume the full movement budget across short route segments, including
        // at lower frame rates; every segment still uses swept collision checks.
        while (walking.length && remaining > .00001) {
          const next = walking[0], dx = next.x - guide.position.x, dz = next.z - guide.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < .00001) { walking.shift(); continue; }
          const step = Math.min(dist, remaining);
          const nextPosition = { x: guide.position.x + dx / dist * step, z: guide.position.z + dz / dist * step };
          if (!canTravel({ x: guide.position.x, z: guide.position.z }, nextPosition, currentRoom ? roomArea(currentRoom) : undefined)) { cancelJourney(); break; }
          guide.position.x = nextPosition.x; guide.position.z = nextPosition.z;
          remaining -= step;
          if (dist <= step + .00001) walking.shift();
        }
        const angle = Math.atan2(guide.position.x - startX, guide.position.z - startZ);
        guide.rotation.y += Math.atan2(Math.sin(angle - guide.rotation.y), Math.cos(angle - guide.rotation.y)) * Math.min(1, dt * 12);
        audio.step(time, !currentRoom && surfaceHeight(guide.position) > .1);
        if (!reducedMotion) { body.position.y = Math.abs(Math.sin(time * .013)) * .035; legs.forEach((leg, i) => { leg.rotation.x = Math.sin(time * .013 + i * Math.PI) * .5; }); arms.forEach((arm, i) => { arm.position.z = Math.sin(time * .013 + i * Math.PI) * .06; }); }
      } else { body.position.y = reducedMotion ? 0 : Math.sin(time * .002) * .008; legs.forEach(leg => { leg.rotation.x = 0; }); arms.forEach(arm => { arm.position.z = .025; }); destination.visible = targetHalo.visible = false; finishWalk(); }
      scarf.rotation.z = reducedMotion ? 0 : Math.sin(time * .005) * .025;
      scarfTail.rotation.x = reducedMotion ? 0 : Math.sin(time * .009) * .13 * speed;
      if (!currentRoom) {
        garden.update(time, reducedMotion, night);
        // Track the explorer gently in the enlarged world; orbit and zoom remain manual.
        const targetX = guide.position.x * .45, targetZ = guide.position.z * .45;
        const delta = new THREE.Vector3(targetX - controls.target.x, 0, targetZ - controls.target.z).multiplyScalar(reducedMotion ? 1 : Math.min(1, dt * 1.6));
        if ((walking.length || keys.size) && !down) { controls.target.add(delta); camera.position.add(delta); controls.update(); }
      }
      guide.position.y = (currentRoom ? .035 : surfaceHeight({ x: guide.position.x, z: guide.position.z })) - .025;
      root.dataset.guideX = guide.position.x.toFixed(3); root.dataset.guideZ = guide.position.z.toFixed(3); root.dataset.guideY = guide.position.y.toFixed(3);
      root.dataset.walking = String(walking.length > 0);
      if (!reducedMotion) {
        telescope.rotation.y = Math.sin(time * .0002) * .22; balloons.rotation.z = Math.sin(time * .0008) * .025; targetHalo.scale.setScalar(1 + Math.sin(time * .005) * .12);
        windmill.rotation.z = time * .0004;
        clouds.forEach((cloud, i) => { cloud.position.y += Math.sin(time * .0006 + i) * .0007; });
        airship.position.set(Math.cos(time * .00006) * 10, 4 + Math.sin(time * .0003) * .25, Math.sin(time * .00006) * 8 - 4);
        airship.rotation.y = -time * .00006; airshipPropeller.rotation.x = time * .014;
      } else airship.position.set(10, 4, -4);
      if (!currentRoom) for (const spark of sparks) {
        if (spark.collected) continue;
        if (!reducedMotion) { spark.object.rotation.y = time * .001; spark.object.position.y = .6 + Math.sin(time * .002 + spark.x) * .1; }
        if (Math.hypot(guide.position.x - spark.x, guide.position.z - spark.z) < .5) {
          spark.collected = true; spark.object.visible = false; spark.halo.visible = false; collectedCount++;
          cylinder(world, '#638a4e', .022, .4, [spark.x, .22, spark.z]);
          sphere(world, '#f9ce64', .09, [spark.x, .48, spark.z]);
          for (let petal = 0; petal < 5; petal++) { const angle = petal / 5 * Math.PI * 2; sphere(world, ['#e99faf', '#b7a0ed', '#ffe7a0'][collectedCount % 3], .105, [spark.x + Math.cos(angle) * .14, .47, spark.z + Math.sin(angle) * .14], [1, .45, 1]); }
          root.dataset.collected = String(collectedCount); renderer.shadowMap.needsUpdate = true;
          latest.current.onCollect(collectedCount);
          audio.chime();
        }
      }
      for (const object of interactive) {
        const scale = !reducedMotion && object === hovered ? 1.018 : 1;
        object.scale.lerp(new THREE.Vector3(scale, scale, scale), .15);
      }
      const labelRects: { left: number; right: number; top: number; bottom: number }[] = [];
      const title = root.closest('.experience')?.querySelector('.world-title');
      const titleRect = title?.getBoundingClientRect();
      const titleTextRect = title?.querySelector('em')?.getBoundingClientRect();
      const titleRight = Math.max(titleRect?.right ?? 0, titleTextRect?.right ?? 0);
      landmarks.forEach((landmark, i) => {
        projected.set(...landmark.position).project(camera);
        const element = labels.current[i];
        if (element) {
          const visible = !currentRoom && Math.abs(projected.x) <= 1.12 && Math.abs(projected.y) <= 1.05;
          element.style.visibility = visible ? 'visible' : 'hidden';
          if (!visible) return;
          const w = element.offsetWidth, h = element.offsetHeight;
            let x = THREE.MathUtils.clamp((projected.x * .5 + .5) * width, w / 2 + 8, width - w / 2 - 8);
          const anchor = (-projected.y * .5 + .5) * height;
          let bottom = anchor;
            if (titleRect && x - w / 2 < titleRight + 12 && x + w / 2 > titleRect.left && bottom > titleRect.top && bottom - h < titleRect.bottom + 8) {
              if (titleRight + w + 20 < width) x = titleRight + w / 2 + 12;
              else bottom = titleRect.bottom + h + 10;
            }
          for (let attempt = 0; attempt < 4; attempt++) {
            const overlap = labelRects.find(r => x + w / 2 + 6 > r.left && x - w / 2 - 6 < r.right && bottom > r.top - 8 && bottom - h < r.bottom + 8);
            if (!overlap) break;
            bottom = overlap.top - 8;
          }
          element.style.left = `${x}px`; element.style.top = `${bottom}px`;
          element.style.setProperty('--leader-height', `${Math.max(10, anchor - bottom + 10)}px`);
          labelRects.push({ left: x - w / 2, right: x + w / 2, top: bottom - h, bottom });
        }
      });
      if (exhibitLabel.current && exitLabel.current) {
        exhibitLabel.current.style.display = exitLabel.current.style.display = currentRoom ? 'flex' : 'none';
        if (currentRoom) {
          projected.set(0, 2.9, -3.7).project(camera); exhibitLabel.current.style.left = `${(projected.x * .5 + .5) * width}px`; exhibitLabel.current.style.top = `${(-projected.y * .5 + .5) * height}px`;
          projected.set(0, .3, 3.7).project(camera); exitLabel.current.style.left = `${(projected.x * .5 + .5) * width}px`; exitLabel.current.style.top = `${(-projected.y * .5 + .5) * height}px`;
        }
      }
      if (youLabel.current) { projected.copy(guide.position).add(new THREE.Vector3(0, 1.1, 0)).project(camera); youLabel.current.style.left = `${(projected.x * .5 + .5) * width}px`; youLabel.current.style.top = `${(-projected.y * .5 + .5) * height}px`; }
      if (++frameNumber % 6 === 0 && (walking.length || keys.size)) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      if (!ready) { ready = true; root.dataset.ready = 'true'; latest.current.onReady(); }
    }
    renderer.setAnimationLoop(render);
    return () => {
      alive = false; renderer.setAnimationLoop(null); observer.disconnect(); controls.dispose();
      if (transitionTimer) clearTimeout(transitionTimer);
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp); renderer.domElement.removeEventListener('pointercancel', onCancel);
      renderer.domElement.removeEventListener('pointerleave', onCancel); renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      const geometries = new Set<THREE.BufferGeometry>(), sceneMaterials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
      scene.traverse(object => { if (object instanceof THREE.Mesh) { geometries.add(object.geometry); const list = Array.isArray(object.material) ? object.material : [object.material]; list.forEach(material => { sceneMaterials.add(material); if (material.map) textures.add(material.map); }); } });
      geometries.forEach(g => g.dispose()); sceneMaterials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
      loadedTextures.forEach(t => t.dispose());
      audio.dispose(); renderer.dispose(); renderer.domElement.remove(); latest.current.apiRef.current = null;
    };
  }, []);

  return <div className="world-canvas-wrap" ref={host}>
    {landmarks.map((landmark, i) => <button key={landmark.id} ref={el => { labels.current[i] = el; }} className={`landmark-label label-${landmark.id}`} onClick={() => props.apiRef.current?.visit(landmark.id)} aria-label={`Enter ${landmark.name}`}><span className="label-dot" style={{ background: landmark.color }}/><span>{landmark.name}<small>{landmark.subtitle}</small></span><span className="label-plus">↗</span></button>)}
    <button ref={exhibitLabel} className="landmark-label exhibit-label" onClick={() => { if (currentRoomRef.current) props.onOpen(currentRoomRef.current); }}>Explore this project <span className="label-plus">↗</span></button>
    <button ref={exitLabel} className="landmark-label exit-label" onClick={() => props.apiRef.current?.leave()}>← Back outside</button>
    <div className="you-label" ref={youLabel}>YOU<span>↓</span></div>
  </div>;
}
