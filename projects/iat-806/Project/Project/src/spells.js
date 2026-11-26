import * as C from "./config.js";
import { s, cat } from "./state.js";
import { dist } from "./utils.js";

// Shots fly toward whichever side the cat is on.
export function spawn(x, y, speed, type, homing = 0) {
  const dir = cat.x >= s.player.x ? 1 : -1;
  s.projectiles.push({ x, y, vx: dir * speed, vy: 0, type, homing });
}

export function castSpell(name, now, usesShield = true) {
  // Combo: three different spells within the window
  s.recentCasts.push({ name, t: now });
  s.recentCasts = s.recentCasts.filter((c) => now - c.t < C.COMBO_WINDOW_MS);
  if (new Set(s.recentCasts.map((c) => c.name)).size >= 3) {
    s.comboPending = true;
    s.recentCasts = [];
    s.spellHistory = [];
    return;
  }
  if (!usesShield) return; // dance doesn't count toward the shield

  // Shield: same spell repeated
  s.spellHistory.push(name);
  if (s.spellHistory.length > C.SHIELD_AFTER) s.spellHistory.shift();
  const repeated =
    s.spellHistory.length === C.SHIELD_AFTER && s.spellHistory.every((x) => x === name);
  if (repeated) {
    s.shieldUntil = now + C.SHIELD_MS;
    s.shieldSpell = name;
    s.spellHistory = [];
  }
}

// SPELLS 1 + 2: orb (both wrists above nose) and launch (fast arm extension)
function orbAndLaunch(pts, now, dt) {
  const nose = pts[0], ls = pts[11], rs = pts[12], lw = pts[15], rw = pts[16];
  const mid = { x: (lw.x + rw.x) / 2, y: (lw.y + rw.y) / 2 };
  const raised = lw.y < nose.y && rw.y < nose.y;

  if (raised) {
    s.orbPos = mid;
    s.lastOrbTime = now;
    s.orbHeld = mid;
  }

  const ext = [dist(lw, ls), dist(rw, rs)];
  if (s.prevExt) {
    s.thrustSpeed = Math.max(
      (ext[0] - s.prevExt[0]) / dt / C.H,
      (ext[1] - s.prevExt[1]) / dt / C.H
    );
  }
  s.prevExt = ext;

  const charged = now - s.lastOrbTime < C.ORB_MEMORY_MS;
  if (charged && !raised && s.thrustSpeed > C.THRUST_SPEED && now - s.lastLaunch > C.LAUNCH_COOLDOWN_MS) {
    spawn(s.orbPos.x, s.orbPos.y, 1100, "launch");
    s.lastLaunch = now;
    castSpell("launch", now);
    s.lastOrbTime = -99999; // orb is used up
  }
  if (charged && !raised) s.orbFaded = mid;
}

// SPELL 3: wiggle (hips swinging side to side). Fires from your hands, so hand height aims it.
function wiggle(pts, now) {
  const hipX = s.player.x;
  s.hipHistory.push({ x: hipX, t: now });
  s.hipHistory = s.hipHistory.filter((h) => now - h.t < 1000);

  let reversals = 0, dir = 0, anchor = s.hipHistory[0].x;
  for (const h of s.hipHistory) {
    const d = h.x - anchor;
    if (Math.abs(d) > C.WIGGLE_AMPLITUDE) {
      const newDir = Math.sign(d);
      if (dir !== 0 && newDir !== dir) reversals++;
      dir = newDir;
      anchor = h.x;
    }
  }
  if (reversals >= C.WIGGLE_REVERSALS && now - s.lastWiggle > C.WIGGLE_COOLDOWN_MS) {
    spawn(hipX, (pts[15].y + pts[16].y) / 2, 900, "wiggle", C.WIGGLE_HOMING);
    s.lastWiggle = now;
    s.hipHistory = [];
    castSpell("wiggle", now);
  }
}

// SPELL 4: dance (sustained energetic movement)
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24];
function dance(pts, now, dt, active) {
  if (s.prevPts) {
    let total = 0;
    for (const i of JOINTS) total += dist(pts[i], s.prevPts[i]);
    const instant = total / JOINTS.length / dt / C.H;
    s.danceEnergy = s.danceEnergy * 0.9 + instant * 0.1; // smoothed
  }
  s.prevPts = pts;

  if (!active) { s.danceSince = null; return; }
  if (s.danceEnergy > C.DANCE_ENERGY) {
    if (!s.danceSince) s.danceSince = now;
    if (now - s.danceSince > C.DANCE_HOLD_MS && now - s.lastDance > C.DANCE_COOLDOWN_MS) {
      s.distractedUntil = now + C.DISTRACT_MS;
      s.shieldUntil = 0; // distraction drops the shield
      s.lastDance = now;
      s.danceSince = null;
      castSpell("dance", now, false);
    }
  } else {
    s.danceSince = null;
  }
}

// COMBO: fires when castSpell has seen three different spells
function combo() {
  if (!s.comboPending) return;
  spawn(s.player.x, s.player.y, 1300, "combo", C.COMBO_HOMING);
  s.comboPending = false;
}

export function updateSpells(pts, now, dt, active) {
  orbAndLaunch(pts, now, dt);
  wiggle(pts, now);
  dance(pts, now, dt, active);
  if (active) combo();
}
