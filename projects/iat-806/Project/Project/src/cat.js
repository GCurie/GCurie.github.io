import * as C from "./config.js";
import { s, cat } from "./state.js";
import { play } from "./sounds.js";
import { popup, burst, shake } from "./fx.js";

const nextDelay = () =>
  C.ATTACK_DELAY_MS[0] + Math.random() * (C.ATTACK_DELAY_MS[1] - C.ATTACK_DELAY_MS[0]);

// ---------- Movement: the cat slides up and down on the right ----------
export function updateCat(now, dt) {
  cat.x = C.CAT_X;
  if (cat.health <= 0) return;
  if (s.attack && s.attack.phase === "telegraph") return;
  if (now < s.distractedUntil) return; // dancing at the disco, stays put

  if (now > cat.retargetAt || Math.abs(cat.ty - cat.y) < 10) {
    cat.ty = C.CAT_Y_RANGE[0] + Math.random() * (C.CAT_Y_RANGE[1] - C.CAT_Y_RANGE[0]);
    cat.retargetAt = now + C.CAT_RETARGET_MS;
  }
  const d = cat.ty - cat.y;
  cat.y += Math.sign(d) * Math.min(C.CAT_SPEED * dt, Math.abs(d));
}

// ---------- Counterattack + your defence (duck / sidestep / block) ----------
export function updateAttack(pts, now, dt, active) {
  const nose = pts[0], ls = pts[11], rs = pts[12];
  const hipX = s.player.x, hipY = s.player.y;

  const bodyHeight = hipY - nose.y;
  s.heightHistory.push({ h: bodyHeight, t: now });
  s.heightHistory = s.heightHistory.filter((e) => now - e.t < 4000);
  const standHeight = Math.max(...s.heightHistory.map((e) => e.h));
  const ducking = bodyHeight < standHeight * C.DUCK_RATIO;
  if (ducking) s.lastDuckTime = now;
  const blocking = now < s.blockUntil;

  if (!active) return;

  if (now < s.distractedUntil) {
    s.attack = null;
    s.nextAttackAt = s.distractedUntil + 1500;
  }
  if (!s.attack && now > s.nextAttackAt) {
    s.attack = { phase: "telegraph", startedAt: now, tx: hipX, ty: (ls.y + rs.y) / 2, x: cat.x, y: cat.y };
    play("telegraph");
  }
  const a = s.attack;
  if (a && a.phase === "telegraph" && now - a.startedAt > C.TELEGRAPH_MS) {
    a.phase = "fly"; a.x = cat.x; a.y = cat.y;
  }
  if (a && a.phase === "fly") {
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
    const step = C.FIREBALL_SPEED * dt;
    if (d <= step) {
      const sidestepped = Math.abs(hipX - a.tx) > C.SIDESTEP_PX;
      const px = a.tx, py = hipY - 130;
      if (blocking) popup("BLOCKED!", px, py, "#74c0fc", 40);
      else if (ducking) popup("DUCKED!", px, py, "#8ce99a", 40);
      else if (sidestepped) popup("DODGED!", px, py, "#8ce99a", 40);
      else {
        s.playerHealth--;
        s.hurtUntil = now + 400;
        play("hurt");
        shake(now, 12, 300);
        burst(px, a.ty, "#ff6b6b", 20);
        popup("OUCH!", px, py, "#ff6b6b", 44);
      }
      s.attack = null;
      s.nextAttackAt = now + nextDelay();
    } else {
      a.x += (dx / d) * step;
      a.y += (dy / d) * step;
    }
  }
}

export function pauseAttacks(dt) {
  s.attack = null;
  s.nextAttackAt += dt * 1000;
}
