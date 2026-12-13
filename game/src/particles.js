// Particles and screen shake: splashes, ripples, floating catch text and
// the little burst when a fish is landed. Everything is drawn shapes —
// circles, arcs and lines — so nothing depends on a font or an image.

export function createParticles() {
  const list = [];
  let trauma = 0;

  function add(p) {
    if (list.length > 400) list.shift();
    list.push(p);
  }

  return {
    get count() { return list.length; },
    addShake(amount) {
      trauma = Math.min(1, trauma + amount);
    },
    // Current shake offset in pixels (decays every frame).
    offset(dt) {
      trauma = Math.max(0, trauma - dt * 1.6);
      const mag = trauma * trauma * 14;
      return {
        x: (Math.random() * 2 - 1) * mag,
        y: (Math.random() * 2 - 1) * mag,
      };
    },
    splash(x, y, n, color) {
      for (let i = 0; i < (n || 14); i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const speed = 60 + Math.random() * 220;
        add({
          kind: 'drop', x, y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
          size: 2 + Math.random() * 3.5, color: color || '#eafcff',
        });
      }
      this.ripple(x, y);
    },
    ripple(x, y) {
      add({ kind: 'ring', x, y, vx: 0, vy: 0, life: 1.1, maxLife: 1.1, size: 6, color: '#eafcff' });
    },
    burst(x, y, color) {
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 180;
        add({
          kind: 'spark', x, y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 40,
          life: 0.6 + Math.random() * 0.5, maxLife: 1.1,
          size: 2 + Math.random() * 3, color: color || '#ffd166',
        });
      }
    },
    floatText(x, y, text, color) {
      add({ kind: 'text', x, y, vx: 0, vy: -34, life: 1.6, maxLife: 1.6, size: 20, color: color || '#ffd166', text });
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life -= dt;
        if (p.life <= 0) { list.splice(i, 1); continue; }
        if (p.kind === 'drop' || p.kind === 'spark') {
          p.vy += (p.kind === 'drop' ? 520 : 160) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        } else if (p.kind === 'ring') {
          p.size += 90 * dt;
        } else if (p.kind === 'text') {
          p.y += p.vy * dt;
        }
      }
    },
    draw(ctx) {
      for (const p of list) {
        const a = Math.max(0, Math.min(1, p.life / p.maxLife));
        if (p.kind === 'ring') {
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = a * 0.7;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size, p.size * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'text') {
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.font = 'bold 20px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.text, p.x, p.y);
        } else {
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
    clear() { list.length = 0; trauma = 0; },
  };
}
