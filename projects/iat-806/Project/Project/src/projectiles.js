import * as C from "./config.js";
import { s, cat } from "./state.js";
import { dist } from "./utils.js";

const DAMAGE = { combo: C.COMBO_DAMAGE, quake: C.JUMP_DAMAGE, boomerang: C.BOOMERANG_DAMAGE };

// Boomerang: chases the cat, turns back at max range or after a hit, then returns to you.
function moveBoomerang(p, dt) {
  const target = p.phase === "out" ? cat : s.player;
  if (!target) { p.dead = true; return; }
  const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy) || 1;
  const step = Math.min(C.BOOMERANG_SPEED * dt, d);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  if (p.phase === "out" && Math.hypot(p.x - p.ox, p.y - p.oy) > C.BOOMERANG_RANGE) p.phase = "back";
  if (p.phase === "back" && d < 40) p.dead = true;
}

export function updateProjectiles(now, dt) {
  for (const p of s.projectiles) {
    if (p.type === "boomerang") {
      moveBoomerang(p, dt);
    } else {
      if (p.homing) p.vy = (cat.y - p.y) * p.homing; // steer toward the cat's height
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x > C.W + 50 || p.x < -50) p.dead = true;
    }

    const canHit = p.type !== "boomerang" || now - p.lastHit > 400;
    if (!p.dead && canHit && cat.health > 0 && dist(p, cat) < cat.r) {
      const blocked = now < s.shieldUntil && p.type === s.shieldSpell;
      if (!blocked) cat.health -= DAMAGE[p.type] ?? C.HIT_DAMAGE;
      if (p.type === "boomerang") {
        p.lastHit = now;
        p.phase = "back";
      } else {
        p.dead = true;
      }
    }
  }
  s.projectiles = s.projectiles.filter((p) => !p.dead);
}

// Clap shockwaves
export function updateRings(now, dt) {
  for (const r of s.rings) {
    r.r += C.CLAP_RING_SPEED * dt;
    if (!r.hit && cat.health > 0 && r.r <= C.CLAP_RADIUS && r.r >= dist(r, cat) - cat.r) {
      r.hit = true;
      const blocked = now < s.shieldUntil && s.shieldSpell === "clap";
      if (!blocked) cat.health -= C.CLAP_DAMAGE;
    }
  }
  s.rings = s.rings.filter((r) => r.r < C.CLAP_RADIUS);
}
