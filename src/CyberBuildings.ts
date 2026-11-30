import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type BoxItem = { p: number[]; s: number[]; ry?: number; rz?: number };
// Four authored landmarks. Repeated windows, louvers and ribs are instanced;
// ground-level geometry stays inside the shared navigation footprints.
export function createCyberBuildings(world: THREE.Group, signAnisotropy: number) {
  const cube = new THREE.BoxGeometry(1, 1, 1),
    materials = new Map<string, THREE.MeshStandardMaterial>();
  const cyan = '#51f6ef',
    violet = '#b77bff',
    orange = '#ffad76',
    yellow = '#e9fc7a';
  const rotors: THREE.Group[] = [];
  function mat(color: string, lit = false, power = 1.15) {
    const key = color + lit + power;
    if (!materials.has(key))
      materials.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          roughness: lit ? 0.38 : 0.7,
          metalness: lit ? 0.1 : 0.23,
          emissive: lit ? color : '#000000',
          emissiveIntensity: lit ? power : 0,
        }),
      );
    return materials.get(key)!;
  }
  function mesh(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    color: string,
    p: number[],
    s = [1, 1, 1],
    lit = false,
  ) {
    const m = new THREE.Mesh(geometry, mat(color, lit));
    m.position.set(p[0], p[1], p[2]);
    m.scale.set(s[0], s[1], s[2]);
    m.castShadow = !lit;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function box(
    parent: THREE.Object3D,
    color: string,
    p: number[],
    s: number[],
    lit = false,
    bevel = 0,
  ) {
    return mesh(
      parent,
      bevel
        ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(bevel, Math.min(...s) / 2))
        : cube,
      color,
      p,
      bevel ? [1, 1, 1] : s,
      lit,
    );
  }
  function batch(
    parent: THREE.Object3D,
    color: string,
    items: BoxItem[],
    lit = false,
    power = 1.15,
  ) {
    if (!items.length) return;
    const m = new THREE.InstancedMesh(cube, mat(color, lit, power), items.length);
    const dummy = new THREE.Object3D();
    items.forEach((v, i) => {
      dummy.position.set(v.p[0], v.p[1], v.p[2]);
      dummy.scale.set(v.s[0], v.s[1], v.s[2]);
      dummy.rotation.set(0, v.ry ?? 0, v.rz ?? 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.castShadow = !lit;
    m.receiveShadow = true;
    parent.add(m);
  }
  function tube(
    parent: THREE.Object3D,
    color: string,
    points: number[][],
    radius = 0.035,
    lit = false,
  ) {
    return mesh(
      parent,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
          false,
          'catmullrom',
          0.1,
        ),
        20,
        radius,
        6,
        false,
      ),
      color,
      [0, 0, 0],
      [1, 1, 1],
      lit,
    );
  }
  function cylinder(
    parent: THREE.Object3D,
    color: string,
    p: number[],
    radius: number,
    h: number,
    n = 16,
    lit = false,
  ) {
    return mesh(parent, new THREE.CylinderGeometry(radius, radius, h, n), color, p, [1, 1, 1], lit);
  }
  function ring(parent: THREE.Object3D, color: string, p: number[], radius: number, r = 0.025) {
    const m = mesh(parent, new THREE.TorusGeometry(radius, r, 6, 48), color, p, [1, 1, 1], true);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function plate(
    parent: THREE.Object3D,
    text: string,
    subtitle: string,
    color: string,
    p: number[],
    w: number,
    h: number,
    rotation = 0,
  ) {
    // Match the texture to the panel aspect ratio so letters are never stretched.
    // Large, fitted titles remain readable at overview distance; fine print is for zooming in.
    const canvas = document.createElement('canvas'),
      resolution = 2048 / Math.max(w, h);
    canvas.width = Math.round(w * resolution);
    canvas.height = Math.round(h * resolution);
    const ctx = canvas.getContext('2d')!,
      cw = canvas.width,
      ch = canvas.height;
    ctx.fillStyle = '#0a1422';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, ch * 0.012);
    ctx.strokeRect(5, 5, cw - 10, ch - 10);
    ctx.fillStyle = color;
    ctx.fillRect(cw * 0.014, ch * 0.1, cw * 0.008, ch * 0.8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let fontSize = ch * 0.63;
    ctx.font = `800 ${fontSize}px Arial, sans-serif`;
    fontSize *= Math.min(1, (cw * 0.88) / ctx.measureText(text).width);
    ctx.font = `800 ${fontSize}px Arial, sans-serif`;
    ctx.fillStyle = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.32).getStyle();
    ctx.fillText(text, cw * 0.51, ch * 0.43);
    ctx.fillStyle = '#a5bdce';
    ctx.font = `600 ${Math.min(ch * 0.115, cw / (subtitle.length * 0.7))}px Arial, sans-serif`;
    ctx.fillText(subtitle, cw * 0.51, ch * 0.84);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = signAnisotropy;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    // Sign lettering is already display-colored; keep tone mapping from washing out its contrast.
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: t, toneMapped: false }),
    );
    m.position.set(p[0], p[1], p[2]);
    m.rotation.y = rotation;
    parent.add(m);
    return m;
  }
  function building(id: string, x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.userData.project = id;
    g.name = id + ' landmark';
    world.add(g);
    return g;
  }
  function entry(g: THREE.Group, color: string, depth: number) {
    box(g, '#101925', [0, 0.69, depth / 2 + 0.022], [0.68, 1.36, 0.08], false, 0.035);
    batch(
      g,
      '#688499',
      [-1, 1].map((side) => ({ p: [side * 0.39, 0.73, depth / 2 + 0.08], s: [0.09, 1.5, 0.12] })),
    );
    box(g, color, [0, 1.49, depth / 2 + 0.093], [0.88, 0.045, 0.045], true);
    box(g, color, [0, 0.04, depth / 2 + 0.25], [0.63, 0.025, 0.27], true);
    box(g, '#2a485d', [0, 0.69, depth / 2 + 0.075], [0.52, 1.12, 0.02]);
    batch(
      g,
      color,
      [-1, 1].map((side) => ({
        p: [side * 0.265, 0.73, depth / 2 + 0.094],
        s: [0.014, 1.05, 0.02],
      })),
      true,
    );
    box(g, color, [0.46, 0.8, depth / 2 + 0.1], [0.075, 0.15, 0.025], true);
    box(g, '#708396', [0, 0.7, depth / 2 + 0.095], [0.016, 1.12, 0.014]);
  }
  function facade(
    g: THREE.Group,
    w: number,
    d: number,
    rows: number,
    cols: number,
    bottom: number,
    step: number,
    color: string,
  ) {
    const frames: BoxItem[] = [],
      glass: BoxItem[] = [],
      lit: BoxItem[] = [],
      bars: BoxItem[] = [];
    for (const face of [0, 1, 2, 3])
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const y = bottom + r * step,
            offset = (((c - (cols - 1) / 2) * (face % 2 ? d : w)) / cols) * 0.82,
            side = face === 2 || face === 3 ? -1 : 1;
          const x = face % 2 ? side * (w / 2 + 0.018) : offset,
            z = face % 2 ? offset : side * (d / 2 + 0.018),
            ww = ((face % 2 ? d : w) / cols) * 0.65;
          const s = face % 2 ? [0.06, step * 0.66, ww] : [ww, step * 0.66, 0.06];
          frames.push({ p: [x, y, z], s });
          const p = [x + (face % 2 ? side * 0.035 : 0), y, z + (face % 2 ? 0 : side * 0.035)],
            gs = face % 2 ? [0.018, step * 0.52, ww * 0.77] : [ww * 0.77, step * 0.52, 0.018];
          (c + r * 3 + face) % 5 === 0 ? glass.push({ p, s: gs }) : lit.push({ p, s: gs });
          bars.push({
            p: [p[0], y - 0.028, p[2]],
            s: face % 2 ? [0.035, 0.015, ww * 0.8] : [ww * 0.8, 0.015, 0.035],
          });
        }
    batch(g, '#172536', frames);
    batch(g, '#244253', glass);
    batch(g, color, lit, true, 0.48);
    batch(g, '#40586a', bars);
  }
  function trim(g: THREE.Group, w: number, d: number, y: number, color: string) {
    batch(
      g,
      color,
      [
        { p: [-w / 2, y, 0], s: [0.028, 0.028, d] },
        { p: [w / 2, y, 0], s: [0.028, 0.028, d] },
        { p: [0, y, -d / 2], s: [w, 0.028, 0.028] },
        { p: [0, y, d / 2], s: [w, 0.028, 0.028] },
      ],
      true,
    );
  }
  function vents(g: THREE.Group, p: number[], w: number, h: number, rotation = 0) {
    const v = new THREE.Group();
    v.position.set(p[0], p[1], p[2]);
    v.rotation.y = rotation;
    g.add(v);
    box(v, '#142333', [0, 0, 0], [w, h, 0.045]);
    const slats: BoxItem[] = [];
    for (let i = 0; i < 6; i++)
      slats.push({ p: [0, -h * 0.37 + i * h * 0.145, 0.033], s: [w * 0.85, 0.017, 0.055] });
    batch(v, '#567084', slats);
  }
  function coolingUnit(g: THREE.Group, p: number[], scale = 1) {
    const a = new THREE.Group();
    a.position.set(p[0], p[1], p[2]);
    a.scale.setScalar(scale);
    g.add(a);
    box(a, '#445b6c', [0, 0.16, 0], [0.55, 0.32, 0.58], false, 0.035);
    cylinder(a, '#142636', [0, 0.335, 0], 0.22, 0.03);
    ring(a, '#69899b', [0, 0.356, 0], 0.215, 0.008);
    const rotor = new THREE.Group();
    rotor.position.y = 0.365;
    a.add(rotor);
    rotors.push(rotor);
    for (let i = 0; i < 4; i++) {
      const blade = box(rotor, '#3a586d', [0.085, 0.005, 0], [0.19, 0.013, 0.05]);
      blade.rotation.y = (i * Math.PI) / 2;
      blade.position.set(
        Math.cos((i * Math.PI) / 2) * 0.085,
        0.005,
        Math.sin((i * Math.PI) / 2) * 0.085,
      );
    }
    vents(a, [0, 0.17, 0.303], 0.4, 0.21);
  }
  function hazard(g: THREE.Group, p: number[], w: number) {
    box(g, '#22323f', p, [w, 0.11, 0.018]);
    const stripes: BoxItem[] = [];
    for (let i = 0; i < 6; i++)
      stripes.push({
        p: [p[0] - w * 0.38 + i * w * 0.15, p[1], p[2] + 0.012],
        s: [w * 0.06, 0.09, 0.013],
        rz: -0.4,
      });
    batch(g, '#d3bc63', stripes);
  }

  // Rinae / research atelier: terraced skin, framed windows, balconies and reactor.
  const rinae = building('rinae', -3.3, -1.9);
  box(rinae, '#38445d', [0, 1.38, 0], [2.5, 2.76, 2.24], false, 0.065);
  facade(rinae, 2.5, 2.24, 3, 5, 1.7, 0.35, '#af83df');
  batch(
    rinae,
    '#677386',
    [-1, 1].flatMap((side) => [
      { p: [side * 1.21, 1.41, 1.145], s: [0.105, 2.68, 0.12] },
      { p: [side * 1.21, 1.41, -1.145], s: [0.105, 2.68, 0.12] },
    ]),
  );
  for (const y of [0.18, 1.48, 2.83]) {
    box(rinae, '#546077', [0, y, 0], [2.8, 0.13, 2.49], false, 0.025);
    trim(rinae, 2.73, 2.42, y + 0.072, violet);
  }
  box(rinae, '#202d42', [-0.31, 3.13, -0.19], [1.63, 0.5, 1.57], false, 0.055);
  vents(rinae, [-0.31, 3.13, 0.61], 1.28, 0.3);
  coolingUnit(rinae, [0.86, 2.91, -0.54], 0.62);
  coolingUnit(rinae, [-0.97, 2.91, -0.7], 0.57);
  entry(rinae, violet, 2.24);
  plate(rinae, 'RINAE', 'LANGUAGE SYSTEMS / 01', violet, [0, 2.57, 1.263], 1.98, 0.48);
  vents(rinae, [-0.81, 0.91, 1.153], 0.43, 0.45);
  plate(rinae, 'LEARN', 'ONLINE', '#87d4dd', [0.84, 0.85, 1.17], 0.4, 0.47);
  // A side terrace fits into the upper storey without narrowing the walkway below.
  box(rinae, '#31485b', [1.25, 1.43, 0], [0.28, 0.08, 1.92]);
  batch(
    rinae,
    '#668197',
    [-0.7, 0, 0.7].map((z) => ({ p: [1.35, 1.7, z], s: [0.025, 0.5, 0.025] })),
  );
  box(rinae, violet, [1.35, 1.94, 0], [0.025, 0.025, 1.8], true);
  tube(
    rinae,
    '#788ba0',
    [
      [-1.275, 0.4, -0.72],
      [-1.275, 2.25, -0.72],
      [-1.14, 2.63, -0.72],
    ],
    0.037,
  );
  tube(
    rinae,
    '#536d82',
    [
      [-1.29, 0.4, -0.46],
      [-1.29, 1.16, -0.46],
      [-1.29, 1.35, -0.7],
    ],
    0.027,
  );
  const orbit = new THREE.Group();
  orbit.position.set(-0.3, 3.55, -0.18);
  rinae.add(orbit);
  cylinder(orbit, '#263b4f', [0, -0.17, 0], 0.33, 0.13);
  ring(orbit, violet, [0, -0.08, 0], 0.37, 0.025);
  const orbitRing = ring(orbit, '#f17abc', [0, 0.16, 0], 0.53, 0.02);
  orbitRing.rotation.x = 0.58;
  mesh(orbit, new THREE.IcosahedronGeometry(0.18, 1), '#bc92ee', [0, 0.16, 0], [1, 1, 1], true);

  // FineTeacher / a corporate tower with a skeletal outer frame and service spine.
  const fine = building('fineteacher', 1.65, -3.2);
  box(fine, '#3b4a61', [0, 1.71, 0], [2.26, 3.42, 1.9], false, 0.055);
  facade(fine, 2.26, 1.9, 5, 4, 1.72, 0.315, '#ddb17d');
  batch(
    fine,
    '#75828e',
    [-1, 1].flatMap((side) => [
      { p: [side * 1.16, 1.75, 1], s: [0.14, 3.5, 0.14] },
      { p: [side * 1.16, 1.75, -1], s: [0.14, 3.5, 0.14] },
    ]),
  );
  for (const y of [0.2, 1.53, 3.47]) {
    box(fine, '#57667a', [0, y, 0], [2.54, 0.11, 2.12]);
    trim(fine, 2.47, 2.05, y + 0.061, orange);
  }
  // Cantilevered communication crown, mechanical cooling deck, ladder and cables.
  box(fine, '#26354a', [-0.23, 3.78, -0.15], [1.55, 0.51, 1.38], false, 0.045);
  box(fine, '#728492', [-0.23, 4.07, -0.15], [1.79, 0.07, 1.53]);
  trim(fine, 1.75, 1.49, 4.113, orange);
  coolingUnit(fine, [0.91, 3.54, -0.46], 0.55);
  coolingUnit(fine, [-0.68, 4.13, -0.16], 0.58);
  cylinder(fine, '#7d929f', [0.02, 4.32, -0.4], 0.035, 0.53);
  mesh(fine, new THREE.IcosahedronGeometry(0.055), '#ff6b96', [0.02, 4.61, -0.4], [1, 1, 1], true);
  entry(fine, orange, 1.9);
  plate(fine, 'FINETEACHER', 'EDUCATION / CONNECTED', orange, [0, 3.18, 1.071], 2.1, 0.5);
  box(fine, '#263b4f', [0.93, 1.94, 1.045], [0.3, 2.04, 0.16]);
  batch(
    fine,
    orange,
    Array.from({ length: 9 }, (_, i) => ({
      p: [0.945, 1.14 + i * 0.19, 1.137],
      s: [0.2, 0.035, 0.025],
    })),
    true,
    0.6,
  );
  for (const x of [-0.86, -0.69]) box(fine, '#a1aeb4', [x, 2.04, -1.025], [0.023, 2.6, 0.03]);
  batch(
    fine,
    '#5c798b',
    Array.from({ length: 13 }, (_, i) => ({
      p: [-0.775, 0.81 + i * 0.2, -1.04],
      s: [0.2, 0.025, 0.05],
    })),
  );
  tube(
    fine,
    '#435d71',
    [
      [1.19, 0.34, -0.69],
      [1.19, 2.8, -0.69],
      [1.19, 3.54, -0.36],
    ],
    0.055,
  );
  vents(fine, [-0.82, 0.82, 0.991], 0.42, 0.49);
  const banner = new THREE.Group();
  banner.position.set(-1.02, 2.17, 1.06);
  fine.add(banner);
  box(banner, '#142638', [0, 0, 0], [0.28, 0.92, 0.14]);
  plate(banner, 'FT', 'AI', '#ffbd86', [0, 0, 0.078], 0.23, 0.83);

  // Wiki / an octagonal secure vault. Deep armor, vents, telemetry and radar crown.
  const wiki = building('wiki', 3.55, 0.9);
  cylinder(wiki, '#2b4357', [0, 1.25, 0], 1.0, 2.5, 8);
  cylinder(wiki, '#496476', [0, 0.12, 0], 1.075, 0.2, 8);
  cylinder(wiki, '#496476', [0, 2.54, 0], 1.075, 0.17, 8);
  ring(wiki, cyan, [0, 2.64, 0], 1.035, 0.022);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (i === 0) continue;
    const shell = new THREE.Group();
    shell.position.set(Math.sin(a) * 0.93, 0, Math.cos(a) * 0.93);
    shell.rotation.y = a;
    wiki.add(shell);
    box(shell, '#38566c', [0, 1.26, 0.025], [0.58, 2.13, 0.16], false, 0.025);
    vents(shell, [0, 1.75, 0.119], 0.39, 0.47);
    box(shell, '#152b3b', [0, 0.85, 0.13], [0.34, 0.68, 0.017]);
    batch(
      shell,
      cyan,
      Array.from({ length: 4 }, (_, j) => ({
        p: [0, 0.61 + j * 0.15, 0.145],
        s: [0.2, 0.027, 0.013],
      })),
      true,
      0.65,
    );
    hazard(shell, [0, 0.36, 0.13], 0.38);
  }
  entry(wiki, cyan, 2.05);
  plate(wiki, 'WIKI / SEC', 'SECURE SYSTEMS / 03', cyan, [0, 2.18, 1.07], 1.6, 0.42);
  const radar = new THREE.Group();
  radar.position.set(0, 2.86, 0);
  wiki.add(radar);
  cylinder(radar, '#405e74', [0, -0.08, 0], 0.43, 0.28, 12);
  ring(radar, cyan, [0, 0.09, 0], 0.55, 0.018);
  const receiver = ring(radar, '#78b9d9', [0, 0.32, 0], 0.51, 0.028);
  receiver.rotation.x = 0.65;
  mesh(radar, new THREE.IcosahedronGeometry(0.17, 1), cyan, [0, 0.31, 0], [1, 1, 1], true);
  for (const x of [-0.78, 0.78]) {
    box(wiki, '#55798b', [x, 2.89, 0], [0.045, 0.59, 0.045]);
    box(wiki, cyan, [x, 3.19, 0], [0.067, 0.035, 0.067], true);
  }
  tube(
    wiki,
    '#617d8d',
    [
      [0.56, 0.28, -0.78],
      [0.56, 2.13, -0.78],
      [0.22, 2.55, -0.78],
    ],
    0.044,
  );

  // Glotr / layered night-market frontage, rooftop cargo and illuminated canopy.
  const glotr = building('glotr', -2.4, 3.7);
  box(glotr, '#455258', [0, 1.08, 0], [2.43, 2.16, 1.64], false, 0.055);
  batch(
    glotr,
    '#70818b',
    [-1, 1].map((side) => ({ p: [side * 1.13, 1.1, 0.84], s: [0.13, 2.17, 0.13] })),
  );
  entry(glotr, yellow, 1.64);
  for (const x of [-0.85, 0.85]) {
    box(glotr, '#142637', [x, 0.97, 0.868], [0.55, 1.08, 0.08]);
    box(glotr, '#244f60', [x, 0.98, 0.919], [0.45, 0.91, 0.018]);
    batch(
      glotr,
      '#688999',
      Array.from({ length: 3 }, (_, i) => ({
        p: [x, 0.64 + i * 0.29, 0.94],
        s: [0.5, 0.022, 0.03],
      })),
    );
    batch(
      glotr,
      '#90ad76',
      [-0.12, 0.11].flatMap((dx, j) =>
        Array.from({ length: 3 }, (_, i) => ({
          p: [x + dx, 0.76 + i * 0.28, 0.944],
          s: [0.14, 0.16 + j * 0.025, 0.025],
        })),
      ),
      true,
      0.25,
    );
  }
  box(glotr, '#273b4a', [0, 1.74, 1.13], [2.62, 0.13, 0.62]);
  trim(glotr, 2.62, 0.62, 1.818, yellow);
  for (const x of [-1.14, 1.14]) cylinder(glotr, '#597685', [x, 0.73, 1.49], 0.038, 1.46);
  const slats: BoxItem[] = [];
  for (let i = 0; i < 13; i++)
    slats.push({ p: [-1.15 + i * 0.19, 1.81, 1.13], s: [0.055, 0.08, 0.57] });
  batch(glotr, '#5a6b70', slats);
  box(glotr, '#1c2c3c', [0, 2.43, -0.07], [2.51, 0.44, 1.75], false, 0.025);
  plate(glotr, 'GLOTR.UZ', 'NIGHT MARKET / 04', yellow, [0, 2.42, 0.844], 2.28, 0.44);
  trim(glotr, 2.6, 1.87, 2.69, yellow);
  box(glotr, '#5a696e', [-0.62, 2.83, -0.2], [0.77, 0.34, 0.82]);
  vents(glotr, [-0.62, 2.83, 0.221], 0.55, 0.22);
  coolingUnit(glotr, [0.72, 2.72, -0.3], 0.71);
  hazard(glotr, [-0.62, 3.04, 0.23], 0.54);
  for (const x of [-1.24, 1.24])
    tube(
      glotr,
      '#758d96',
      [
        [x, 0.25, -0.6],
        [x, 1.91, -0.6],
        [x, 2.71, -0.2],
      ],
      0.034,
    );
  plate(glotr, 'OPEN', '24 / 7', yellow, [-1.06, 1.09, 0.96], 0.21, 0.43);
  return {
    rinae,
    fine,
    wiki,
    glotr,
    update(time: number, reduced: boolean) {
      if (reduced) return;
      orbit.rotation.y = time * 0.00035;
      radar.rotation.y = time * 0.00045;
      rotors.forEach((rotor, i) => {
        rotor.rotation.y = time * 0.002 + i;
      });
    },
  };
}
