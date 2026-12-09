import { prefersReducedMotion } from './theme';

interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
}

let initialized = false;

export function initConstellation(): void {
  if (initialized || prefersReducedMotion()) return;
  const canvas = document.getElementById('particleCanvas') as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  initialized = true;

  let width = 0;
  let height = 0;
  let stars: Star[] = [];
  let rafId = 0;
  let paused = document.hidden;
  const pointer = { x: -9999, y: -9999, active: false };

  const palette = () => {
    const light = document.documentElement.dataset.theme === 'light';
    return light
      ? { dot: ['rgba(109,40,217,', 'rgba(147,51,234,', 'rgba(192,38,211,'], line: 'rgba(109,40,217,', maxAlpha: 0.22 }
      : { dot: ['rgba(167,139,250,', 'rgba(192,132,252,', 'rgba(232,121,249,'], line: 'rgba(167,139,250,', maxAlpha: 0.24 };
  };

  let colors = palette();

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(64, Math.max(24, Math.floor(width / 22)));
    stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.24,
      r: Math.random() * 1.5 + 0.55,
      hue: i % 3,
    }));
  };

  const frame = () => {
    if (paused) return;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      s.x += s.vx;
      s.y += s.vy;
      if (s.x < 0 || s.x > width) s.vx *= -1;
      if (s.y < 0 || s.y > height) s.vy *= -1;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `${colors.dot[s.hue]}0.62)`;
      ctx.fill();

      for (let j = i + 1; j < stars.length; j += 1) {
        const o = stars[j];
        const d = Math.hypot(s.x - o.x, s.y - o.y);
        if (d > 120) continue;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(o.x, o.y);
        ctx.strokeStyle = `${colors.line}${((1 - d / 120) * colors.maxAlpha).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      if (pointer.active) {
        const pd = Math.hypot(s.x - pointer.x, s.y - pointer.y);
        if (pd < 155) {
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `${colors.dot[2]}${((1 - pd / 155) * 0.38).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    rafId = requestAnimationFrame(frame);
  };

  const start = () => {
    if (!paused && !rafId) rafId = requestAnimationFrame(frame);
  };

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      }
    },
    { passive: true },
  );
  window.addEventListener('pointerleave', () => {
    pointer.active = false;
  });
  window.addEventListener('depi:theme-change', () => {
    colors = palette();
  });
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (paused) stop();
    else start();
  });

  resize();
  start();
}
