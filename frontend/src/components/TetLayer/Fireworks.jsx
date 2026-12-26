import { useEffect, useRef } from 'react';

const GRAVITY = 46; // px/s²
const COLOR_TOKENS = ['--tet-gold-300', '--tet-gold-500', '--tet-dao-500', '--tet-mai-300', '--tet-paper'];

// Fireworks draws a shell bursting every second or two in the upper part
// of its box. It stops while the tab is hidden and never starts for people
// who ask for reduced motion.
export default function Fireworks() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const g = canvas.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const colors = COLOR_TOKENS.map((t) => css.getPropertyValue(t).trim());
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    let width = 0;
    let height = 0;
    let sparks = [];
    let shells = [];
    let nextShell = 0.4;
    let last = 0;
    let frame = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Shells rise at the sides, clear of the column in the middle.
    function launch() {
      const side = Math.random() < 0.5 ? Math.random() * 0.3 : 0.7 + Math.random() * 0.3;
      shells.push({ x: side * width, y: height, top: height * (0.14 + Math.random() * 0.3), color: pick(colors) });
    }

    function burst({ x, y, color }) {
      const count = 46;
      const speed = 70 + Math.random() * 70;
      const second = pick(colors);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const v = speed * (i % 2 ? 1 : 0.62);
        const life = 1.3 + Math.random() * 0.6;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, age: 0, color: i % 2 ? color : second });
      }
    }

    function draw(now) {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, width, height);

      nextShell -= dt;
      if (nextShell <= 0) {
        launch();
        nextShell = 0.9 + Math.random() * 1.5;
      }

      g.lineCap = 'round';
      shells = shells.filter((s) => {
        s.y -= height * 0.75 * dt;
        g.globalAlpha = 0.8;
        g.strokeStyle = s.color;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(s.x, s.y);
        g.lineTo(s.x, s.y + 16);
        g.stroke();
        if (s.y > s.top) return true;
        burst(s);
        return false;
      });

      sparks = sparks.filter((p) => {
        p.age += dt;
        if (p.age >= p.life) return false;
        p.vx *= 1 - 1.1 * dt;
        p.vy = p.vy * (1 - 1.1 * dt) + GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        g.globalAlpha = (1 - p.age / p.life) ** 1.4;
        g.strokeStyle = p.color;
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09);
        g.stroke();
        return true;
      });
      g.globalAlpha = 1;
    }

    // requestAnimationFrame already pauses in a hidden tab; dt is capped
    // so coming back doesn't jump.
    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame((now) => {
      last = now;
      draw(now);
    });
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={ref} className="tet-fireworks" aria-hidden="true" />;
}
