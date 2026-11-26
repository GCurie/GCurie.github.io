import * as C from "./config.js";
import { s, cat } from "./state.js";
import { dist, clamp } from "./utils.js";

const nextDelay = () =>
  C.ATTACK_DELAY_MS[0] + Math.random() * (C.ATTACK_DELAY_MS[1] - C.ATTACK_DELAY_MS[0]);

// ---------- Movement: the cat runs around you ----------
function pickTarget(now) {
  const centre = s.player ?? { x: C.W / 2, y: C.H / 2 };
  const angle = Math.random() * Math.PI * 2;
  const ring = C.CAT_RING[0] + Math.random() * (C.CAT_RING[1] - C.CAT_RING[0]);
  cat.tx = clamp(centre.x + Math.cos(angle) * ring, cat.r + 40, C.W - cat.r - 40);
  cat.ty = clamp(centre.y + Math.sin(angle) * ring * 0.6, cat.r + 110, C.H - cat.r - 40);
  cat.retargetAt = now + C.CAT_RETARGET_MS;
}

export function updateCat(now, dt) {
  if (cat.health <= 0) return;
  if (s.attack && s.attack.phase === "telegraph") return; // stands still while winding up

  if (now < s.distractedUntil) {
    if (!C.CAT_FOLLOWS_DISCO) return;
    cat.tx = C.DISCO_X;
    cat.ty = C.DISCO_Y + 200;
  } else if (now > cat.retargetAt || dist(cat, { x: cat.tx, y: cat.ty }) < 20) {
    pickTarget(now);
  }

  const dx = cat.tx - cat.x, dy = cat.ty - cat.y, d = Math.hypot(dx, dy);
  if (d > 4) {
    const step = Math.min(C.CAT_SPEED * dt, d);
    cat.x += (dx / d) * step;
    cat.y += (dy / d) * step;
  }
}

// ---------- Counterattack + your defence (duck / sidestep) ----------
export function updateAttack(pts, now, dt, active) {
  const nose = pts[0], ls = pts[11], rs = pts[12];
  const hipX = s.player.x, hipY = s.player.y;

  const bodyHeight = hipY - nose.y; // shrinks when you crouch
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
    s.attack = {
      phase: "telegraph", startedAt: now,
      tx: hipX, ty: (ls.y + rs.y) / 2,   // aimed at where you stood when the wind-up began
      x: cat.x, y: cat.y,
    };
  }
  const a = s.attack;
  if (a && a.phase === "telegraph" && now - a.startedAt > C.TELEGRAPH_MS) {
    a.phase = "fly";
    a.x = cat.x;
    a.y = cat.y;
  }
  if (a && a.phase === "fly") {
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
    const step = C.FIREBALL_SPEED * dt;
    if (d <= step) {
      const sidestepped = Math.abs(hipX - a.tx) > C.SIDESTEP_PX;
      if (!ducking && !sidestepped && !blocking) {
        s.playerHealth--;
        s.hurtUntil = now + 400;
      }
      s.attack = null;
      s.nextAttackAt = now + nextDelay();
    } else {
      a.x += (dx / d) * step;
      a.y += (dy / d) * step;
    }
  }
}

// Called when nobody is in view
export function pauseAttacks(dt) {
  s.attack = null;
  s.nextAttackAt += dt * 1000;
}
