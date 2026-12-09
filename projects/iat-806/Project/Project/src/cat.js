import * as C from "./config.js";
import { s, cat } from "./state.js";
import { play } from "./sounds.js";
import { popup, burst, shake, comic } from "./fx.js";
import { discover } from "./spells.js";
import { trigger } from "./glitch.js";
import { fightMusic } from "./sounds.js";

const rand = (r) => r[0] + Math.random() * (r[1] - r[0]);
const phaseOf = (h) => (h > C.PHASE2_HP ? 1 : h > C.PHASE3_HP ? 2 : 3);

export function resetCatFight(now) {
  s.catShieldUntil = 0;
  s.nextShieldAt = now + 8000;
}

// ---------- Phases, movement (up and down on the right), shield ----------
export function updateCat(now, dt) {
  cat.x = C.CAT_X;
  cat.scale +=
    ((s.phase >= 2 ? C.PHASE2_SCALE : 1) - cat.scale) * Math.min(1, dt * 4);
  cat.r = 55 * cat.scale;
  if (s.mode !== "play") return;

  const ph = phaseOf(cat.health);
  if (cat.health > 0 && ph !== s.phase) {
    if (ph > s.phase) {
      s.banner = {
        title: `PHASE ${ph}`,
        color: ph === 3 ? "#e5484d" : "#111",
        flash: ph === 3,
        t0: now,
        until: now + 2000,
        sub:
          ph === 2
            ? "The cat is going crazy. Restore it quick!"
            : "Laser incoming. Dance to escape!",
      };
      s.slowUntil = now + C.SLOWMO_MS;
      s.phaseAt = now;
      fightMusic(ph);
      if (ph === 3) s.p3Ms = s.roundMs;
      shake(now, 14, 450);
      burst(cat.x, cat.y, "#e5484d", 30);
      s.attack = null;
      s.catShieldUntil = 0;
      if (ph === 3) s.nextAttackAt = now + 2500;
    }
    s.phase = ph;
  }

  if (cat.health <= 0 || now < s.distractedUntil) {
    s.catShieldUntil = 0;
    return;
  }
  if (now < cat.staggerUntil) return; // stunned: no moving, no new shield

  if (
    s.phase < 3 &&
    !s.attack &&
    now >= s.catShieldUntil &&
    now > s.nextShieldAt &&
    s.player
  ) {
    s.catShieldUntil = now + C.CAT_SHIELD_MS;
    s.nextShieldAt = s.catShieldUntil + rand(C.CAT_SHIELD_EVERY_MS);
    popup("SHIELD UP - clap to break it", cat.x - 120, cat.y - 100, "#111", 28);
  }

  if (s.attack?.phase === "telegraph" || s.laser) return; // stands still
  if (now > cat.retargetAt) {
    // random destination, speed and timing (sometimes it just stops) so it can't be predicted
    cat.ty = Math.random() < 0.2 ? cat.y : rand(C.CAT_Y_RANGE);
    cat.speed = rand(C.CAT_SPEED_RANGE);
    cat.retargetAt = now + rand(C.CAT_RETARGET_MS);
  }
  const d = cat.ty - cat.y,
    speed = (cat.speed || 200) * (s.phase >= 2 ? C.PHASE2_SPEED : 1);
  cat.y += Math.sign(d) * Math.min(speed * dt, Math.abs(d));
}

function hurtPlayer(now, x, y) {
  s.playerHealth--;
  s.hurtUntil = now + 400;
  s.freezeUntil = now + 80;
  play("hurt");
  shake(now, 12, 300);
  burst(x, y, "#e5484d", 20);
  comic("boom", x, y - 40);
}

// Phase 3: a laser that tracks you. Ducking, blocking and sidestepping don't work: dance!
function updateLaser(now, px, py) {
  if (!s.laser && now > s.nextAttackAt && now >= s.catShieldUntil && now >= cat.staggerUntil)
    s.laser = { phase: "charge", startedAt: now, lastTick: 0, tx: px, ty: py };
  const L = s.laser;
  if (!L) return;
  L.tx = px;
  L.ty = py;
  if (L.phase === "charge" && now - L.startedAt > C.LASER_CHARGE_MS) {
    L.phase = "fire";
    L.lastTick = now;
    shake(now, 8, 250);
  }
  if (L.phase === "fire" && now - L.lastTick > C.LASER_TICK_MS) {
    L.lastTick = now;
    hurtPlayer(now, px, py);
  }
}

// ---------- Counterattack + your defence (duck / sidestep / block) ----------
export function updateAttack(pts, now, dt, active) {
  const nose = pts[0],
    ls = pts[11],
    rs = pts[12];
  const hipX = s.player.x,
    hipY = s.player.y;

  const bodyHeight = hipY - nose.y;
  s.heightHistory.push({ h: bodyHeight, t: now });
  s.heightHistory = s.heightHistory.filter((e) => now - e.t < 4000);
  const standHeight = Math.max(...s.heightHistory.map((e) => e.h));
  const ducking = bodyHeight < standHeight * C.DUCK_RATIO;
  if (ducking) s.lastDuckTime = now;
  const blocking = now < s.blockUntil;

  if (!active) return;

  if (now < s.distractedUntil) {
    // dancing switches off fireballs and the laser
    s.attack = null;
    s.laser = null;
    s.nextAttackAt =
      s.distractedUntil + (s.phase === 3 ? C.LASER_COOLDOWN_MS : 1500);
  }
  if (s.phase === 3) {
    updateLaser(now, hipX, (ls.y + rs.y) / 2);
    return;
  }

  if (!s.attack && now > s.nextAttackAt && now >= s.catShieldUntil && now >= cat.staggerUntil) {
    s.attack = {
      phase: "telegraph",
      startedAt: now,
      tx: hipX,
      ty: (ls.y + rs.y) / 2,
      x: cat.x,
      y: cat.y,
    };
  }
  const a = s.attack;
  if (a && a.phase === "telegraph" && now - a.startedAt > C.TELEGRAPH_MS) {
    a.phase = "fly";
    a.x = cat.x;
    a.y = cat.y;
  }
  if (a && a.phase === "fly") {
    const dx = a.tx - a.x,
      dy = a.ty - a.y,
      d = Math.hypot(dx, dy);
    const step = C.FIREBALL_SPEED * dt;
    if (d <= step) {
      const sidestepped = Math.abs(hipX - a.tx) > C.SIDESTEP_PX;
      const px = a.tx,
        py = hipY - 130;
      if (blocking || ducking || sidestepped) {
        play("block");
        discover(blocking ? "block" : "dodge");
        if (blocking) trigger("wall", now); // invisible wall the cat bonks into
        popup(
          blocking ? "BLOCKED" : ducking ? "DUCKED" : "DODGED",
          px,
          py,
          "#111",
          44,
        );
      } else {
        hurtPlayer(now, px, a.ty);
        popup("OUCH", px, py, "#e5484d", 48);
      }
      s.attack = null;
      s.nextAttackAt = now + rand(C.ATTACK_DELAY_MS);
    } else {
      a.x += (dx / d) * step;
      a.y += (dy / d) * step;
    }
  }
}

export function pauseAttacks(dt) {
  s.attack = null;
  s.laser = null;
  s.nextAttackAt += dt * 1000;
}
