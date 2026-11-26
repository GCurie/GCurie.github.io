import * as C from "./config.js";
import { s } from "./state.js";
import { dist } from "./utils.js";
import { castSpell, spawn } from "./spells.js";

// CLAP: hands come together fast -> shockwave ring from your hands
function clap(pts, now) {
  const lw = pts[15], rw = pts[16];
  const sw = Math.abs(pts[11].x - pts[12].x) || 1;
  const d = dist(lw, rw);
  s.wristDistHist.push({ d, t: now });
  s.wristDistHist = s.wristDistHist.filter((e) => now - e.t < C.CLAP_WINDOW_MS);
  const widest = Math.max(...s.wristDistHist.map((e) => e.d));
  if (!s.orbHeld && d < sw * C.CLAP_CLOSE && widest > sw * C.CLAP_OPEN && now - s.lastClap > C.CLAP_COOLDOWN_MS) {
    s.rings.push({ x: (lw.x + rw.x) / 2, y: (lw.y + rw.y) / 2, r: 20, hit: false });
    s.lastClap = now;
    s.wristDistHist = [];
    castSpell("clap", now);
  }
}

// JUMP: hips rise quickly -> ground shockwave that runs toward the cat
function jump(pts, now) {
  const hipY = s.player.y;
  s.hipYHist.push({ y: hipY, t: now });
  s.hipYHist = s.hipYHist.filter((e) => now - e.t < C.JUMP_WINDOW_MS);
  const lowest = Math.max(...s.hipYHist.map((e) => e.y));
  const justDucked = now - s.lastDuckTime < 700; // standing up from a duck isn't a jump
  if (!justDucked && lowest - hipY > C.JUMP_RISE_PX && now - s.lastJump > C.JUMP_COOLDOWN_MS) {
    const floorY = Math.max(pts[27].y, pts[28].y);
    spawn(s.player.x, floorY, 700, "quake", C.JUMP_HOMING);
    s.lastJump = now;
    s.hipYHist = [];
    castSpell("jump", now);
  }
}

// WINDMILL: an arm sweeps a big circle -> boomerang that flies out and returns
const ARMS = [[11, 15], [12, 16]]; // [shoulder, wrist]
function windmill(pts, now) {
  ARMS.forEach(([si, wi], i) => {
    const arm = s.arms[i], sh = pts[si], wr = pts[wi];
    const a = Math.atan2(wr.y - sh.y, wr.x - sh.x);
    if (arm.prev !== null) {
      let da = a - arm.prev;
      if (da > Math.PI) da -= 2 * Math.PI;
      if (da < -Math.PI) da += 2 * Math.PI;
      arm.ang += da;
    }
    arm.prev = a;
    arm.hist.push({ ang: arm.ang, r: dist(sh, wr), t: now });
    arm.hist = arm.hist.filter((e) => now - e.t < C.WINDMILL_WINDOW_MS);
  });
  if (now - s.lastWindmill < C.WINDMILL_COOLDOWN_MS || s.projectiles.some((p) => p.type === "boomerang")) return;

  for (let i = 0; i < 2; i++) {
    const h = s.arms[i].hist;
    if (h.length < 5) continue;
    const sweep = Math.abs(h[h.length - 1].ang - h[0].ang);
    const avgR = h.reduce((t, e) => t + e.r, 0) / h.length;
    if (sweep > C.WINDMILL_SWEEP && avgR > C.WINDMILL_MIN_RADIUS) {
      const wr = pts[ARMS[i][1]];
      s.projectiles.push({ type: "boomerang", x: wr.x, y: wr.y, ox: wr.x, oy: wr.y, vx: 0, vy: 0, phase: "out", lastHit: -99999 });
      s.lastWindmill = now;
      s.arms.forEach((a) => (a.hist = []));
      castSpell("windmill", now);
      break;
    }
  }
}

// CROSS-ARM BLOCK: wrists crossed in front of the chest -> blocks the next fireball.
// A defence, so it does not count as a spell for shields or combos.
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
    if (now - s.blockSince > C.BLOCK_HOLD_MS) s.blockUntil = now + C.BLOCK_GRACE_MS;
  } else {
    s.blockSince = null;
  }
}

export function updateMoves(pts, now, active) {
  if (active) { clap(pts, now); jump(pts, now); windmill(pts, now); }
  block(pts, now);
}

// Called when nobody is in view
export function resetMoves() {
  s.wristDistHist = [];
  s.hipYHist = [];
  s.blockSince = null;
  s.arms.forEach((a) => { a.prev = null; a.hist = []; });
}
