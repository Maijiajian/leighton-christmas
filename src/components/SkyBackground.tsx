import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/utils';

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  base: number;
  warm: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  spin: number;
}

interface Shooter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

/** 颜色写成常量，避免每帧为每颗粒子拼接 rgba 字符串（否则每秒上万次临时字符串） */
const WARM_CORE = 'rgb(255, 243, 220)';
const COOL_CORE = 'rgb(198, 224, 255)';
const FLAKE_COLOR = 'rgb(240, 248, 255)';
/** 背景只需要 30fps：飘雪与星光都很慢，省一半的绘制开销 */
const FRAME_INTERVAL = 1000 / 30;

/** 深夜星空 + 缓慢飘雪 + 偶尔划过的流星（Canvas 动态背景） */
export function SkyBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const ctxEl = canvasEl.getContext('2d');
    if (!ctxEl) return;
    // 使用显式非空类型，避免在嵌套函数里丢失收窄
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = ctxEl;

    const reduceMotion = prefersReducedMotion();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;

    const stars: Star[] = [];
    const flakes: Flake[] = [];
    let shooter: Shooter | null = null;
    let nextShooterAt = performance.now() + 5000 + Math.random() * 4000;
    let raf = 0;
    let lastDrawAt = performance.now();
    let running = true;

    function initParticles() {
      stars.length = 0;
      flakes.length = 0;
      const mobile = width < 768;
      const starCount = Math.min(mobile ? 88 : 150, Math.floor((width * height) / 11000));
      for (let i = 0; i < starCount; i += 1) {
        const rand = Math.random();
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.92,
          r: 0.4 + Math.pow(rand, 2.2) * 1.7,
          phase: Math.random() * Math.PI * 2,
          speed: 0.35 + Math.random() * 1.15,
          base: 0.35 + Math.random() * 0.55,
          warm: Math.random() > 0.28,
        });
      }
      if (!reduceMotion) {
        const flakeCount = Math.min(mobile ? 24 : 50, Math.floor((width * height) / 23000));
        for (let i = 0; i < flakeCount; i += 1) {
          flakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 0.9 + Math.random() * 2.1,
            speed: 14 + Math.random() * 26,
            drift: 12 + Math.random() * 26,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.32 + Math.random() * 0.5,
            spin: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      // 星空是柔焦画面，1.5x ~ 1.75x 足够清晰，比 2x 少四成像素填充
      dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
      if (reduceMotion) drawStatic();
    }

    function drawStars(now: number) {
      // 暖色、冷色分两趟画，每趟只设置一次 fillStyle，靠 globalAlpha 控制明暗
      for (let pass = 0; pass < 2; pass += 1) {
        const warm = pass === 0;
        ctx.fillStyle = warm ? WARM_CORE : COOL_CORE;
        for (const star of stars) {
          if (star.warm !== warm) continue;
          const twinkle = 0.55 + 0.45 * Math.sin((now / 1000) * star.speed * 1.9 + star.phase);
          const alpha = Math.max(0.05, star.base * twinkle);
          // 只有大一点的星星才画外圈光晕，小星直接画点，省掉一半圆形填充
          if (star.r > 1.05) {
            ctx.globalAlpha = alpha * 0.16;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.r * 3.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
          ctx.fill();
          if (star.r > 1.55 && twinkle > 0.72) {
            ctx.globalAlpha = alpha * 0.55;
            ctx.strokeStyle = warm ? WARM_CORE : COOL_CORE;
            ctx.lineWidth = 0.7;
            const len = star.r * 4.4;
            ctx.beginPath();
            ctx.moveTo(star.x - len, star.y);
            ctx.lineTo(star.x + len, star.y);
            ctx.moveTo(star.x, star.y - len);
            ctx.lineTo(star.x, star.y + len);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawStatic() {
      ctx.clearRect(0, 0, width, height);
      drawStars(performance.now());
    }

    function drawFlake(flake: Flake, now: number) {
      const wobble = Math.sin((now / 1000) * 0.7 + flake.phase);
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x + wobble * 3, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
      if (flake.r > 2.4) {
        ctx.globalAlpha = flake.alpha * 0.55;
        ctx.lineWidth = 0.7;
        const len = flake.r * 2.3;
        const angle = flake.spin + now / 4000;
        for (let i = 0; i < 3; i += 1) {
          const a = angle + (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(flake.x + wobble * 3 - Math.cos(a) * len, flake.y - Math.sin(a) * len);
          ctx.lineTo(flake.x + wobble * 3 + Math.cos(a) * len, flake.y + Math.sin(a) * len);
          ctx.stroke();
        }
      }
    }

    function frame(now: number) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (now - lastDrawAt < FRAME_INTERVAL) return;
      const dt = Math.min(0.08, (now - lastDrawAt) / 1000);
      lastDrawAt = now;
      ctx.clearRect(0, 0, width, height);

      drawStars(now);

      ctx.fillStyle = FLAKE_COLOR;
      ctx.strokeStyle = FLAKE_COLOR;
      for (const flake of flakes) {
        flake.y += flake.speed * dt;
        flake.x += (Math.cos(now / 2600 + flake.phase) * flake.drift + 5) * dt;
        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;
        drawFlake(flake, now);
      }
      ctx.globalAlpha = 1;

      if (!shooter && now > nextShooterAt) {
        const startX = width * (0.25 + Math.random() * 0.6);
        const startY = height * (0.06 + Math.random() * 0.28);
        const speed = 300 + Math.random() * 160;
        shooter = {
          x: startX,
          y: startY,
          vx: -speed,
          vy: speed * 0.42,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.4,
        };
        nextShooterAt = now + 6500 + Math.random() * 9000;
      }
      if (shooter) {
        shooter.life += dt;
        shooter.x += shooter.vx * dt;
        shooter.y += shooter.vy * dt;
        const progress = shooter.life / shooter.maxLife;
        if (progress >= 1) {
          shooter = null;
        } else {
          const alpha = Math.sin(Math.PI * progress) * 0.85;
          const tailX = shooter.x - shooter.vx * 0.22;
          const tailY = shooter.y - shooter.vy * 0.22;
          const grad = ctx.createLinearGradient(shooter.x, shooter.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 246, 214, ${alpha})`);
          grad.addColorStop(1, 'rgba(255, 246, 214, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(shooter.x, shooter.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 250, 230, ${alpha})`;
          ctx.arc(shooter.x, shooter.y, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    resize();
    if (!reduceMotion) raf = requestAnimationFrame(frame);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 160);
    };
    window.addEventListener('resize', onResize);

    const onVisibility = () => {
      if (reduceMotion) return;
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        lastDrawAt = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <>
      <div className="sky-base" aria-hidden="true" />
      <canvas ref={canvasRef} className="sky-canvas" aria-hidden="true" />
      <div className="aurora" aria-hidden="true" />
      <div className="sky-vignette" aria-hidden="true" />
    </>
  );
}
