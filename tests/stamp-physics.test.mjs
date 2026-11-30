import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addBurst,
  advanceParticles,
  advanceSpring,
  kickSpring,
  MAX_PARTICLES,
} from '../src/effects/stamp-physics.ts';

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≈ ${expected}`);
}

test('the stamp spring follows the same motion at 30, 60, and 144 Hz', () => {
  const outcomes = [30, 60, 144].map((rate) => {
    const spring = { displacement: 0.3, velocity: 15 };
    for (let i = 0; i < rate; i++) advanceSpring(spring, 1 / rate);
    return spring;
  });
  for (const result of outcomes) {
    close(result.displacement, outcomes[0].displacement);
    close(result.velocity, outcomes[0].velocity);
  }
});

test('rapid impulses stay bounded and the stamp returns to rest', () => {
  const spring = { displacement: 0, velocity: 0 };
  for (let i = 0; i < 100; i++) {
    kickSpring(spring);
    advanceSpring(spring, 1 / 60);
    assert.ok(Math.abs(spring.displacement) < 2);
  }
  advanceSpring(spring, 2);
  assert.ok(Math.abs(spring.displacement) < 0.001);
  assert.ok(Math.abs(spring.velocity) < 0.001);
});

test('new confetti preserves the particles already in flight and has bounded storage', () => {
  const particles = [];
  addBurst(particles, { x: 200, y: 100 }, () => 0.5);
  const first = particles[0];
  advanceParticles(particles, 0.1);
  addBurst(particles, { x: 200, y: 100 }, () => 0.5);
  assert.equal(particles[0], first);
  close(first.age, 0.1);
  for (let i = 0; i < 100; i++) addBurst(particles, { x: 200, y: 100 });
  assert.ok(particles.length <= MAX_PARTICLES);
  advanceParticles(particles, 2);
  assert.equal(particles.length, 0);
});

test('confetti gravity and drag are independent of display refresh rate', () => {
  const frames = [30, 144].map((rate) => {
    const particles = [];
    addBurst(particles, { x: 200, y: 100 }, () => 0.5);
    for (let i = 0; i < rate / 2; i++) advanceParticles(particles, 1 / rate);
    return particles;
  });
  for (let i = 0; i < frames[0].length; i++) {
    for (const key of ['x', 'y', 'vx', 'vy', 'age', 'rotation'])
      close(frames[0][i][key], frames[1][i][key]);
  }
});
