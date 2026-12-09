import * as C from "./config.js";
import { s, cat } from "./state.js";
import { dist } from "./utils.js";
import { play, playFor } from "./sounds.js";
import { popup, burst } from "./fx.js";
import { discover as markFound, allFound } from "./players.js";
import { startFishRain } from "./glitch.js";

const SPELL_NAMES = { fireball: "Fireball", shockwave: "Shockwave", quake: "Quake", disco: "Disco", block: "Block", dodge: "Dodge" };
// First time this player casts a spell: reveal its name in the spell bar
export function discover(key) {
  if (markFound(key)) {
    popup("DISCOVERED: " + SPELL_NAMES[key].toUpperCase(), C.W / 2, 190, "#2fa84f", 38);
    if (allFound()) startFishRain(performance.now()); // found every spell
  }
}

// Cooldown gate: own cooldown + shared global cooldown. Shows RECHARGING if you try too early.
export function ready(now, last, cd) {
  const ok = now - last > cd && now - s.lastCast > C.GCD_MS;
  if (!ok && now - s.lastNotReady > 900) {
    s.lastNotReady = now;
    popup("RECHARGING", s.player.x, s.player.y - 170, "#9a9a9a", 26);
  }
  return ok;
}
export const markCast = (now) => { s.lastCast = now; };

// Shots fly toward whichever side the cat is on.
export function spawn(x, y, speed, type, homing = 0) {
  const dir = cat.x >= s.player.x ? 1 : -1;
  s.projectiles.push({ x, y, vx: dir * speed, vy: 0, type, homing });
}

// SPELL 1: orb (both wrists above nose), then launch (fast arm extension)
function orbAndLaunch(pts, now, dt) {
  const nose = pts[0], ls = pts[11], rs = pts[12], lw = pts[15], rw = pts[16];
  const mid = { x: (lw.x + rw.x) / 2, y: (lw.y + rw.y) / 2 };
  const raised = lw.y < nose.y && rw.y < nose.y;

  if (raised) { s.orbPos = mid; s.lastOrbTime = now; s.orbHeld = mid; }

  const ext = [dist(lw, ls), dist(rw, rs)];
  if (s.prevExt) {
    s.thrustSpeed = Math.max(
      (ext[0] - s.prevExt[0]) / dt / C.H,
      (ext[1] - s.prevExt[1]) / dt / C.H
    );
  }
  s.prevExt = ext;

  const charged = now - s.lastOrbTime < C.ORB_MEMORY_MS;
  if (charged && !raised && s.thrustSpeed > C.THRUST_SPEED && ready(now, s.lastLaunch, C.LAUNCH_COOLDOWN_MS)) {
    spawn(s.orbPos.x, s.orbPos.y, C.PLAYER_FIREBALL_SPEED, "launch", C.LAUNCH_HOMING);
    s.lastLaunch = now;
    markCast(now);
    discover("fireball");
    s.lastOrbTime = -99999;
    play("launch");
    popup("FIREBALL!", s.orbPos.x, s.orbPos.y - 40, "#ffd84d");
  }
  if (charged && !raised) s.orbFaded = mid;
}

// SPELL 2: dance (sustained energetic movement) distracts the cat
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24];
function dance(pts, now, dt, active) {
  if (s.prevPts) {
    let total = 0;
    for (const i of JOINTS) total += dist(pts[i], s.prevPts[i]);
    const instant = total / JOINTS.length / dt / C.H;
    s.danceEnergy = s.danceEnergy * 0.8 + instant * 0.2; // runs once per camera frame
  }
  s.prevPts = pts;

  if (!active) { s.danceSince = null; return; }
  if (s.danceEnergy > C.DANCE_ENERGY) {
    if (!s.danceSince) s.danceSince = now;
    const hold = s.laser ? 1000 : C.DANCE_HOLD_MS;
    if (now - s.danceSince > hold && (s.laser || now - s.lastDance > C.DANCE_COOLDOWN_MS)) {
      s.distractedUntil = now + C.DISTRACT_MS;
      s.lastDance = now;
      s.danceSince = null;
      playFor("disco", C.DISTRACT_MS);
      discover("disco");
      popup("DISCO TIME!", C.DISCO_X, C.DISCO_Y + 120, "#ff7bff", 44);
      burst(C.DISCO_X, C.DISCO_Y, "#fff59d", 24);
    }
  } else {
    s.danceSince = null;
  }
}

export function updateSpells(pts, now, dt, active) {
  orbAndLaunch(pts, now, dt);
  dance(pts, now, dt, active);
}
