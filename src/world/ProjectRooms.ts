import * as THREE from 'three';
import { projects } from '../data';
import type { ProjectId } from '../data';
import { sideMonitor } from '../world-layout';
import { createScenePrimitives } from './scene-primitives';

export function createProjectRooms(scene: THREE.Scene, anisotropy: number, isAlive: () => boolean) {
  const { box, sphere, cylinder, ring, textSign } = createScenePrimitives();
  // Each doorway leads to a separate, walkable 3D exhibition room.
  const rooms = new Map<
    ProjectId,
    { group: THREE.Group; floor: THREE.Mesh; screens: THREE.Object3D[]; exit: THREE.Object3D }
  >();
  const textureLoader = new THREE.TextureLoader();
  function buildRoom(id: ProjectId) {
    const cached = rooms.get(id);
    if (cached) return cached;
    const project = projects.find((p) => p.id === id)!;
    const group = new THREE.Group();
    scene.add(group);
    group.visible = false;
    const floor = box(group, '#18233b', [11.8, 0.38, 9.5], [0, -0.2, 0], 0.18);
    box(group, project.color, [11.8, 4.4, 0.25], [0, 2, -4.5], 0.12);
    box(group, project.color, [0.25, 4.4, 9.5], [-5.75, 2, 0], 0.12);
    for (let i = 0; i < 16; i++)
      box(group, '#31435c', [11.35, 0.014, 0.025], [0, 0.002, -4.1 + i * 0.56], 0.004);
    for (const x of [-5.1, 5.1]) {
      cylinder(group, '#435674', 0.15, 3.85, [x, 1.95, -3.9]);
      sphere(group, '#51f6ef', 0.29, [x, 3.96, -3.9]);
    }
    textSign(group, project.name, project.ink, project.color, 4.5, 0.64, [0, 3.62, -4.34]);
    textSign(
      group,
      id === 'rinae'
        ? 'LEARNING SYSTEM / ONLINE'
        : id === 'wiki'
          ? 'SECURITY SYSTEM / ONLINE'
          : id === 'glotr'
            ? 'COMMERCE SYSTEM / ONLINE'
            : 'EDUCATION SYSTEM / ONLINE',
      project.ink,
      project.color,
      3.8,
      0.2,
      [0, 3.04, -4.33],
    );
    const screens: THREE.Object3D[] = [];
    function framedImage(src: string, x: number, z: number, rotation: number, width: number) {
      const stand = new THREE.Group();
      stand.position.set(x, 1.8, z);
      stand.rotation.y = rotation;
      group.add(stand);
      box(stand, '#293e58', [width + 0.2, width / 1.8 + 0.2, 0.17], [0, 0, 0], 0.075);
      const material = new THREE.MeshBasicMaterial({ color: '#fffdf5' });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 1.8), material);
      screen.position.z = 0.1;
      stand.add(screen);
      textureLoader.load(src, (texture) => {
        if (!isAlive()) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = anisotropy;
        material.map = texture;
        material.needsUpdate = true;
      });
      screens.push(stand);
      return stand;
    }
    framedImage(project.images[0].src, 0, -3.8, 0, 4.8);
    if (project.images[1]) {
      // The left wall faces +X: keep the frame parallel to it, with clearance
      // between its back and the wall's inner face at x = -5.625.
      box(group, '#293e58', [0.06, 0.4, 0.6], [-5.595, 1.8, sideMonitor.z], 0.015);
      framedImage(
        project.images[1].src,
        sideMonitor.x,
        sideMonitor.z,
        sideMonitor.rotation,
        sideMonitor.width,
      );
    }
    box(group, '#273c54', [5.4, 0.16, 1.1], [0, 0.6, -3.02]);
    for (const x of [-2.2, 2.2]) box(group, '#425c73', [0.14, 0.66, 0.72], [x, 0.25, -3.02]);
    const rug = box(
      group,
      id === 'rinae'
        ? '#2c2244'
        : id === 'wiki'
          ? '#14364a'
          : id === 'glotr'
            ? '#343b21'
            : '#3a2935',
      [5.8, 0.028, 3.65],
      [0.4, 0.015, 0.3],
      0.1,
    );
    rug.receiveShadow = true;
    for (let i = 0; i < 3; i++)
      box(group, '#51f6ef', [5.1, 0.007, 0.04], [0.4, 0.034, -1.1 + i * 1.42], 0.01);
    if (id === 'rinae' || id === 'fineteacher') {
      // Shelves of books and a sculptural letter / idea board.
      box(group, '#27324b', [1.5, 2.5, 0.55], [4.65, 1.3, -3.4]);
      for (let shelf = 0; shelf < 3; shelf++) {
        box(group, '#455875', [1.4, 0.08, 0.59], [4.65, 0.6 + shelf * 0.73, -3.38]);
        for (let b = 0; b < 6; b++)
          box(
            group,
            ['#b77bff', '#e9fc7a', '#51f6ef', '#ff49a9'][b % 4],
            [0.15, 0.45 + (b % 2) * 0.1, 0.35],
            [4.07 + b * 0.21, 0.3 + shelf * 0.73, -3.27],
            0.015,
          );
      }
      const board = box(group, '#101c31', [1.5, 1.3, 0.12], [3.5, 1.55, 0.8]);
      screens.push(board);
      textSign(
        group,
        id === 'rinae' ? 'RINAE / LAB' : 'FT / AI',
        '#b77bff',
        '#101c31',
        1.2,
        0.46,
        [3.5, 1.7, 0.88],
      );
      for (const x of [3, 4]) cylinder(group, '#485775', 0.035, 1.8, [x, 0.85, 0.8]);
      const stool = cylinder(group, '#364b62', 0.38, 0.16, [-2.35, 0.45, 0.4]);
      stool.receiveShadow = true;
      for (const x of [-2.57, -2.13]) cylinder(group, '#485775', 0.04, 0.4, [x, 0.2, 0.4]);
    } else if (id === 'wiki') {
      for (const x of [3.5, 4.6]) {
        box(group, '#1c314a', [0.84, 2.35, 0.85], [x, 1.22, -2.5]);
        for (let row = 0; row < 6; row++) {
          box(group, '#315577', [0.65, 0.2, 0.04], [x, 0.37 + row * 0.34, -2.04]);
          sphere(group, '#51f6ef', 0.036, [x + 0.22, 0.37 + row * 0.34, -2]);
        }
      }
      const globe = sphere(group, '#1b667a', 0.55, [3.4, 1.3, 0.8]);
      ring(group, '#51f6ef', 0.62, 0.027, [3.4, 1.3, 0.8]).rotation.x = 0.4;
      cylinder(group, '#33546c', 0.25, 0.65, [3.4, 0.47, 0.8]);
      screens.push(globe);
    } else {
      for (let i = 0; i < 5; i++) {
        const crate = box(
          group,
          ['#34475e', '#29394e', '#435773'][i % 3],
          [0.82, 0.65, 0.76],
          [3.9 + (i % 2) * 0.87, 0.34 + Math.floor(i / 2) * 0.65, -2.4],
        );
        box(crate, '#e9fc7a', [0.1, 0.66, 0.765], [0, 0, 0], 0.01);
      }
      const stand = box(group, '#30415b', [2, 0.7, 0.8], [3.35, 0.38, 0.95]);
      screens.push(stand);
      for (let i = 0; i < 5; i++)
        sphere(group, ['#ff49a9', '#e9fc7a', '#b77bff'][i % 3], 0.18, [2.65 + i * 0.32, 0.94, 0.9]);
    }
    for (const [x, z] of [
      [-4.5, 2.8],
      [4.6, 3.2],
    ]) {
      cylinder(group, '#293a51', 0.36, 0.85, [x, 0.43, z]);
      ring(group, project.ink, 0.36, 0.022, [x, 0.88, z]);
      cylinder(group, '#425772', 0.25, 0.32, [x, 1.05, z]);
    }
    for (const x of [-5.48, 5.48])
      box(group, project.ink, [0.035, 0.045, 8.9], [x, 0.035, 0], 0.01);
    box(group, project.ink, [11.0, 0.035, 0.045], [0, 0.035, -4.28], 0.01);
    const exit = cylinder(group, '#284857', 0.68, 0.055, [0, 0.04, 3.7]);
    ring(group, '#51f6ef', 0.72, 0.027, [0, 0.09, 3.7]);
    const info = { group, floor, screens, exit };
    rooms.set(id, info);
    return info;
  }

  return { rooms, buildRoom };
}
