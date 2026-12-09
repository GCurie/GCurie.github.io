// Particles, dust, floating text and screen shake
export const fx = { particles: [], popups: [], dust: [], comics: [], shakeUntil: 0, shakeMag: 0 };

export function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 100 + Math.random() * 300;
    fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, max: 0.6, color });
  }
}
// Smoky dust clouds that puff outward along the ground. vxBias pushes them one way (for trails).
export function dustPuff(x, y, n = 10, vxBias = 0) {
  for (let i = 0; i < n; i++) {
    const side = Math.random() < 0.5 ? -1 : 1, life = 0.7 + Math.random() * 0.5;
    fx.dust.push({
      x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 10,
      vx: vxBias + side * (60 + Math.random() * 180), vy: -(20 + Math.random() * 90),
      r: 12 + Math.random() * 14, grow: 30 + Math.random() * 30, life, max: life,
    });
  }
}
// Comic "BOOM"/"POW" stickers
export function comic(name, x, y) {
  fx.comics.push({ name, x, y, life: 0.7, max: 0.7, rot: (Math.random() - 0.5) * 0.4 });
}
export function popup(text, x, y, color = "#fff", size = 34) {
  fx.popups.push({ text, x, y, life: 1.1, max: 1.1, color, size });
}
export function shake(now, mag = 8, ms = 200) { fx.shakeUntil = now + ms; fx.shakeMag = mag; }

export function updateFx(dt) {
  for (const p of fx.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.life -= dt; }
  for (const p of fx.popups) { p.y -= 50 * dt; p.life -= dt; }
  for (const c of fx.comics) c.life -= dt;
  fx.comics = fx.comics.filter((c) => c.life > 0);
  for (const d of fx.dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.96; d.vy *= 0.96; d.r += d.grow * dt; d.life -= dt; }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  fx.popups = fx.popups.filter((p) => p.life > 0);
  fx.dust = fx.dust.filter((d) => d.life > 0);
}
