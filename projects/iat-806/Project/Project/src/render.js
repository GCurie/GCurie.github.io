import * as C from "./config.js";
import { s, cat } from "./state.js";
import { fx } from "./fx.js";
import { current, names, leaderboard } from "./players.js";

// Layers: paper background <img> -> `back` canvas -> animated GIFs -> `front` canvas (HUD, popups)
const backEl = document.getElementById("canvas"), frontEl = document.getElementById("fg");
const back = backEl.getContext("2d"), front = frontEl.getContext("2d");
const fit = document.getElementById("fit");

// Render the canvases at the screen's real pixel density so text and lines are sharp
let ratio = 1;
function resize() {
  const f = Math.min(innerWidth / C.W, innerHeight / C.H);
  fit.style.transform = `translate(-50%,-50%) scale(${f})`;
  ratio = Math.min(3, (window.devicePixelRatio || 1) * f);
  for (const el of [backEl, frontEl]) { el.width = Math.round(C.W * ratio); el.height = Math.round(C.H * ratio); }
}
resize();
window.addEventListener("resize", resize);
function begin(c) {
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.imageSmoothingQuality = "high";
  c.clearRect(0, 0, C.W, C.H);
}
const stage = document.getElementById("stage");
stage.style.transformOrigin = "0 0";
const layer = document.getElementById("gifs");
let ctx = back;

const FONT = "'Inter', system-ui, sans-serif";
const INK = "#111", GREY = "#6b6b6b", RED = "#e5484d", BLUE = "#2f7de1";

