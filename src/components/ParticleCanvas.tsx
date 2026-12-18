import React, { useEffect, useImperativeHandle, useRef } from 'react';

export interface ParticleBurst {
  x: number; // normalized 0..1 or px relative to canvas
  y: number;
  color: string;
  count?: number;
  kind?: 'cube' | 'ice' | 'spark' | 'confetti';
}

export interface ParticleCanvasHandle {
  emit: (burst: ParticleBurst) => void;
  emitConfetti: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'cube' | 'ice' | 'spark' | 'confetti';
  gravity: number;
}

const CONFETTI_COLORS = [
  '#EF4444',
  '#3B82F6',
  '#22C55E',
  '#FACC15',
  '#F97316',
  '#A855F7',
  '#06B6D4',
  '#EC4899',
];

export const ParticleCanvas = React.forwardRef<ParticleCanvasHandle>(
  function ParticleCanvas(_props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rafRef = useRef<number | null>(null);

    const startLoop = () => {
      if (rafRef.current !== null) return;
      let last = performance.now();

      const tick = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;

        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = null;
          return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          rafRef.current = null;
          return;
        }

        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (
          canvas.width !== Math.round(rect.width * dpr) ||
          canvas.height !== Math.round(rect.height * dpr)
        ) {
          canvas.width = Math.round(rect.width * dpr);
          canvas.height = Math.round(rect.height * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);

        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            list.splice(i, 1);
            continue;
          }
          p.vy += p.gravity * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;

          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);

          if (p.kind === 'cube') {
            // 3D mini LEGO cube particle with bottom shade & top highlight
            const s = p.size;
            ctx.fillStyle = p.color;
            ctx.fillRect(-s / 2, -s / 2, s, s);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(-s / 2, -s / 2, s, s * 0.25);
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.fillRect(-s / 2, s * 0.25, s, s * 0.25);
          } else if (p.kind === 'ice') {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.7);
            ctx.lineTo(p.size * 0.55, 0);
            ctx.lineTo(0, p.size * 0.7);
            ctx.lineTo(-p.size * 0.55, 0);
            ctx.closePath();
            ctx.fill();
          } else if (p.kind === 'confetti') {
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        if (list.length > 0) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, rect.width, rect.height);
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    useImperativeHandle(ref, () => ({
      emit(burst: ParticleBurst) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const count = burst.count ?? 22;
        const kind = burst.kind ?? 'cube';

        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed =
            kind === 'cube'
              ? 120 + Math.random() * 240
              : 80 + Math.random() * 190;
          particlesRef.current.push({
            x: burst.x + (Math.random() - 0.5) * 18,
            y: burst.y + (Math.random() - 0.5) * 18,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 90,
            size: kind === 'cube' ? 8 + Math.random() * 8 : 6 + Math.random() * 7,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 12,
            color: burst.color,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.4,
            kind,
            gravity: 520,
          });
        }
        startLoop();
      },

      emitConfetti() {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const w = rect.width || 390;
        const h = rect.height || 700;

        for (let i = 0; i < 95; i++) {
          const color =
            CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
          particlesRef.current.push({
            x: Math.random() * w,
            y: -20 - Math.random() * (h * 0.25),
            vx: (Math.random() - 0.5) * 160,
            vy: 140 + Math.random() * 220,
            size: 8 + Math.random() * 7,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 10,
            color,
            life: 0,
            maxLife: 2.0 + Math.random() * 1.1,
            kind: 'confetti',
            gravity: 160,
          });
        }
        startLoop();
      },
    }));

    useEffect(() => {
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
        aria-hidden="true"
      />
    );
  }
);
