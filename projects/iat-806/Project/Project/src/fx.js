// Particles, floating text and screen shake
export const fx = { particles: [], popups: [], shakeUntil: 0, shakeMag: 0 };

export function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 100 + Math.random() * 300;
    fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, max: 0.6, color });
  }
}
export function popup(text, x, y, color = "#fff", size = 34) {
  fx.popups.push({ text, x, y, life: 1.1, max: 1.1, color, size });
}
export function shake(now, mag = 8, ms = 200) {
  fx.shakeUntil = now + ms; fx.shakeMag = mag;
}
export function updateFx(dt) {
  for (const p of fx.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.life -= dt; }
  for (const p of fx.popups) { p.y -= 50 * dt; p.life -= dt; }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  fx.popups = fx.popups.filter((p) => p.life > 0);
}