// ---------- GIF / image sprites ----------
const sprites = [];
function makeSprite(src) {
  const el = new Image();
  const sp = { el, ok: false, used: false, shown: false };
  el.style.cssText = "position:absolute;left:0;top:0;display:none;pointer-events:none";
  el.onload = () => { sp.ok = el.naturalWidth > 0; };
  el.src = src;
  layer.appendChild(el);
  sprites.push(sp);
  return sp;
}
function place(sp, x, y, w, o = {}) {
  if (!sp.ok) return false;
  const h = (w * sp.el.naturalHeight) / sp.el.naturalWidth, st = sp.el.style;
  st.width = w + "px";
  st.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(${o.rot || 0}rad) scaleX(${o.flip ? -1 : 1})`;
  st.filter = o.filter || "none";
  if (!sp.shown) { st.display = "block"; sp.shown = true; }
  sp.used = true;
  return true;
}
function flushSprites() {
  for (const sp of sprites) {
    if (!sp.used && sp.shown) { sp.el.style.display = "none"; sp.shown = false; }
    sp.used = false;
  }
}

const CAT = {
  normal: makeSprite("assets/normal.gif"), attack: makeSprite("assets/popcat.gif"),
  spinning: makeSprite("assets/spinning.gif"), hurt: makeSprite("assets/cryingcat.png"),
  shield: makeSprite("assets/shield.gif"), celebrate: makeSprite("assets/celebrate.gif"),
};
const discoSprite = makeSprite("assets/discoball.gif");
const fireSprites = Array.from({ length: 6 }, () => makeSprite("assets/fireball.gif"));
const titleCat = makeSprite("assets/normal.gif");
const COMIC = { boom: new Image(), pow: new Image() };
COMIC.boom.src = "assets/boom.png"; COMIC.pow.src = "assets/pow.png";

// ---------- Drawing helpers ----------
const circle = (x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
function txt(str, x, y, size, color, weight = 500, align = "left") {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(str, x, y);
}
// Bold text (plain, no outline)
function label(str, x, y, size, fill, align = "center", weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.fillStyle = fill; ctx.fillText(str, x, y);
}
function panel(x, y, w, h, r = 12) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.14)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 2;
  ctx.fillStyle = "rgba(255,255,255,0.88)"; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.restore();
}
function heart(cx, cy, sz, fill) {
  ctx.beginPath(); ctx.moveTo(cx, cy + sz * 0.9);
  ctx.bezierCurveTo(cx - sz * 1.4, cy - sz * 0.1, cx - sz * 0.8, cy - sz * 1.1, cx, cy - sz * 0.4);
  ctx.bezierCurveTo(cx + sz * 0.8, cy - sz * 1.1, cx + sz * 1.4, cy - sz * 0.1, cx, cy + sz * 0.9);
  ctx.fillStyle = fill; ctx.fill();
}
function drawOrb(x, y, r, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 2);
  g.addColorStop(0, `rgba(255,200,40,${alpha})`);
  g.addColorStop(0.4, `rgba(255,150,0,${0.6 * alpha})`);
  g.addColorStop(1, "rgba(255,150,0,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill();
}

function clearBack() { ctx = back; begin(back); }

// ---------- Stick figure ----------
// Landmarks are smoothed (less jitter), the spine runs head -> chest -> hips and the arms
// start ON the spine, and neck / torso / legs are shortened (see BODY in config.js).
let smoothed = null;
function smooth(pts, k = 0.55) {
  if (!smoothed) smoothed = pts.map((p) => ({ ...p }));
  else for (let i = 0; i < pts.length; i++) {
    smoothed[i].x += (pts[i].x - smoothed[i].x) * k;
    smoothed[i].y += (pts[i].y - smoothed[i].y) * k;
    smoothed[i].v = pts[i].v;
  }
  return smoothed;
}
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function drawStickFigure(raw) {
  const pts = smooth(raw), B = C.BODY;
  const earD = Math.hypot(pts[7].x - pts[8].x, pts[7].y - pts[8].y);
  const head = lerp(pts[7], pts[8], 0.5);
  const R = Math.max(28, earD * 0.7);
  const neck = lerp(pts[11], pts[12], 0.5);
  const realHip = lerp(pts[23], pts[24], 0.5);
  const hip = lerp(neck, realHip, B.TORSO);   // shorter torso
  const chest = lerp(neck, hip, 0.1);         // arms attach here, on the spine

  // Head sits just above the neck instead of floating at ear height
  let ux = head.x - neck.x, uy = head.y - neck.y;
  const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
  const hd = Math.min(ul, R * (1 + B.NECK_GAP));
  const hc = { x: neck.x + ux * hd, y: neck.y + uy * hd };
  const ox = hc.x - head.x, oy = hc.y - head.y;      // the face is moved by the same amount
  const headBottom = { x: hc.x - ux * R, y: hc.y - uy * R };

  const leg = (knee, ankle) => {
    const k = { x: hip.x + (knee.x - realHip.x) * B.LEG, y: hip.y + (knee.y - realHip.y) * B.LEG };
    return [hip, k, { x: k.x + (ankle.x - knee.x) * B.LEG, y: k.y + (ankle.y - knee.y) * B.LEG }];
  };
  const legL = leg(pts[25], pts[27]), legR = leg(pts[26], pts[28]);
  s.figFloorY = Math.max(legL[2].y, legR[2].y);
  const limbs = [[chest, pts[13], pts[15]], [chest, pts[14], pts[16]], legL, legR];

  ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(headBottom.x, headBottom.y); ctx.lineTo(chest.x, chest.y); ctx.lineTo(hip.x, hip.y); // spine
  for (const [a, b, c] of limbs) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); }
  ctx.stroke();

  ctx.save(); ctx.translate(ox, oy);
  // Head outline (not filled)
  ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(head.x, head.y, R, 0, Math.PI * 2); ctx.stroke();
  // Eyebrows: drawn just above the tracked eye corners (inner 1/4, outer 3/6)
  ctx.lineWidth = 5;
  for (const [inner, outer] of [[1, 3], [4, 6]]) {
    const a = pts[inner], b = pts[outer], lift = earD * 0.24;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - lift);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - lift * 1.35, b.x, b.y - lift); ctx.stroke();
  }
  // Mouth (tracked corners)
  const m1 = pts[9], m2 = pts[10], mw = Math.hypot(m1.x - m2.x, m1.y - m2.y);
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(m1.x, m1.y);
  ctx.quadraticCurveTo((m1.x + m2.x) / 2, (m1.y + m2.y) / 2 + mw * 0.3, m2.x, m2.y); ctx.stroke();
  if (C.FACE_EYES_NOSE) {
    for (const i of [2, 5]) circle(pts[i].x, pts[i].y, Math.max(4, R * 0.1), INK);
    circle(pts[0].x, pts[0].y, Math.max(3, R * 0.08), INK);
  }
  ctx.restore();
}

// ---------- Laser (phase 3) ----------
function drawLaser(now) {
  const L = s.laser;
  if (!L) return;
  const dx = L.tx - cat.x, dy = L.ty - cat.y, len = Math.hypot(dx, dy) || 1;
  const ex = cat.x + (dx / len) * 1800, ey = cat.y + (dy / len) * 1800;
  ctx.save(); ctx.lineCap = "round";
  if (L.phase === "charge") {
    ctx.strokeStyle = `rgba(229,72,77,${0.35 + 0.3 * Math.sin(now / 70)})`; ctx.lineWidth = 4; ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.moveTo(cat.x, cat.y); ctx.lineTo(ex, ey); ctx.stroke();
    const k = (now - L.startedAt) / C.LASER_CHARGE_MS;
    circle(cat.x - 40, cat.y, 10 + 30 * k, "rgba(229,72,77,0.55)");
  } else {
    ctx.shadowColor = RED; ctx.shadowBlur = 30;
    ctx.strokeStyle = "rgba(229,72,77,0.45)"; ctx.lineWidth = 46 + Math.sin(now / 40) * 6;
    ctx.beginPath(); ctx.moveTo(cat.x, cat.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = RED; ctx.lineWidth = 22; ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 8; ctx.stroke();
  }
  ctx.restore();
}

// ---------- Cat ----------
function catState(now) {
  if (s.mode === "finish" && now - s.finishAt < 600) return "hurt"; // brief reaction to the killing blow
  if (cat.health <= 0) return "celebrate";
  if (now < cat.hitUntil || now < cat.staggerUntil) return "hurt";
  if (now < s.distractedUntil) return "spinning";
  if (s.attack) return "attack";
  if (now < s.catShieldUntil) return "shield";
  return "normal";
}
function drawCat(now) {
  const st = catState(now), winding = s.attack?.phase === "telegraph" || s.laser?.phase === "charge";
  const x = cat.x + (winding ? Math.sin(now / 25) * 5 : 0), y = cat.y + Math.sin(now / 220) * 6;
  if (winding) {
    const g = ctx.createRadialGradient(x, y, 20, x, y, 120 * cat.scale);
    g.addColorStop(0, "rgba(229,72,77,0.5)"); g.addColorStop(1, "rgba(229,72,77,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 120 * cat.scale, 0, Math.PI * 2); ctx.fill();
  }
  if (!place(CAT[st], x, y, C.CAT_SPRITE_WIDTH[st] * cat.scale, { flip: C.CAT_SPRITE_FLIP[st] })) {
    circle(x, y, cat.r, "#e8590c");
    for (const sg of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + sg * 30, y - cat.r + 10); ctx.lineTo(x + sg * 80, y - cat.r - 40); ctx.lineTo(x + sg * 75, y - cat.r + 30); ctx.fill();
      circle(x + sg * 30, y - 10, 10, "#ffe066");
    }
  }
}

// ---------- Disco ----------
function drawDiscoBack(now) {
  const bx = C.DISCO_X, by = C.DISCO_Y;
  ctx.fillStyle = `hsla(${(now / 8) % 360},90%,60%,0.07)`; ctx.fillRect(0, 0, C.W, C.H);
  for (let i = 0; i < 6; i++) {
    const a = now / 700 + i * 1.05;
    ctx.fillStyle = `hsla(${(i * 60 + now / 6) % 360},90%,60%,0.16)`;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a) * 900, by + Math.sin(a) * 900);
    ctx.lineTo(bx + Math.cos(a + 0.18) * 900, by + Math.sin(a + 0.18) * 900);
    ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, by - 50); ctx.stroke();
  if (!place(discoSprite, bx, by, 140)) circle(bx, by, 34, "#888");
}

// ---------- HUD ----------
const GUIDE = [
  ["Fireball", "Hands up, then thrust"], ["Shockwave", "Clap"], ["Quake", "Jump"],
  ["Disco", "Dance"], ["Block", "Cross your arms"], ["Dodge", "Duck or step aside"],
];
const fmt = (ms) => {
  const d = Math.floor(ms / 100);
  return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, "0")}.${d % 10}`;
};
let trail = 100, lastDrawT = 0; // pale "damage trail" on the cat health bar

