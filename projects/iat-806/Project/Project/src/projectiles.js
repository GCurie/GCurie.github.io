import * as C from "./config.js";
import { s, cat } from "./state.js";
import { dist } from "./utils.js";
import { play } from "./sounds.js";
import { popup, burst, shake, dustPuff, comic } from "./fx.js";
import { trigger, fishLuck } from "./glitch.js";

const DAMAGE = { quake: C.JUMP_DAMAGE };

function hitCat(dmg, now, color, sticker) {
  if (cat.health <= 0) return;
  if (now < cat.staggerUntil) { dmg = Math.round(dmg * C.STAGGER_BONUS); sticker = "boom"; }
  cat.health -= dmg;
  cat.hitUntil = now + 500; // crying cat shows for half a second
  play("hit");
  s.freezeUntil = now + C.HITSTOP_MS; // hit-stop
  burst(cat.x - 40, cat.y, color, 14);
  comic(sticker, cat.x - 70, cat.y - 20);
  popup("-" + dmg, cat.x - 40, cat.y - 90, "#e5484d", 40);
  shake(now, 6, 150);
  if (cat.health <= 0) {
    burst(cat.x, cat.y, "#8ce99a", 50);
    s.freezeUntil = now + C.KILL_HITSTOP_MS;
    shake(now, 16, 500);
  }
}

export function updateProjectiles(now, dt) {
  for (const p of s.projectiles) {
    if (p.homing) p.vy = (cat.y - p.y) * p.homing;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === "quake") dustPuff(p.x - Math.sign(p.vx) * 30, p.y + 12, 2, -Math.sign(p.vx) * 60);
    if (p.x > C.W + 50 || p.x < -50) p.dead = true;

    if (!p.dead && cat.health > 0 && dist(p, cat) < cat.r) {
      p.dead = true;
      if (now < s.catShieldUntil) {
        burst(p.x, p.y, "#4cc9f0", 12);
        popup("BLOCKED", cat.x - 120, cat.y - 90, "#111", 34);
      } else {
        if (p.type === "launch") { trigger("balloon", now); fishLuck(now); } // cat puffs up like a balloon
        hitCat(DAMAGE[p.type] ?? C.HIT_DAMAGE, now, "#f5a623", p.type === "quake" ? "boom" : "pow");
      }
    }
  }
  s.projectiles = s.projectiles.filter((p) => !p.dead);
}

// Clap shockwaves pass through (and break) the cat's shield
export function updateRings(now, dt) {
  for (const r of s.rings) {
    r.r += C.CLAP_RING_SPEED * dt;
    if (!r.hit && cat.health > 0 && r.r <= C.CLAP_RADIUS && r.r >= dist(r, cat) - cat.r) {
      r.hit = true;
      // Clap does no damage: it breaks the shield and staggers the cat (interrupting any wind-up).
      const shielded = now < s.catShieldUntil;
      s.catShieldUntil = 0;
      trigger("stretch", now); // cat stretches like rubber
      cat.staggerUntil = now + (shielded ? C.STAGGER_MS : C.CLAP_STAGGER_MS);
      if (s.attack?.phase === "telegraph") s.attack = null;
      if (s.laser?.phase === "charge") s.laser = null;
      s.nextAttackAt = Math.max(s.nextAttackAt, cat.staggerUntil + 1000);
      play("block");
      burst(cat.x, cat.y, "#4cc9f0", 30);
      if (shielded) popup("SHIELD BROKEN", cat.x - 120, cat.y - 100, "#111", 34);
      shake(now, 6, 150);
    }
  }
  s.rings = s.rings.filter((r) => r.r < C.CLAP_RADIUS);
}
