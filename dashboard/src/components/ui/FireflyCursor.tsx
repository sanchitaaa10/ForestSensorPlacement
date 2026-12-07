import { useEffect, useRef } from 'react';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

/**
 * Renders a smooth, 60fps golden firefly glow ("cricket that glows") following
 * the user's pointer along with soft trailing golden sparkles.
 */
export function FireflyCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const pointer = { x: width / 2, y: height / 2, active: false };
    const smooth = { x: width / 2, y: height / 2 };
    const sparks: Spark[] = [];
    let lastSpawnX = pointer.x;
    let lastSpawnY = pointer.y;
    let rafId = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      const dx = pointer.x - lastSpawnX;
      const dy = pointer.y - lastSpawnY;
      const dist = Math.hypot(dx, dy);

      if (dist >= 8) {
        const count = Math.min(3, Math.floor(dist / 12) + 1);
        for (let i = 0; i < count; i++) {
          sparks.push({
            x: pointer.x + (Math.random() - 0.5) * 10,
            y: pointer.y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 0.55 - dx * 0.015,
            vy: (Math.random() - 0.5) * 0.55 - dy * 0.015 - 0.15,
            life: 0,
            maxLife: 28 + Math.random() * 18,
            size: 2.2 + Math.random() * 2.8,
          });
        }
        lastSpawnX = pointer.x;
        lastSpawnY = pointer.y;
      }
    };

    const handleLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mouseleave', handleLeave);

    let tick = 0;
    const render = () => {
      tick += 0.075;
      ctx.clearRect(0, 0, width, height);

      // Ease follower towards pointer for organic firefly glide
      smooth.x += (pointer.x - smooth.x) * 0.22;
      smooth.y += (pointer.y - smooth.y) * 0.22;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (pointer.active) {
        // Gentle firefly pulse visible on light & dark surfaces
        const pulse = 1 + Math.sin(tick * 2.2) * 0.14;
        const outerRadius = 56 * pulse;

        // Warm golden aura shadow
        const outerGrad = ctx.createRadialGradient(
          smooth.x,
          smooth.y,
          2,
          smooth.x,
          smooth.y,
          outerRadius
        );
        outerGrad.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
        outerGrad.addColorStop(0.35, 'rgba(245, 158, 11, 0.24)');
        outerGrad.addColorStop(0.75, 'rgba(217, 119, 6, 0.08)');
        outerGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');

        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.arc(smooth.x, smooth.y, outerRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp glowing firefly center
        const coreGrad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          15 * pulse
        );
        coreGrad.addColorStop(0, 'rgba(255, 237, 122, 0.95)');
        coreGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.65)');
        coreGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 15 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw golden trailing sparkles
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life += 1;

        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }

        const alpha = Math.pow(1 - s.life / s.maxLife, 1.4);
        const radius = s.size * 3.2;
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, radius);
        g.addColorStop(0, `rgba(251, 191, 36, ${alpha * 0.92})`);
        g.addColorStop(0.45, `rgba(217, 119, 6, ${alpha * 0.45})`);
        g.addColorStop(1, 'rgba(217, 119, 6, 0)');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9999]"
    />
  );
}