function drawHud(now) {
  for (let i = 0; i < 3; i++) heart(34 + i * 34, 36, 10, i < s.playerHealth ? RED : "#cfcfcf");
  txt(`TIME  ${fmt(s.roundMs)}`, 24, 68, 13, GREY, 600);
  if (s.bestMs) txt(`BEST  ${fmt(s.bestMs)}`, 24, 86, 13, GREY, 600);
  if (current()) txt(`PLAYER  ${current().name}`, 24, s.bestMs ? 104 : 86, 13, GREY, 600);

  // Cat health: top centre so it never covers the cat's path
  const bw = 440, bx = (C.W - bw) / 2, by = 44;
  txt("CAT HEALTH", bx, by - 10, 13, GREY, 700);
  txt(`PHASE ${s.phase}`, bx + bw, by - 10, 13, INK, 700, "right");
  ctx.fillStyle = "rgba(0,0,0,0.14)"; ctx.beginPath(); ctx.roundRect(bx, by, bw, 10, 5); ctx.fill();
  const frac = Math.max(cat.health, 0) / 100, tfrac = Math.max(trail, 0) / 100;
  if (tfrac > 0) { ctx.fillStyle = "rgba(229,72,77,0.35)"; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(10, bw * tfrac), 10, 5); ctx.fill(); }
  if (frac > 0) { ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(10, bw * frac), 10, 5); ctx.fill(); }
  ctx.fillStyle = "#f2efe9";
  for (const mark of [C.PHASE2_HP, C.PHASE3_HP]) ctx.fillRect(bx + (bw * mark) / 100 - 1, by, 2, 10);

  // Spell guide with cooldown bars (green = ready, blue = active)
  const prog = [
    (now - s.lastLaunch) / C.LAUNCH_COOLDOWN_MS, (now - s.lastClap) / C.CLAP_COOLDOWN_MS,
    (now - s.lastJump) / C.JUMP_COOLDOWN_MS, (now - s.lastDance) / C.DANCE_COOLDOWN_MS,
    now < s.blockUntil ? 1 : 0, now - s.lastDuckTime < 400 ? 1 : 0,
  ];
  panel(32, C.H - 62, 1216, 48);
  const cell = 1216 / 6;
  GUIDE.forEach(([name, how], i) => {
    const x = 32 + i * cell, p = Math.max(0, Math.min(1, prog[i])), cd = i < 4;
    if (i) { ctx.fillStyle = "rgba(0,0,0,0.1)"; ctx.fillRect(x, C.H - 54, 1, 32); }
    txt(name, x + 18, C.H - 43, 14, INK, 700);
    txt(how, x + 18, C.H - 28, 12, GREY, 500);
    ctx.fillStyle = "rgba(0,0,0,0.1)"; ctx.fillRect(x + 18, C.H - 22, cell - 36, 3);
    ctx.fillStyle = cd ? (p >= 1 ? "#2fa84f" : "#9a9a9a") : BLUE;
    ctx.fillRect(x + 18, C.H - 22, (cell - 36) * p, 3);
  });

  if (s.debug) {
    txt(`thrust ${s.thrustSpeed.toFixed(2)} (> ${C.THRUST_SPEED})`, 24, C.H - 110, 15, INK);
    txt(`dance  ${s.danceEnergy.toFixed(2)} (> ${C.DANCE_ENERGY})`, 24, C.H - 90, 15, INK);
  }
}

