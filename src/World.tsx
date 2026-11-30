import { useLanguage } from './i18n/LanguageProvider';
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createScenePrimitives } from './world/scene-primitives';
import { createProjectRooms } from './world/ProjectRooms';
import { canTravel, findPath, moveWithCollisions, surfaceHeight } from './navigation';
import type { Point } from './navigation';
import { doorways, roomArea } from './world-layout';
import { createCyberDistrict } from './CyberDistrict';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createWorldAudio } from './WorldAudio';
import type { PanelId, ProjectId } from './data';
export interface WorldApi {
  zoom: (direction: number) => void;
  reset: () => void;
  visit: (id: ProjectId) => void;
  leave: () => void;
  stop: () => void;
  sound: () => boolean;
}
interface Props {
  night: boolean;
  reducedMotion: boolean;
  paused: boolean;
  onOpen: (id: PanelId) => void;
  onReady: () => void;
  onError: () => void;
  onRoomChange: (id: ProjectId | null) => void;
  onCollect: (count: number) => void;
  apiRef: RefObject<WorldApi | null>;
}
const landmarks: {
  id: ProjectId;
  name: string;
  subtitle: string;
  color: string;
  position: [number, number, number];
}[] = [
  {
    id: 'rinae',
    name: 'Rinae Korean',
    subtitle: '01 / LEARNING LAB',
    color: '#b77bff',
    position: [-3.3, 4.35, -1.9],
  },
  {
    id: 'fineteacher',
    name: 'FineTeacher',
    subtitle: '02 / EDUCATION TOWER',
    color: '#ffac70',
    position: [1.65, 4.85, -3.2],
  },
  {
    id: 'wiki',
    name: 'Wiki Security',
    subtitle: '03 / DATA VAULT',
    color: '#51f6ef',
    position: [3.55, 3.65, 0.9],
  },
  {
    id: 'glotr',
    name: 'Glotr.uz',
    subtitle: '04 / NIGHT MARKET',
    color: '#e9fc7a',
    position: [-2.4, 3.4, 3.7],
  },
];
export default function World(props: Props) {
  const { t } = useLanguage();
  const translation = useRef(t);
  translation.current = t;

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
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      latest.current.onError();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, root.clientWidth < 700 ? 1.35 : 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute(
      'aria-label',
      translation.current(
        'An explorable cyberpunk city district. Click the ground to move the guide, drag to rotate, or choose a labeled building to explore a project.',
      ),
    );
    renderer.domElement.setAttribute('role', 'img');
    root.prepend(renderer.domElement);
    let alive = true;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080c1b');
    scene.fog = new THREE.FogExp2('#080c1b', 0.014);
    const audio = createWorldAudio();
    const camera = new THREE.OrthographicCamera(-10, 10, 8, -8, 0.1, 100);
    camera.position.set(10, 11, 17);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.35, 0);
    controls.enableDamping = !latest.current.reducedMotion;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minZoom = 0.75;
    controls.maxZoom = 2.5;
    controls.zoomSpeed = 0.55;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = 1.12;
    controls.rotateSpeed = 0.65;
    controls.update();
    controls.saveState();
    const hemi = new THREE.HemisphereLight('#95b8eb', '#402456', 2.3);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#a9c7ff', 3.2);
    sun.position.set(-6, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(
      root.clientWidth < 700 ? 1024 : 2048,
      root.clientWidth < 700 ? 1024 : 2048,
    );
    Object.assign(sun.shadow.camera, {
      left: -13,
      right: 13,
      top: 13,
      bottom: -13,
      near: 0.5,
      far: 45,
    });
    sun.shadow.normalBias = 0.045;
    sun.shadow.bias = -0.0003;
    scene.add(sun);
    const fill = new THREE.DirectionalLight('#ed67ce', 2);
    fill.position.set(6, 4, -5);
    scene.add(fill);
    const { box, sphere, cylinder, ring } = createScenePrimitives();
    const district = createCyberDistrict(scene, renderer.capabilities.getMaxAnisotropy());
    const {
      world,
      scenery,
      shadow,
      walkSurfaces,
      rinae,
      fine,
      wiki,
      glotr,
      mailbox,
      signpost,
      sparks,
    } = district;
    let collectedCount = 0;
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.36, 0.4, 1.15);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const { rooms, buildRoom } = createProjectRooms(
      scene,
      renderer.capabilities.getMaxAnisotropy(),
      () => alive,
    );
    // An original courier robot with a luminous visor and backpack power cell.
    const guide = new THREE.Group();
    guide.position.set(0, 0.07, 1.2);
    world.add(guide);
    const body = new THREE.Group();
    guide.add(body);
    box(body, '#344d68', [0.36, 0.36, 0.26], [0, 0.4, 0], 0.07);
    box(body, '#7585a2', [0.39, 0.3, 0.33], [0, 0.72, 0], 0.07);
    box(body, '#0a1b2f', [0.34, 0.14, 0.04], [0, 0.75, 0.17], 0.025);
    for (const x of [-0.085, 0.085])
      box(body, '#51f6ef', [0.045, 0.045, 0.018], [x, 0.75, 0.2], 0.012);
    cylinder(body, '#536780', 0.02, 0.15, [0.12, 0.92, 0]);
    sphere(body, '#ff49a9', 0.035, [0.12, 1.02, 0]);
    box(body, '#273b52', [0.26, 0.31, 0.14], [0, 0.4, -0.2], 0.035);
    box(body, '#e9fc7a', [0.15, 0.12, 0.025], [0, 0.42, -0.285], 0.01);
    box(body, '#51f6ef', [0.14, 0.03, 0.015], [0, 0.44, 0.14], 0.005);
    const scarf = ring(body, '#b77bff', 0.15, 0.018, [0, 0.59, 0]);
    const scarfTail = box(body, '#b77bff', [0.04, 0.17, 0.03], [0.16, 0.48, -0.08], 0.008);
    const legs = [-0.095, 0.095].map((x) =>
      box(guide, '#536582', [0.115, 0.16, 0.2], [x, 0.11, 0.04], 0.025),
    );
    const arms = [-0.24, 0.24].map((x) =>
      box(body, '#6e829e', [0.095, 0.22, 0.12], [x, 0.4, 0.025], 0.03),
    );
    const destination = ring(world, '#e9fc7a', 0.24, 0.027, [0, 0.12, 1.2]);
    destination.visible = false;
    const targetHalo = ring(world, '#51f6ef', 0.37, 0.014, [0, 0.12, 1.2]);
    targetHalo.visible = false;
    let walking: Point[] = [];
    let currentRoom: ProjectId | null = null;
    let pendingRoom: ProjectId | null = null;
    let transitionTimer: ReturnType<typeof setTimeout> | null = null;
    let speed = 0;
    let outsidePosition: Point = { x: 0, z: 1.2 };
    function enter(id: ProjectId) {
      if (currentRoom) rooms.get(currentRoom)!.group.visible = false;
      outsidePosition = { x: guide.position.x, z: guide.position.z };
      walking = [];
      pendingRoom = null;
      currentRoom = id;
      currentRoomRef.current = id;
      const room = buildRoom(id);
      room.group.visible = true;
      renderer.shadowMap.needsUpdate = true;
      world.visible = false;
      scenery.visible = false;
      shadow.visible = false;
      room.group.add(guide);
      guide.position.set(0, 0.07, 2.3);
      guide.rotation.y = Math.PI;
      controls.target.set(0, 0.6, -0.2);
      camera.position.set(9, 10, 15);
      camera.zoom = 1.16;
      resize();
      camera.updateProjectionMatrix();
      controls.update();
      root.dataset.room = id;
      delete root.dataset.traveling;
      delete root.dataset.transitioning;
      latest.current.onRoomChange(id);
      // Paint the room before showing its information; it remains explorable after closing.
      composer.render();
      latest.current.onOpen(id);
      audio.chime();
    }
    function leave() {
      cancelJourney();
      if (!currentRoom) return;
      rooms.get(currentRoom)!.group.visible = false;
      world.add(guide);
      guide.position.set(outsidePosition.x, 0.07, outsidePosition.z);
      currentRoom = null;
      currentRoomRef.current = null;
      pendingRoom = null;
      walking = [];
      world.visible = true;
      scenery.visible = true;
      shadow.visible = true;
      renderer.shadowMap.needsUpdate = true;
      controls.reset();
      camera.zoom = 1;
      camera.updateProjectionMatrix();
      resize();
      delete root.dataset.room;
      latest.current.onRoomChange(null);
    }
    function visit(id: ProjectId) {
      if (currentRoom) leave();
      cancelJourney();
      walking = findPath({ x: guide.position.x, z: guide.position.z }, doorways[id]);
      if (!walking.length) return;
      pendingRoom = id;
      root.dataset.traveling = id;
      destination.position.set(doorways[id].x, 0.09, doorways[id].z);
      targetHalo.position.copy(destination.position);
      destination.visible = targetHalo.visible = true;
    }
    function cancelJourney() {
      if (transitionTimer) {
        clearTimeout(transitionTimer);
        transitionTimer = null;
      }
      pendingRoom = null;
      walking = [];
      delete root.dataset.traveling;
      delete root.dataset.transitioning;
    }
    function finishWalk() {
      if (
        pendingRoom &&
        !transitionTimer &&
        Math.hypot(
          guide.position.x - doorways[pendingRoom].x,
          guide.position.z - doorways[pendingRoom].z,
        ) < 0.1
      ) {
        const id = pendingRoom;
        root.dataset.transitioning = 'true';
        transitionTimer = setTimeout(
          () => {
            transitionTimer = null;
            enter(id);
          },
          latest.current.reducedMotion ? 0 : 280,
        );
      }
    }
    const interactive = [rinae, fine, wiki, glotr, mailbox, signpost];
    const pointer = new THREE.Vector2(),
      raycaster = new THREE.Raycaster();
    let down: {
      x: number;
      y: number;
    } | null = null;
    let hovered: THREE.Object3D | null = null;
    function ray(event: PointerEvent) {
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        (-(event.clientY - bounds.top) / bounds.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
    }
    function projectHit() {
      const hit = raycaster.intersectObjects(
        currentRoom
          ? [...rooms.get(currentRoom)!.screens, rooms.get(currentRoom)!.exit]
          : [...interactive, ...sparks.filter((s) => !s.collected).map((s) => s.object)],
        true,
      )[0];
      if (!hit) return null;
      if (currentRoom) return hit.object;
      let object: THREE.Object3D | null = hit.object;
      while (object && !object.userData.project && object.userData.spark === undefined)
        object = object.parent;
      return object;
    }
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      ray(e);
      hovered = projectHit();
      renderer.domElement.style.cursor = down ? 'grabbing' : hovered ? 'pointer' : 'grab';
    };
    const onCancel = () => {
      down = null;
      renderer.domElement.style.cursor = 'grab';
    };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
        onCancel();
        return;
      }
      onCancel();
      ray(e);
      const hit = projectHit();
      if (hit) {
        if (currentRoom) {
          if (hit === rooms.get(currentRoom)!.exit) leave();
          else latest.current.onOpen(currentRoom);
          return;
        }
        if (hit.userData.spark !== undefined) {
          const spark = sparks[hit.userData.spark];
          cancelJourney();
          walking = findPath(
            { x: guide.position.x, z: guide.position.z },
            { x: spark.x, z: spark.z },
          );
          return;
        }
        const id = hit.userData.project as PanelId;
        if (id === 'about' || id === 'contact' || id === 'resume') latest.current.onOpen(id);
        else visit(id);
        return;
      }
      const land = raycaster.intersectObjects(
        currentRoom ? [rooms.get(currentRoom)!.floor] : walkSurfaces,
      )[0];
      if (land) {
        cancelJourney();
        const target = { x: land.point.x, z: land.point.z };
        walking = findPath(
          { x: guide.position.x, z: guide.position.z },
          target,
          currentRoom ? roomArea(currentRoom) : undefined,
        );
        if (walking.length) {
          destination.position.set(target.x, surfaceHeight(target) + 0.025, target.z);
          targetHalo.position.copy(destination.position);
          destination.visible = targetHalo.visible = true;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointercancel', onCancel);
    renderer.domElement.addEventListener('pointerleave', onCancel);
    const keys = new Set<string>();
    const keydown = (e: KeyboardEvent) => {
      if (latest.current.paused || (e.target as HTMLElement)?.closest('input,textarea,select'))
        return;
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
        keys.add(key);
        cancelJourney();
      }
      if (key === 'escape') leave();
      if (key === 'e' && currentRoom) latest.current.onOpen(currentRoom);
      else if (key === 'e') {
        const nearby = landmarks.find(
          (l) =>
            Math.hypot(guide.position.x - doorways[l.id].x, guide.position.z - doorways[l.id].z) <
            1,
        );
        if (nearby) visit(nearby.id);
      }
    };
    const keyup = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const blur = () => keys.clear();
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    let width = 1,
      height = 1;
    function resize() {
      if (root.clientWidth < 1 || root.clientHeight < 1) return;
      width = root.clientWidth;
      height = root.clientHeight;
      renderer.setSize(width, height);
      composer.setSize(width, height);
      const aspect = width / Math.max(height, 1);
      const vertical = Math.max(currentRoom ? 12.6 : 15.8, (currentRoom ? 15 : 19.8) / aspect);
      camera.left = (-vertical * aspect) / 2;
      camera.right = (vertical * aspect) / 2;
      camera.top = vertical / 2;
      camera.bottom = -vertical / 2;
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();
    latest.current.apiRef.current = {
      zoom: (direction) => {
        camera.zoom = THREE.MathUtils.clamp(camera.zoom + direction * 0.2, 0.75, 2.5);
        camera.updateProjectionMatrix();
      },
      reset: () => {
        controls.reset();
        camera.zoom = 1;
        camera.updateProjectionMatrix();
      },
      visit,
      leave,
      stop: () => {
        cancelJourney();
        keys.clear();
        speed = 0;
        destination.visible = targetHalo.visible = false;
        root.dataset.walking = 'false';
      },
      sound: () => audio.toggle(),
    };
    let previousTime = 0,
      ready = false,
      frameNumber = 0;
    const projected = new THREE.Vector3();
    const cameraOffset = new THREE.Vector3();
    const hoverScale = new THREE.Vector3();
    const guideLabelOffset = new THREE.Vector3(0, 1.1, 0);
    const eveningSky = new THREE.Color('#957ad8'),
      daySky = new THREE.Color('#95b8eb');
    const eveningSun = new THREE.Color('#da87d7'),
      daySun = new THREE.Color('#a9c7ff');
    let isVisible = true;
    const visibility = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', visibility);
    const contextLost = (e: Event) => {
      e.preventDefault();
      latest.current.onError();
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    function render(time: number) {
      if (!alive) return;
      const dt = Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      if (!isVisible) return;
      const { night, reducedMotion, paused } = latest.current;
      controls.enabled = !paused;
      controls.enableDamping = !reducedMotion;
      if (paused) return;
      controls.update();
      hemi.color.lerp(night ? eveningSky : daySky, 0.06);
      hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, night ? 1.8 : 2.3, 0.06);
      sun.color.lerp(night ? eveningSun : daySun, 0.06);
      sun.intensity = THREE.MathUtils.lerp(sun.intensity, night ? 2.5 : 3.2, 0.06);
      speed = THREE.MathUtils.damp(speed, walking.length || keys.size ? 2.8 : 0, 7, dt);
      if (keys.size) {
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x);
        const move = new THREE.Vector3();
        if (keys.has('w') || keys.has('arrowup')) move.add(forward);
        if (keys.has('s') || keys.has('arrowdown')) move.sub(forward);
        if (keys.has('d') || keys.has('arrowright')) move.add(right);
        if (keys.has('a') || keys.has('arrowleft')) move.sub(right);
        if (move.lengthSq()) {
          move.normalize().multiplyScalar(dt * Math.max(speed, 0.15));
          const from = { x: guide.position.x, z: guide.position.z };
          const next = moveWithCollisions(
            from,
            { x: from.x + move.x, z: from.z + move.z },
            currentRoom ? roomArea(currentRoom) : undefined,
          );
          walking = Math.hypot(next.x - from.x, next.z - from.z) > 0.0001 ? [next] : [];
        }
      }
      if (walking.length) {
        const startX = guide.position.x,
          startZ = guide.position.z;
        let remaining = dt * Math.max(speed, 0.15);
        // Consume the full movement budget across short route segments, including
        // at lower frame rates; every segment still uses swept collision checks.
        while (walking.length && remaining > 0.00001) {
          const next = walking[0],
            dx = next.x - guide.position.x,
            dz = next.z - guide.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.00001) {
            walking.shift();
            continue;
          }
          const step = Math.min(dist, remaining);
          const nextPosition = {
            x: guide.position.x + (dx / dist) * step,
            z: guide.position.z + (dz / dist) * step,
          };
          if (
            !canTravel(
              { x: guide.position.x, z: guide.position.z },
              nextPosition,
              currentRoom ? roomArea(currentRoom) : undefined,
            )
          ) {
            cancelJourney();
            break;
          }
          guide.position.x = nextPosition.x;
          guide.position.z = nextPosition.z;
          remaining -= step;
          if (dist <= step + 0.00001) walking.shift();
        }
        const angle = Math.atan2(guide.position.x - startX, guide.position.z - startZ);
        guide.rotation.y +=
          Math.atan2(Math.sin(angle - guide.rotation.y), Math.cos(angle - guide.rotation.y)) *
          Math.min(1, dt * 12);
        audio.step(time, !currentRoom && surfaceHeight(guide.position) > 0.1);
        if (!reducedMotion) {
          body.position.y = Math.abs(Math.sin(time * 0.013)) * 0.035;
          legs.forEach((leg, i) => {
            leg.rotation.x = Math.sin(time * 0.013 + i * Math.PI) * 0.5;
          });
          arms.forEach((arm, i) => {
            arm.position.z = Math.sin(time * 0.013 + i * Math.PI) * 0.06;
          });
        }
      } else {
        body.position.y = reducedMotion ? 0 : Math.sin(time * 0.002) * 0.008;
        legs.forEach((leg) => {
          leg.rotation.x = 0;
        });
        arms.forEach((arm) => {
          arm.position.z = 0.025;
        });
        destination.visible = targetHalo.visible = false;
        finishWalk();
      }
      scarf.rotation.z = reducedMotion ? 0 : Math.sin(time * 0.005) * 0.025;
      scarfTail.rotation.x = reducedMotion ? 0 : Math.sin(time * 0.009) * 0.13 * speed;
      if (!currentRoom) {
        district.update(time, reducedMotion);
        // Track the explorer gently in the enlarged world; orbit and zoom remain manual.
        const targetX = guide.position.x * 0.45,
          targetZ = guide.position.z * 0.45;
        const delta = cameraOffset
          .set(targetX - controls.target.x, 0, targetZ - controls.target.z)
          .multiplyScalar(reducedMotion ? 1 : Math.min(1, dt * 1.6));
        if ((walking.length || keys.size) && !down) {
          controls.target.add(delta);
          camera.position.add(delta);
          controls.update();
        }
      }
      guide.position.y =
        (currentRoom ? 0.035 : surfaceHeight({ x: guide.position.x, z: guide.position.z })) - 0.025;
      root.dataset.guideX = guide.position.x.toFixed(3);
      root.dataset.guideZ = guide.position.z.toFixed(3);
      root.dataset.guideY = guide.position.y.toFixed(3);
      root.dataset.walking = String(walking.length > 0);
      if (!reducedMotion) targetHalo.scale.setScalar(1 + Math.sin(time * 0.005) * 0.12);
      if (!currentRoom)
        for (const spark of sparks) {
          if (spark.collected) continue;
          if (!reducedMotion) {
            spark.object.rotation.y = time * 0.001;
            spark.object.position.y = 0.6 + Math.sin(time * 0.002 + spark.x) * 0.1;
          }
          if (Math.hypot(guide.position.x - spark.x, guide.position.z - spark.z) < 0.5) {
            spark.collected = true;
            spark.object.visible = false;
            spark.halo.visible = false;
            collectedCount++;
            cylinder(world, '#31495d', 0.1, 0.15, [spark.x, 0.075, spark.z]);
            ring(world, '#e9fc7a', 0.18, 0.025, [spark.x, 0.16, spark.z]);
            root.dataset.collected = String(collectedCount);
            renderer.shadowMap.needsUpdate = true;
            latest.current.onCollect(collectedCount);
            audio.chime();
          }
        }
      for (const object of interactive) {
        const scale = !reducedMotion && object === hovered ? 1.018 : 1;
        object.scale.lerp(hoverScale.setScalar(scale), 0.15);
      }
      const labelRects: {
        left: number;
        right: number;
        top: number;
        bottom: number;
      }[] = [];
      const title = root.closest('.experience')?.querySelector('.world-title');
      const titleRect = title?.getBoundingClientRect();
      const titleTextRect = title?.querySelector('em')?.getBoundingClientRect();
      const titleRight = Math.max(titleRect?.right ?? 0, titleTextRect?.right ?? 0);
      landmarks.forEach((landmark, i) => {
        projected.set(...landmark.position).project(camera);
        const element = labels.current[i];
        if (element) {
          const visible =
            !currentRoom && Math.abs(projected.x) <= 1.12 && Math.abs(projected.y) <= 1.05;
          element.style.visibility = visible ? 'visible' : 'hidden';
          if (!visible) return;
          const w = element.offsetWidth,
            h = element.offsetHeight;
          let x = THREE.MathUtils.clamp(
            (projected.x * 0.5 + 0.5) * width,
            w / 2 + 8,
            width - w / 2 - 8,
          );
          const anchor = (-projected.y * 0.5 + 0.5) * height;
          let bottom = anchor;
          if (
            titleRect &&
            x - w / 2 < titleRight + 12 &&
            x + w / 2 > titleRect.left &&
            bottom > titleRect.top &&
            bottom - h < titleRect.bottom + 8
          ) {
            if (titleRight + w + 20 < width) x = titleRight + w / 2 + 12;
            else bottom = titleRect.bottom + h + 10;
          }
          for (let attempt = 0; attempt < 4; attempt++) {
            const overlap = labelRects.find(
              (r) =>
                x + w / 2 + 6 > r.left &&
                x - w / 2 - 6 < r.right &&
                bottom > r.top - 8 &&
                bottom - h < r.bottom + 8,
            );
            if (!overlap) break;
            bottom = overlap.top - 8;
          }
          element.style.left = `${x}px`;
          element.style.top = `${bottom}px`;
          element.style.setProperty('--leader-height', `${Math.max(10, anchor - bottom + 10)}px`);
          labelRects.push({ left: x - w / 2, right: x + w / 2, top: bottom - h, bottom });
        }
      });
      if (exhibitLabel.current && exitLabel.current) {
        exhibitLabel.current.style.display = exitLabel.current.style.display = currentRoom
          ? 'flex'
          : 'none';
        if (currentRoom) {
          projected.set(0, 2.9, -3.7).project(camera);
          exhibitLabel.current.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
          exhibitLabel.current.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
          projected.set(0, 0.3, 3.7).project(camera);
          exitLabel.current.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
          exitLabel.current.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
        }
      }
      if (youLabel.current) {
        projected.copy(guide.position).add(guideLabelOffset).project(camera);
        youLabel.current.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
        youLabel.current.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
      }
      if (++frameNumber % 6 === 0 && (walking.length || keys.size))
        renderer.shadowMap.needsUpdate = true;
      composer.render();
      if (!ready) {
        ready = true;
        root.dataset.ready = 'true';
        latest.current.onReady();
      }
    }
    renderer.setAnimationLoop(render);
    return () => {
      alive = false;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      if (transitionTimer) clearTimeout(transitionTimer);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onCancel);
      renderer.domElement.removeEventListener('pointerleave', onCancel);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      const geometries = new Set<THREE.BufferGeometry>(),
        sceneMaterials = new Set<THREE.Material>(),
        textures = new Set<THREE.Texture>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          const list = Array.isArray(object.material) ? object.material : [object.material];
          list.forEach((material) => {
            sceneMaterials.add(material);
            if (material.map) textures.add(material.map);
          });
        }
      });
      geometries.forEach((g) => g.dispose());
      sceneMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      audio.dispose();
      composer.passes.forEach((pass) => pass.dispose());
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      latest.current.apiRef.current = null;
    };
  }, []);
  useEffect(() => {
    host.current
      ?.querySelector('canvas')
      ?.setAttribute(
        'aria-label',
        t(
          'An explorable cyberpunk city district. Click the ground to move the guide, drag to rotate, or choose a labeled building to explore a project.',
        ),
      );
  }, [t]);
  return (
    <div className="world-canvas-wrap" ref={host}>
      {landmarks.map((landmark, i) => (
        <button
          key={landmark.id}
          ref={(el) => {
            labels.current[i] = el;
          }}
          className={`landmark-label label-${landmark.id}`}
          onClick={() => props.apiRef.current?.visit(landmark.id)}
          aria-label={t('Enter {0}', { '0': landmark.name })}
        >
          <span className="label-dot" style={{ background: landmark.color }} />
          <span>
            {landmark.name}
            <small>{t(landmark.subtitle)}</small>
          </span>
          <span className="label-plus">↗</span>
        </button>
      ))}
      <button
        ref={exhibitLabel}
        className="landmark-label exhibit-label"
        onClick={() => {
          if (currentRoomRef.current) props.onOpen(currentRoomRef.current);
        }}
      >
        {t('Explore this project')}
        <span className="label-plus">↗</span>
      </button>
      <button
        ref={exitLabel}
        className="landmark-label exit-label"
        onClick={() => props.apiRef.current?.leave()}
      >
        {t('← Back outside')}
      </button>
      <div className="you-label" ref={youLabel}>
        {t('YOU')}
        <span>↓</span>
      </div>
    </div>
  );
}
