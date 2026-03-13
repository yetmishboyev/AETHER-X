import React, { useEffect, useRef } from 'react';
import { Star, HandData, CosmicTheme } from '../types';

interface CosmicCanvasProps {
  hands: HandData[];
  theme: CosmicTheme;
}

const STAR_COUNT = 1500;
const TRAIL_LENGTH = 8;
const PERSPECTIVE = 800;

export const CosmicCanvas: React.FC<CosmicCanvasProps> = ({ hands, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const requestRef = useRef<number>(null);
  const nebulaOffset = useRef({ x: 0, y: 0, z: 0 });

  useEffect(() => {
    const stars: Star[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      const x = (Math.random() - 0.5) * window.innerWidth * 2;
      const y = (Math.random() - 0.5) * window.innerHeight * 2;
      const z = Math.random() * PERSPECTIVE * 2;
      stars.push({
        x, y, z,
        targetX: x, targetY: y, targetZ: z,
        vx: 0, vy: 0, vz: 0,
        baseSize: Math.random() * 2 + 0.5,
        hue: theme.primaryHue + (Math.random() - 0.5) * 40,
        brightness: 80,
        opacity: Math.random() * 0.5 + 0.5,
        history: [],
        connectedTo: []
      });
    }
    starsRef.current = stars;

    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [theme]);

  const project = (x: number, y: number, z: number, width: number, height: number) => {
    const scale = PERSPECTIVE / (PERSPECTIVE + z);
    return {
      x: x * scale + width / 2,
      y: y * scale + height / 2,
      scale
    };
  };

  const animate = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Deep Space Gradient
    const bgGrad = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 0,
      canvas.width / 2, canvas.height / 2, canvas.width
    );
    bgGrad.addColorStop(0, '#050510');
    bgGrad.addColorStop(1, '#000000');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Nebula Layers
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    theme.nebulaColors.forEach((color, idx) => {
      const nx = Math.sin(time / 2000 + idx) * 100 + nebulaOffset.current.x;
      const ny = Math.cos(time / 3000 + idx) * 100 + nebulaOffset.current.y;
      const grad = ctx.createRadialGradient(
        canvas.width / 2 + nx, canvas.height / 2 + ny, 0,
        canvas.width / 2 + nx, canvas.height / 2 + ny, canvas.width * 0.8
      );
      grad.addColorStop(0, color + '22');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    });
    ctx.restore();

    const stars = starsRef.current;

    stars.forEach((star, i) => {
      let tx = star.targetX;
      let ty = star.targetY;
      let tz = star.targetZ;
      let force = 0.02;

      if (hands.length > 0) {
        hands.forEach(hand => {
          const tip = hand.points[8];
          const hx = (tip.x - 0.5) * canvas.width * 2;
          const hy = (tip.y - 0.5) * canvas.height * 2;
          const hz = (tip.z || 0) * PERSPECTIVE * 2;
          
          const dx = star.x - hx;
          const dy = star.y - hy;
          const dz = star.z - hz;
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

          switch (hand.gesture) {
            case 'point':
              if (dist < 400) { tx = hx; ty = hy; tz = hz; force = 0.05; }
              break;
            case 'fist':
              tx = hx; ty = hy; tz = hz; force = 0.1;
              star.hue = (star.hue + 2) % 360;
              break;
            case 'open':
              if (dist < 300) {
                tx = star.x + (dx / dist) * 200;
                ty = star.y + (dy / dist) * 200;
                tz = star.z + (dz / dist) * 200;
                force = 0.08;
              }
              break;
            case 'peace':
              const angle = (time / 1000) + (i / STAR_COUNT) * Math.PI * 2;
              tx = hx + Math.cos(angle) * 200;
              ty = hy + Math.sin(angle) * 200;
              tz = hz + Math.sin(time / 500) * 100;
              force = 0.06;
              break;
            case 'spiderman':
              // Web-slinging effect: pull stars into a line
              const lineDist = Math.abs(dy);
              if (lineDist < 50 && dist < 600) {
                ty = hy;
                force = 0.15;
                star.brightness = 100;
              }
              break;
            case 'ok':
              const spiralA = (time / 500) + (i / STAR_COUNT) * Math.PI * 20;
              const r = (i / STAR_COUNT) * 600;
              tx = hx + Math.cos(spiralA) * r;
              ty = hy + Math.sin(spiralA) * r;
              tz = hz + (i % 10 - 5) * 20;
              force = 0.04;
              break;
          }
        });
      } else {
        // Idle: slow drift
        star.targetX += Math.sin(time / 10000 + i) * 0.5;
        star.targetY += Math.cos(time / 10000 + i) * 0.5;
      }

      // Physics
      star.vx += (tx - star.x) * force;
      star.vy += (ty - star.y) * force;
      star.vz += (tz - star.z) * force;
      star.vx *= 0.85;
      star.vy *= 0.85;
      star.vz *= 0.85;
      star.x += star.vx;
      star.y += star.vy;
      star.z += star.vz;

      // Projection
      const p = project(star.x, star.y, star.z, canvas.width, canvas.height);
      
      // Trails
      star.history.push({ x: p.x, y: p.y, z: star.z });
      if (star.history.length > TRAIL_LENGTH) star.history.shift();

      if (star.history.length > 1) {
        ctx.beginPath();
        ctx.moveTo(star.history[0].x, star.history[0].y);
        for (let j = 1; j < star.history.length; j++) {
          ctx.lineTo(star.history[j].x, star.history[j].y);
        }
        ctx.strokeStyle = `hsla(${star.hue}, 80%, 70%, ${star.opacity * 0.2 * p.scale})`;
        ctx.lineWidth = star.baseSize * p.scale;
        ctx.stroke();
      }

      // Draw Star
      const size = star.baseSize * p.scale * 2;
      if (size > 0.1) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${star.hue}, 80%, ${star.brightness}%, ${star.opacity * p.scale})`;
        ctx.shadowBlur = 15 * p.scale;
        ctx.shadowColor = `hsla(${star.hue}, 80%, 60%, 0.8)`;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });

    // Constellations (Connect stars to hand tips)
    if (hands.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 0.5;
      hands.forEach(hand => {
        if (hand.gesture === 'point' || hand.gesture === 'ok') {
          const tip = hand.points[8];
          const h = project((tip.x - 0.5) * canvas.width * 2, (tip.y - 0.5) * canvas.height * 2, (tip.z || 0) * PERSPECTIVE * 2, canvas.width, canvas.height);
          
          stars.slice(0, 20).forEach(star => {
            const p = project(star.x, star.y, star.z, canvas.width, canvas.height);
            const dist = Math.sqrt(Math.pow(h.x - p.x, 2) + Math.pow(h.y - p.y, 2));
            if (dist < 200) {
              ctx.moveTo(h.x, h.y);
              ctx.lineTo(p.x, p.y);
            }
          });
        }
      });
      ctx.stroke();
    }

    // Shockwave effect when two hands are close
    if (hands.length >= 2) {
      const h1 = hands[0].points[8];
      const h2 = hands[1].points[8];
      const dist = Math.sqrt(Math.pow(h1.x - h2.x, 2) + Math.pow(h1.y - h2.y, 2));
      
      if (dist < 0.1) {
        ctx.beginPath();
        const cx = (h1.x + h2.x) / 2 * canvas.width;
        const cy = (h1.y + h2.y) / 2 * canvas.height;
        const r = (Math.sin(time / 100) + 1) * 50;
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 - dist * 5})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Push stars away from collision
        stars.forEach(s => {
            const dx = s.x - (cx - canvas.width/2)*2;
            const dy = s.y - (cy - canvas.height/2)*2;
            const d = Math.sqrt(dx*dx + dy*dy);
            if (d < 200) {
                s.vx += dx * 0.1;
                s.vy += dy * 0.1;
            }
        });
      }
    }

    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [hands, theme]);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" />;
};