// Stats card + top-5 leaderboard on the results screen
function drawResultsPanels() {
  const p = current();
  panel(150, 350, 370, 232, 16);
  if (p) {
    txt("YOUR STATS", 174, 382, 13, GREY, 700);
    txt(p.name, 174, 414, 26, INK, 800);
    const played = p.wins + p.losses;
    [["Wins / losses", `${p.wins} / ${p.losses}`], ["Win rate", played ? Math.round((100 * p.wins) / played) + "%" : "-"],
     ["Best time", p.bestMs ? fmt(p.bestMs) : "-"], ["Win streak", `${p.streak}  (best ${p.bestStreak})`],
     ["Flawless wins", String(p.flawless)]].forEach(([k, v], i) => {
      const y = 452 + i * 26;
      txt(k, 174, y, 16, GREY, 500); txt(v, 496, y, 16, INK, 700, "right");
    });
  }
  panel(550, 350, 390, 232, 16);
  txt("LEADERBOARD  \u00b7  BEST TIME", 574, 382, 13, GREY, 700);
  leaderboard(5).forEach((q, i) => {
    const y = 416 + i * 30, me = p && q.name === p.name;
    if (me) { ctx.fillStyle = "rgba(47,125,225,0.12)"; ctx.beginPath(); ctx.roundRect(562, y - 20, 366, 28, 8); ctx.fill(); }
    txt(String(i + 1), 574, y, 17, GREY, 700);
    txt(q.name, 604, y, 17, INK, me ? 800 : 600);
    txt(`${q.wins}-${q.losses}`, 810, y, 14, GREY, 500, "right");
    txt(q.bestMs ? fmt(q.bestMs) : "-", 918, y, 17, INK, 700, "right");
  });
  txt("\u2190 \u2192 switch player     N new player     Enter play again", C.W / 2, 618, 15, GREY, 500, "center");
}

