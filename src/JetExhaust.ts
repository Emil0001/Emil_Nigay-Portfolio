import * as THREE from 'three';

// A flowing plasma flame attached to the nozzle's local -Y axis. Shader motion
// keeps both engines inexpensive; all resources use the world's mesh cleanup.
export function createJetExhaust(engine: THREE.Group, phase: number) {
  const geometry = new THREE.CylinderGeometry(1, 0, 1, 24, 24, true);
  geometry.translate(0, -0.5, 0);
  const uniforms = {
    uTime: { value: phase },
    uPhase: { value: phase },
    uPower: { value: 1 },
    uCore: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uPhase, uPower;
      varying vec3 vLocal, vNormal, vView;
      void main() {
        vec3 p = position;
        float travel = -p.y;
        float angle = atan(p.z, p.x);
        float ripple = sin(travel * 22.0 - uTime * 19.0 + angle * 3.0 + uPhase);
        ripple += 0.5 * sin(travel * 37.0 - uTime * 27.0 - angle * 5.0);
        p.xz *= 1.0 + ripple * 0.13 * smoothstep(0.0, 0.3, travel);
        p.x += sin(travel * 9.0 - uTime * 13.0 + uPhase) * travel * travel * 0.15;
        p.z += cos(travel * 12.0 - uTime * 11.0 + uPhase) * travel * travel * 0.13;
        p.y *= uPower;
        vLocal = vec3(position.x, travel, position.z);
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform float uTime, uPhase, uCore;
      varying vec3 vLocal, vNormal, vView;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                       mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                       mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main() {
        float travel = vLocal.y;
        vec3 flow = vec3(vLocal.x * 5.0, travel * 8.0 - uTime * 7.0 + uPhase, vLocal.z * 5.0);
        float turbulence = noise(flow) * 0.65 + noise(flow * 2.2) * 0.35;
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float tongues = 1.0 - smoothstep(0.53 + turbulence * 0.35, 1.0, travel);
        float strength = (0.3 + turbulence * 0.7) * tongues;
        float core = pow(facing, 2.0) * (1.0 - smoothstep(0.0, 0.72, travel));
        vec3 color = mix(vec3(0.04, 0.48, 1.0), vec3(0.3, 1.2, 1.45), facing);
        color = mix(color, vec3(1.6, 2.0, 1.85), max(core, uCore * 0.78));
        float heat = smoothstep(0.28, 0.82, travel) * (0.35 + turbulence * 0.65);
        color = mix(color, vec3(1.8, 0.32, 0.035), heat * (1.0 - uCore));
        float alpha = strength * mix(0.45, 0.8, facing) * mix(1.0, 0.7, uCore);
        gl_FragColor = vec4(color * (1.15 + turbulence * 0.6), alpha);
      }
    `,
  });
  const flame = new THREE.Mesh(geometry, material);
  flame.name = 'Turbulent jet flame';
  flame.position.y = -0.586;
  flame.scale.set(0.19, 1.16, 0.19);
  flame.frustumCulled = false;
  engine.add(flame);
  const coreMaterial = material.clone();
  coreMaterial.uniforms.uCore.value = 1;
  const core = new THREE.Mesh(geometry, coreMaterial);
  core.name = 'White-hot exhaust core';
  core.position.y = -0.587;
  core.scale.set(0.095, 0.58, 0.095);
  core.frustumCulled = false;
  engine.add(core);

  const sparkMaterial = new THREE.MeshBasicMaterial({
    color: '#ffb65b',
    toneMapped: false,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), sparkMaterial, 24);
  sparks.name = 'Streaming exhaust sparks';
  sparks.frustumCulled = false;
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  engine.add(sparks);
  const dummy = new THREE.Object3D();
  const shaders = [material, coreMaterial];

  return {
    update(time: number, reduced: boolean) {
      const t = reduced ? phase : time * 0.001;
      const power = reduced
        ? 1
        : 1 + Math.sin(t * 8.7 + phase) * 0.1 + Math.sin(t * 17.3 + phase) * 0.035;
      for (const shader of shaders) {
        shader.uniforms.uTime.value = t;
        shader.uniforms.uPower.value = power;
      }
      sparks.visible = !reduced;
      if (reduced) return;
      for (let i = 0; i < sparks.count; i++) {
        const life = (t * (1.4 + (i % 5) * 0.12) + i * 0.618 + phase) % 1;
        const angle = i * 2.4 + Math.sin(t * 3 + i) * 0.25;
        const spread = 0.08 + life * 0.2;
        dummy.position.set(Math.cos(angle) * spread, -0.62 - life * 1.65, Math.sin(angle) * spread);
        const size = 0.018 * Math.sin(life * Math.PI);
        dummy.scale.set(size, size * (2.5 + life * 2), size);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    },
  };
}
