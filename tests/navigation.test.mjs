import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findPath,
  walkable,
  obstacles,
  canTravel,
  moveWithCollisions,
  surfaceHeight,
} from '../src/navigation.ts';
import {
  streetLamps,
  serviceUnits,
  bridge,
  doorways,
  roomArea,
  sparkPositions,
  outerLamps,
  signalPosts,
} from '../src/world-layout.ts';

test('the guide cannot leave the island or enter a building', () => {
  assert.equal(walkable({ x: 10, z: 0 }), false);
  for (const building of obstacles) assert.equal(walkable(building), false);
  assert.deepEqual(findPath({ x: 0, z: 1.2 }, { x: 10, z: 0 }), []);
});

test('a route between opposite sides of the district goes around buildings', () => {
  const path = findPath({ x: -5.6, z: 2.5 }, { x: 4.5, z: -2.7 });
  assert.ok(path.length > 5);
  assert.ok(path.every((p) => walkable(p)));
  assert.deepEqual(path.at(-1), { x: 4.5, z: -2.7 });
  for (let i = 1; i < path.length; i++) {
    const previous = path[i - 1],
      current = path[i];
    assert.ok(Math.hypot(current.x - previous.x, current.z - previous.z) < 0.6);
    for (let step = 0; step <= 10; step++) {
      assert.ok(
        walkable({
          x: previous.x + ((current.x - previous.x) * step) / 10,
          z: previous.z + ((current.z - previous.z) * step) / 10,
        }),
      );
    }
  }
});

test('street lamps, service units, props, and coolant have solid footprints', () => {
  for (const t of streetLamps) assert.equal(walkable(t), false);
  for (const [x, z] of serviceUnits) assert.equal(walkable({ x, z }), false);
  for (const p of [
    { x: 2.65, z: 2.65 },
    { x: -1.45, z: 1.78 },
    { x: 0.8, z: -0.85 },
    { x: 1.2, z: 3 },
    { x: -0.5, z: -5.03 },
  ])
    assert.equal(walkable(p), false);
});

test('mouse routes reach every entrance without crossing scenery', () => {
  for (const from of [{ x: 0, z: 1.2 }, ...Object.values(doorways)])
    for (const to of Object.values(doorways)) {
      const path = findPath(from, to);
      assert.ok(path.length > 0, JSON.stringify({ from, to }));
      let previous = from;
      for (const next of path) {
        assert.ok(canTravel(previous, next));
        previous = next;
      }
      assert.deepEqual(path.at(-1), to);
    }
});

test('the bridge is traversable end to end, elevated, and has solid side rails', () => {
  const from = { x: bridge.x, z: 1.7 },
    to = { x: bridge.x, z: 4.4 };
  const path = findPath(from, to);
  assert.ok(path.length > 0);
  assert.ok(path.some((p) => p.z > 2.6 && p.z < 3.5 && Math.abs(p.x - bridge.x) < 0.25));
  assert.ok(surfaceHeight({ x: bridge.x, z: 3 }) > 0.3);
  assert.ok(surfaceHeight(from) < 0.1);
  assert.equal(canTravel({ x: bridge.x, z: 3 }, { x: -0.5, z: 3 }), false);
  const stopped = moveWithCollisions({ x: bridge.x, z: 3 }, { x: 1.3, z: 3 });
  assert.ok(Math.abs(stopped.x - bridge.x) < 0.01);
  let previous = from;
  for (const next of path) {
    assert.ok(canTravel(previous, next));
    previous = next;
  }
});

test('keyboard steps cannot tunnel through obstacles', () => {
  const from = { x: 0, z: -0.85 },
    to = { x: 1.65, z: -0.85 };
  assert.ok(walkable(from));
  assert.ok(walkable(to));
  assert.equal(canTravel(from, to), false);
  assert.deepEqual(moveWithCollisions(from, to), from);
});

test('interior furniture blocks movement and can be routed around', () => {
  for (const id of Object.keys(doorways)) {
    const area = roomArea(id);
    assert.equal(walkable({ x: -4.5, z: 2.8 }, area), false);
    assert.equal(walkable({ x: 0, z: -3.02 }, area), false);
    const path = findPath({ x: 0, z: 2.3 }, { x: -3.7, z: 0.3 }, area);
    assert.ok(path.length > 0, id);
    let previous = { x: 0, z: 2.3 };
    for (const next of path) {
      assert.ok(canTravel(previous, next, area));
      previous = next;
    }
  }
});

test('all five sparks remain reachable with scenery collisions enabled', () => {
  for (const spark of sparkPositions)
    assert.ok(findPath({ x: 0, z: 1.2 }, spark).length > 0, JSON.stringify(spark));
});

test('the central plaza is reachable', () => {
  const path = findPath({ x: 0, z: 1.2 }, { x: -0.8, z: 0.5 });
  assert.ok(path.length > 0);
  assert.deepEqual(path.at(-1), { x: -0.8, z: 0.5 });
});

test('the expanded trail is reachable with solid lamps and signal posts', () => {
  for (const target of [
    { x: -6.05, z: 1.25 },
    { x: 7.4, z: 0 },
    { x: 0, z: 6.6 },
    { x: -1, z: -6.5 },
  ]) {
    const start = { x: 0, z: 1.2 },
      route = findPath(start, target);
    assert.ok(route.length, JSON.stringify(target));
    let previous = start;
    for (const point of route) {
      assert.ok(canTravel(previous, point));
      previous = point;
    }
    assert.deepEqual(route.at(-1), target);
  }
  for (const prop of [...outerLamps, ...signalPosts]) assert.equal(walkable(prop), false);
  assert.equal(walkable({ x: 8.4, z: 0 }), false);
  assert.ok(findPath({ x: -6.05, z: 1.25 }, doorways.rinae).length);
});