function drawNaming(now) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(242,239,233,0.95)"; ctx.fillRect(0, 0, C.W, C.H);
  label("New player", C.W / 2, 250, 56, INK);
  txt("Type a name and press Enter", C.W / 2, 292, 20, GREY, 500, "center");
  ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(C.W / 2 - 220, 330, 440, 70, 16); ctx.fill(); ctx.stroke();
  txt(s.naming.text + (Math.floor(now / 500) % 2 ? "" : "|"), C.W / 2, 378, 36, INK, 700, "center");
  if (names().length) txt("Esc to cancel", C.W / 2, 440, 16, GREY, 500, "center");
}

function drawCalibration() {
  const x0 = 60, c = s.cal;
  label("Get in position", x0, 110, 48, INK, "left");
  txt("Step back until your whole body is in view.", x0, 148, 20, GREY, 500);
  panel(x0, 180, 360, 190, 16);
  [["Head", c.head], ["Hands", c.hands], ["Feet", c.feet]].forEach(([name, ok], i) => {
    const y = 226 + i * 54;
    ctx.beginPath(); ctx.arc(x0 + 40, y, 14, 0, Math.PI * 2); ctx.fillStyle = ok ? "#2fa84f" : "#d4d4d4"; ctx.fill();
    if (ok) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(x0 + 33, y); ctx.lineTo(x0 + 39, y + 6); ctx.lineTo(x0 + 48, y - 5); ctx.stroke();
    }
    txt(name, x0 + 70, y + 7, 22, ok ? INK : GREY, 600);
  });
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.roundRect(x0, 392, 360, 8, 4); ctx.fill();
  if (c.progress > 0) { ctx.fillStyle = "#2fa84f"; ctx.beginPath(); ctx.roundRect(x0, 392, Math.max(8, 360 * c.progress), 8, 4); ctx.fill(); }
  txt(c.progress > 0 ? "Hold still..." : "Waiting for everything to be in frame", x0, 426, 16, GREY, 500);
  txt("Press any key to skip", C.W / 2, C.H - 36, 15, GREY, 500, "center");
}

