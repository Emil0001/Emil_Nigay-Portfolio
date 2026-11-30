import { useLanguage } from '../i18n/LanguageProvider';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { addBurst, advanceParticles, advanceSpring, kickSpring } from '../effects/stamp-physics';
import type { ConfettiParticle, Spring } from '../effects/stamp-physics';
import './good-stamp.css';
export function GoodStamp() {
  const { t } = useLanguage();

  const stamp = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spring = useRef<Spring>({ displacement: 0, velocity: 0 });
  const particles = useRef<ConfettiParticle[]>([]);
  const [animating, setAnimating] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!animating) return;
    const surface = canvas.current!;
    const drawingContext = surface.getContext('2d');
    if (!drawingContext) {
      setAnimating(false);
      return;
    }
    const context = drawingContext;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let previous = performance.now();
    let stopped = false;
    const ratio = Math.min(devicePixelRatio, 2);
    function resize() {
      surface.width = Math.round(innerWidth * ratio);
      surface.height = Math.round(innerHeight * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      particles.current.length = 0;
      spring.current = { displacement: 0, velocity: 0 };
      stamp.current?.style.removeProperty('--stamp-press');
      setAnimating(false);
    }
    function visibility() {
      if (document.hidden) stop();
    }
    function preference() {
      if (motion.matches) stop();
    }
    function render(time: number) {
      if (stopped) return;
      const dt = Math.min((time - previous) / 1000, 0.05);
      previous = time;
      advanceSpring(spring.current, dt);
      advanceParticles(particles.current, dt);
      stamp.current?.style.setProperty('--stamp-press', String(spring.current.displacement));
      context.clearRect(0, 0, innerWidth, innerHeight);
      for (const particle of particles.current) {
        context.save();
        context.translate(particle.x + Math.sin(particle.age * 9 + particle.spin) * 4, particle.y);
        context.rotate(particle.rotation);
        context.scale(Math.max(0.12, Math.abs(Math.cos(particle.age * 8 + particle.spin))), 1);
        context.globalAlpha = Math.min(1, (particle.lifetime - particle.age) / 0.3);
        context.fillStyle = particle.color;
        if (particle.round) {
          context.beginPath();
          context.arc(0, 0, particle.size * 0.5, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(
            -particle.size / 2,
            -particle.size * 0.7,
            particle.size,
            particle.size * 1.4,
          );
        }
        context.restore();
      }
      if (
        !particles.current.length &&
        Math.abs(spring.current.velocity) < 0.001 &&
        Math.abs(spring.current.displacement) < 0.001
      )
        stop();
      else frame = requestAnimationFrame(render);
    }
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
    motion.addEventListener('change', preference);
    if (motion.matches) stop();
    else frame = requestAnimationFrame(render);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
      motion.removeEventListener('change', preference);
    };
  }, [animating]);
  function celebrate() {
    setMessage('Good, by design.');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = stamp.current!.getBoundingClientRect();
    addBurst(particles.current, {
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
    });
    kickSpring(spring.current);
    setAnimating(true);
  }
  return (
    <em className="bp-stamp" ref={stamp}>
      <button
        type="button"
        className="bp-good-stamp"
        onClick={celebrate}
        aria-label={t('Make something good')}
      >
        {t('GOOD')}
        <span className="bp-title-flower" aria-hidden="true">
          ✳
        </span>
      </button>
      {animating &&
        createPortal(
          <canvas ref={canvas} className="bp-confetti" aria-hidden="true" />,
          document.body,
        )}
      <span className="sr-only" role="status">
        {t(message)}
      </span>
    </em>
  );
}
