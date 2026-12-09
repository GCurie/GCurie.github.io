import * as C from "./config.js";
import { s } from "./state.js";
import { dist } from "./utils.js";
import { spawn, ready, markCast, discover } from "./spells.js";
import { trigger } from "./glitch.js";
import { play } from "./sounds.js";
import { popup, dustPuff } from "./fx.js";

// CLAP: hands come together fast -> shockwave ring
function clap(pts, now) {
  const lw = pts[15], rw = pts[16];
  const sw = Math.abs(pts[11].x - pts[12].x) || 1;
  const d = dist(lw, rw);
  s.wristDistHist.push({ d, t: now });
  s.wristDistHist = s.wristDistHist.filter((e) => now - e.t < C.CLAP_WINDOW_MS);
  const widest = Math.max(...s.wristDistHist.map((e) => e.d));
  if (!s.orbHeld && d < sw * C.CLAP_CLOSE && widest > sw * C.CLAP_OPEN && ready(now, s.lastClap, C.CLAP_COOLDOWN_MS)) {
    const x = (lw.x + rw.x) / 2, y = (lw.y + rw.y) / 2;
    s.rings.push({ x, y, r: 20, hit: false });
    s.lastClap = now;
    markCast(now);
    discover("shockwave");
    s.wristDistHist = [];
    play("clap");
    popup("CLAP!", x, y - 40, "#a5d8ff");
  }
}

// JUMP: hips rise quickly -> ground shockwave toward the cat
function jump(pts, now) {
  const hipY = s.player.y;
  s.hipYHist.push({ y: hipY, t: now });
  s.hipYHist = s.hipYHist.filter((e) => now - e.t < C.JUMP_WINDOW_MS);
  const lowest = Math.max(...s.hipYHist.map((e) => e.y));
  const justDucked = now - s.lastDuckTime < 700;
  if (!justDucked && lowest - hipY > C.JUMP_RISE_PX && ready(now, s.lastJump, C.JUMP_COOLDOWN_MS)) {
    const floorY = s.figFloorY ?? Math.max(pts[27].y, pts[28].y);
    spawn(s.player.x, floorY, C.QUAKE_SPEED, "quake", C.JUMP_HOMING);
    s.lastJump = now;
    markCast(now);
    discover("quake");
    trigger("quake", now); // screen tilts
    s.hipYHist = [];
    play("jump");
    const lx = s.player.x;
    dustPuff(lx, floorY, 22);
    setTimeout(() => dustPuff(lx, floorY, 16), 520); // landing puff
    popup("QUAKE!", s.player.x, hipY - 120, "#e0a96d");
  }
}

// CROSS-ARM BLOCK: wrists crossed in front of the chest -> blocks the next fireball
function block(pts, now) {
  const ls = pts[11], rs = pts[12], lw = pts[15], rw = pts[16];
  const cx = (ls.x + rs.x) / 2;
  const margin = (Math.abs(ls.x - rs.x) || 1) * C.BLOCK_CROSS;
  const crossed =
    Math.sign(lw.x - cx) !== Math.sign(ls.x - cx) && Math.abs(lw.x - cx) > margin &&
    Math.sign(rw.x - cx) !== Math.sign(rs.x - cx) && Math.abs(rw.x - cx) > margin &&
    lw.y > pts[0].y && lw.y < s.player.y && rw.y > pts[0].y && rw.y < s.player.y;
  if (crossed) {
    if (!s.blockSince) s.blockSince = now;
    if (now - s.blockSince > C.BLOCK_HOLD_MS) {
      s.blockUntil = now + C.BLOCK_GRACE_MS;
    }
  } else {
    s.blockSince = null;
  }
}

export function updateMoves(pts, now, active) {
  if (active) { clap(pts, now); jump(pts, now); }
  block(pts, now);
}

export function resetMoves() {
  s.wristDistHist = [];
  s.hipYHist = [];
  s.blockSince = null;
}