const shadow = (x, y, rx, ry, a) => {
  ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
};

// Killing-blow camera: zoom toward the cat, hold, ease back out as the results appear
function finishZoom(now) {
  if (s.mode !== "finish") return null;
  const t = now - s.finishAt, T = C.FINISH_MS;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const u = ease(t / 500) * (1 - ease((t - (T - 500)) / 500));
  const z = 1 + (C.FINISH_ZOOM - 1) * u;
  const tx = cat.x + (C.W / 2 - cat.x) * 0.5 * u, ty = cat.y + (C.H / 2 - cat.y) * 0.5 * u;
  // keep the zoomed stage covering the whole screen
  return { z, x: Math.min(0, Math.max(C.W - C.W * z, tx - cat.x * z)), y: Math.min(0, Math.max(C.H - C.H * z, ty - cat.y * z)) };
}

// ---------- Main draw ----------
export function draw(pts, now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastDrawT) / 1000)); lastDrawT = now;
  if (!pts) smoothed = null;
  begin(front);
  const shk = now < fx.shakeUntil ? [(Math.random() - 0.5) * fx.shakeMag, (Math.random() - 0.5) * fx.shakeMag] : [0, 0];
  const zm = finishZoom(now);
  stage.style.transform = zm
    ? `translate(${zm.x + shk[0]}px,${zm.y + shk[1]}px) scale(${zm.z})`
    : shk[0] || shk[1] ? `translate(${shk[0]}px,${shk[1]}px)` : "";

  clearBack();

  // Calibration screen: just you and the checklist
  if (s.mode === "calibrate") {
    if (pts) drawStickFigure(pts);
    ctx = front; drawCalibration(); flushSprites();
    return;
  }

  if (now < s.distractedUntil) drawDiscoBack(now);

  // soft floor shadows
  if (pts) shadow(s.player.x, (s.figFloorY ?? Math.max(pts[27].y, pts[28].y)) + 8, 55, 11, 0.16);
  const cw = C.CAT_SPRITE_WIDTH[catState(now)] * cat.scale;
  shadow(cat.x, cat.y + cw * 0.42, cw * 0.3, cw * 0.07, 0.14);

  for (const d of fx.dust) {
    ctx.fillStyle = `rgba(110,100,90,${(d.life / d.max) * 0.4})`;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }

  if (pts) {
    drawStickFigure(pts);
    if (s.orbHeld) drawOrb(s.orbHeld.x, s.orbHeld.y, 32);
    if (s.orbFaded) drawOrb(s.orbFaded.x, s.orbFaded.y, 24, 0.5);
  } else {
    label("Step into view", C.W / 2, C.H / 2, 48, INK);
  }

  if (pts && now < s.blockUntil) {
    const bx = (pts[11].x + pts[12].x) / 2, by = (pts[11].y + pts[12].y) / 2 + 40;
    ctx.strokeStyle = BLUE; ctx.lineWidth = 6; ctx.fillStyle = "rgba(47,125,225,0.15)";
    ctx.beginPath(); ctx.arc(bx, by, 130, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  for (const r of s.rings) {
    ctx.strokeStyle = `rgba(47,125,225,${Math.max(0, 1 - r.r / C.CLAP_RADIUS)})`;
    ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
  }

  drawLaser(now);

  let fi = 0;
  for (const p of s.projectiles) {
    if (p.type === "quake") {
      ctx.fillStyle = "#8a5a2b"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 44, 16, 0, 0, Math.PI * 2); ctx.fill();
    } else if (!place(fireSprites[fi++], p.x, p.y, 90, { flip: C.FIREBALL_FLIP })) {
      drawOrb(p.x, p.y, 28); circle(p.x, p.y, 12, "#fff7c2");
    }
  }
  const a = s.attack;
  if (a?.phase === "fly" && !place(fireSprites[fi++], a.x, a.y, 100, { flip: !C.FIREBALL_FLIP, filter: "hue-rotate(200deg) saturate(1.4)" })) {
    drawOrb(a.x, a.y, 30); circle(a.x, a.y, 20, RED);
  }

  drawCat(now);

  // ----- front layer -----
  ctx = front;
  if (now < s.catShieldUntil) {
    ctx.strokeStyle = `rgba(47,125,225,${0.6 + 0.3 * Math.sin(now / 120)})`; ctx.lineWidth = 5;
    ctx.fillStyle = "rgba(47,125,225,0.12)";
    ctx.beginPath(); ctx.arc(cat.x, cat.y, 100 * cat.scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (s.attack?.phase === "telegraph") label("!", cat.x, cat.y - 95 * cat.scale, 84, RED);
  if (cat.health > 0 && now < cat.staggerUntil) label("STAGGERED: HIT IT!", cat.x, cat.y - 100 * cat.scale, 26, BLUE);

  for (const p of fx.particles) { ctx.globalAlpha = p.life / p.max; circle(p.x, p.y, 5, p.color); }
  for (const p of fx.popups) {
    ctx.globalAlpha = Math.min(1, p.life / 0.4);
    label(p.text, p.x, p.y, p.size, p.color);
  }
  for (const c of fx.comics) {
    const img = COMIC[c.name]; if (!img?.naturalWidth) continue;
    const t = 1 - c.life / c.max, sc = t < 0.25 ? 0.4 + (t / 0.25) * 0.8 : 1.2 - (t - 0.25) * 0.2;
    const w = C.COMIC_WIDTH * sc, h = (w * img.naturalHeight) / img.naturalWidth;
    ctx.globalAlpha = Math.min(1, c.life / (c.max * 0.25));
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
  }
  ctx.globalAlpha = 1;

  if (s.laser) {
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now / 90);
    label(s.laser.phase === "charge" ? "LASER INCOMING: DANCE!" : "DANCE TO ESCAPE THE LASER!", C.W / 2, 130, 38, RED);
    ctx.globalAlpha = 1;
  }

  // damage trail follows the real health after a short delay
  if (cat.health > trail) trail = cat.health;
  else if (now > cat.hitUntil + 150) trail += (Math.max(cat.health, 0) - trail) * Math.min(1, dt * 3);

  if (now < s.hurtUntil) { ctx.fillStyle = "rgba(229,72,77,0.18)"; ctx.fillRect(0, 0, C.W, C.H); }

  // low-health warning: pulsing red edges at 1 heart
  if ((s.mode === "play" || s.mode === "intro") && s.playerHealth === 1) {
    const k = 0.18 + 0.14 * Math.sin(now / 230);
    const g = ctx.createRadialGradient(C.W / 2, C.H / 2, C.H * 0.45, C.W / 2, C.H / 2, C.W * 0.62);
    g.addColorStop(0, "rgba(229,72,77,0)"); g.addColorStop(1, `rgba(229,72,77,${k * 2})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
  }

  drawHud(now);

  // phase announcement
  const b = s.banner;
  if (b && now < b.until) {
    const p = (now - b.t0) / (b.until - b.t0);
    const al = p < 0.12 ? p / 0.12 : p > 0.75 ? (1 - p) / 0.25 : 1, sc = 1 + 0.35 * Math.max(0, 1 - p / 0.12);
    if (b.flash) { ctx.fillStyle = `rgba(229,72,77,${0.14 * al})`; ctx.fillRect(0, 0, C.W, C.H); }
    ctx.save(); ctx.globalAlpha = al; ctx.translate(C.W / 2, 300); ctx.scale(sc, sc);
    label(b.title, 0, 0, 88, b.color); txt(b.sub, 0, 46, 26, GREY, 600, "center");
    ctx.restore();
  }

  // 3-2-1-FIGHT
  if (s.mode === "intro") {
    const step = Math.min(3, Math.floor(((now - s.introAt) / C.INTRO_MS) * 4));
    const t = (((now - s.introAt) / C.INTRO_MS) * 4) % 1;
    ctx.save(); ctx.translate(C.W / 2, 330); ctx.scale(1 + 0.4 * Math.max(0, 1 - t / 0.25), 1 + 0.4 * Math.max(0, 1 - t / 0.25));
    label(["3", "2", "1", "FIGHT!"][step], 0, 0, step === 3 ? 120 : 160, step === 3 ? RED : INK);
    ctx.restore();
  }

  if (s.mode === "finish") {
    const t = now - s.finishAt, T = C.FINISH_MS;
    if (t > 300) {
      const p = Math.min(1, (t - 300) / 300), sc = 1 + 0.5 * (1 - p);
      ctx.save(); ctx.globalAlpha = p * (t > T - 400 ? Math.max(0, (T - t) / 400) : 1);
      ctx.translate(C.W / 2, 300); ctx.scale(sc, sc);
      label("RESTORED!", 0, 0, 110, "#2fa84f");
      ctx.restore();
    }
  }

  if (s.mode === "over") {
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(0, 0, C.W, C.H);
    label(s.result === "win" ? "The cat is restored" : "The cat got you", C.W / 2, 170, 64, INK);
    if (s.result === "win") {
      txt(`Time  ${fmt(s.roundMs)}`, C.W / 2, 225, 26, INK, 700, "center");
      txt(s.newBest ? "New best!" : s.bestMs ? `Best  ${fmt(s.bestMs)}` : "", C.W / 2, 258, 20, s.newBest ? "#2fa84f" : GREY, 600, "center");
    }
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 250);
    txt("Click or press Enter to play again", C.W / 2, 310, 22, GREY, 600, "center");
    ctx.globalAlpha = 1;
    drawResultsPanels();
    if (s.naming) drawNaming(now);
  }
  flushSprites();
}

// ---------- Screens ----------
export function drawTitle(now, cta) {
  stage.style.transform = "";
  begin(front);
  clearBack();
  ctx = front;
  txt("Restore the Cat", C.W / 2, 150, 84, INK, 800, "center");
  txt("Cast spells with your body to tame the angry cat.", C.W / 2, 200, 24, GREY, 500, "center");
  GUIDE.forEach(([name, how], i) => {
    const x = 120 + (i % 2) * 340, y = 280 + Math.floor(i / 2) * 84;
    ctx.fillStyle = INK; ctx.fillRect(x, y - 24, 4, 52);
    txt(name, x + 18, y, 24, INK, 700);
    txt(how, x + 18, y + 26, 17, GREY, 500);
  });
  const pl = current();
  panel(120, 500, 700, 76, 14);
  txt("PLAYER", 142, 526, 13, GREY, 700);
  txt(names().length > 1 ? `\u2039  ${pl?.name ?? ""}  \u203a` : (pl?.name ?? ""), 142, 560, 24, INK, 800);
  if (pl) txt(`${pl.wins} wins  \u00b7  ${pl.losses} losses  \u00b7  best ${pl.bestMs ? fmt(pl.bestMs) : "-"}`, 520, 540, 16, INK, 600);
  txt("\u2190 \u2192 switch player     N new player", 520, 562, 14, GREY, 500);
  place(titleCat, 1010, 430, 360);
  const pulse = 1 + 0.03 * Math.sin(now / 200);
  ctx.save(); ctx.translate(C.W / 2, 620); ctx.scale(pulse, pulse);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-290, -32, 580, 64, 32); ctx.fill();
  txt(cta, 0, 8, 22, "#fff", 600, "center");
  ctx.restore();
  if (s.naming) drawNaming(now);
  flushSprites();
}

export function drawMessage(str) {
  stage.style.transform = "";
  begin(front);
  clearBack();
  ctx = front;
  txt(str, C.W / 2, C.H / 2, 28, INK, 600, "center");
  flushSprites();
}
