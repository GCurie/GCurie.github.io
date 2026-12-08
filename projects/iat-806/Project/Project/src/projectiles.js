import * as C from "./config.js";
import { s, cat } from "./state.js";
import { dist } from "./utils.js";
import { play } from "./sounds.js";
import { popup, burst, shake } from "./fx.js";

const DAMAGE = { quake: C.JUMP_DAMAGE };

function hitCat(dmg, now, color) {
  if (cat.health <= 0) return;
  cat.health -= dmg;
  cat.hitUntil = now + 150;
  play("hit");
  burst(cat.x - 40, cat.y, color, 14);
  popup("-" + dmg, cat.x - 40, cat.y - 110, "#ffd84d", 40);
  shake(now, 6, 150);
  if (cat.health <= 0) {
    s.wins++;
    play("win");
    burst(cat.x, cat.y, "#8ce99a", 50);
  }
}

export function updateProjectiles(now, dt) {
  for (const p of s.projectiles) {
    if (p.homing) p.vy = (cat.y - p.y) * p.homing;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x > C.W + 50 || p.x < -50) p.dead = true;

    if (!p.dead && cat.health > 0 && dist(p, cat) < cat.r) {
      hitCat(DAMAGE[p.type] ?? C.HIT_DAMAGE, now, p.type === "quake" ? "#c08552" : "#ffd84d");
      p.dead = true;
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
      hitCat(C.CLAP_DAMAGE, now, "#a5d8ff");
    }
  }
  s.rings = s.rings.filter((r) => r.r < C.CLAP_RADIUS);
}
