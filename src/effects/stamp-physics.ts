export interface Spring {
  displacement: number;
  velocity: number;
}

export interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  size: number;
  age: number;
  lifetime: number;
  color: string;
  round: boolean;
}

export const MAX_PARTICLES = 96;
const COLORS = ['#b77bff', '#ff49a9', '#51f6ef', '#e9fc7a'];

// Reduce additional impulse as the stamp is already pressed, so spam clicking
// cannot accumulate an increasingly deep displacement.
export function kickSpring(spring: Spring): void {
  const available = Math.max(0, 1 - Math.abs(spring.displacement));
  spring.velocity = Math.min(26, spring.velocity + 15 * available);
}

// Solve the damped spring analytically: a new click adds momentum to the
// current motion, and different refresh rates produce the same trajectory.
export function advanceSpring(spring: Spring, dt: number): void {
  const frequency = 19;
  const decay = frequency * 0.64;
  const oscillation = frequency * Math.sqrt(1 - 0.64 ** 2);
  const sin = Math.sin(oscillation * dt);
  const cos = Math.cos(oscillation * dt);
  const envelope = Math.exp(-decay * dt);
  const { displacement: x, velocity: v } = spring;
  spring.displacement = envelope * (x * cos + ((v + decay * x) / oscillation) * sin);
  spring.velocity = envelope * (v * cos - ((decay * v + frequency ** 2 * x) / oscillation) * sin);
}

export function addBurst(
  particles: ConfettiParticle[],
  origin: { x: number; y: number },
  random = Math.random,
): void {
  for (let i = 0; i < 18; i++) {
    const angle = -Math.PI / 2 + (random() - 0.5) * Math.PI * 1.45;
    const speed = 140 + random() * 230;
    particles.push({
      x: origin.x + (random() - 0.5) * 24,
      y: origin.y + (random() - 0.5) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rotation: random() * Math.PI,
      spin: (random() - 0.5) * 14,
      size: 4 + random() * 4,
      age: 0,
      lifetime: 0.95 + random() * 0.6,
      color: COLORS[i % COLORS.length],
      round: i % 4 === 0,
    });
  }
  // Keep rapid clicking cheap without restarting the bursts already in flight.
  particles.splice(0, Math.max(0, particles.length - MAX_PARTICLES));
}

export function advanceParticles(particles: ConfettiParticle[], dt: number): void {
  const drag = 1.6;
  const terminalVelocity = 510 / drag;
  const decay = Math.exp(-drag * dt);
  const travel = (1 - decay) / drag;
  let alive = 0;
  for (const particle of particles) {
    particle.age += dt;
    if (particle.age >= particle.lifetime) continue;
    particle.x += particle.vx * travel;
    particle.y += (particle.vy - terminalVelocity) * travel + terminalVelocity * dt;
    particle.vx *= decay;
    particle.vy = terminalVelocity + (particle.vy - terminalVelocity) * decay;
    particle.rotation += particle.spin * dt;
    particles[alive++] = particle;
  }
  particles.length = alive;
}
