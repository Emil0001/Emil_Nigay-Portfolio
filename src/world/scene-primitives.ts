import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createScenePrimitives() {
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (color: string) => {
    if (!materials.has(color))
      materials.set(
        color,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.5,
          metalness: 0.35,
          emissive: ['#51f6ef', '#b77bff', '#e9fc7a', '#ff49a9'].includes(color)
            ? color
            : '#000000',
          emissiveIntensity: 1.5,
        }),
      );
    return materials.get(color)!;
  };
  function mesh(
    geometry: THREE.BufferGeometry,
    color: string,
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const object = new THREE.Mesh(geometry, mat(color));
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(
    parent: THREE.Object3D,
    color: string,
    size: [number, number, number],
    position: [number, number, number],
    radius = 0.06,
  ) {
    return mesh(
      new RoundedBoxGeometry(...size, 2, Math.min(radius, Math.min(...size) / 2)),
      color,
      parent,
      ...position,
    );
  }
  function sphere(
    parent: THREE.Object3D,
    color: string,
    radius: number,
    position: [number, number, number],
    scale?: [number, number, number],
  ) {
    const object = mesh(new THREE.SphereGeometry(radius, 18, 14), color, parent, ...position);
    if (scale) object.scale.set(...scale);
    return object;
  }
  function cylinder(
    parent: THREE.Object3D,
    color: string,
    radius: number,
    height: number,
    position: [number, number, number],
    radiusBottom = radius,
  ) {
    return mesh(
      new THREE.CylinderGeometry(radius, radiusBottom, height, 32),
      color,
      parent,
      ...position,
    );
  }
  function ring(
    parent: THREE.Object3D,
    color: string,
    radius: number,
    tube: number,
    position: [number, number, number],
  ) {
    const object = mesh(new THREE.TorusGeometry(radius, tube, 8, 48), color, parent, ...position);
    object.rotation.x = -Math.PI / 2;
    return object;
  }
  function textSign(
    parent: THREE.Object3D,
    text: string,
    color: string,
    bg: string,
    width: number,
    height: number,
    position: [number, number, number],
  ) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 192);
    ctx.font = 'bold 80px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, 384, 100);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const object = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: texture }),
    );
    object.position.set(...position);
    parent.add(object);
    return object;
  }
  return { box, sphere, cylinder, ring, textSign };
}
