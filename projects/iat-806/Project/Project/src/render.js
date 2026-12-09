import * as C from "./config.js";
import { s, cat } from "./state.js";
import { fx } from "./fx.js";

// Layers: paper background <img> -> `back` canvas -> animated GIFs -> `front` canvas (HUD, popups)
const back = document.getElementById("canvas").getContext("2d");
const front = document.getElementById("fg").getContext("2d");
const stage = document.getElementById("stage");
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
const thumbs = makeSprite("assets/screaming.png");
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
// Bold text with a soft white halo so it stays readable over art
function label(str, x, y, size, fill, align = "center", weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(4, size * 0.18); ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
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

function clearBack() { ctx = back; back.clearRect(0, 0, C.W, C.H); }

// ---------- Stick figure (black, face follows tracked landmarks) ----------
const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[15,19],[16,20],[27,31],[28,32]];
function drawStickFigure(pts) {
  const earD = Math.hypot(pts[7].x - pts[8].x, pts[7].y - pts[8].y);
  const head = { x: (pts[7].x + pts[8].x) / 2, y: (pts[7].y + pts[8].y) / 2 };
  const R = Math.max(28, earD * 0.7);
  const sm = { x: (pts[11].x + pts[12].x) / 2, y: (pts[11].y + pts[12].y) / 2 };
  ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath();
  for (const [a, b] of BONES) { ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); }
  ctx.moveTo(sm.x, sm.y); ctx.lineTo(head.x, head.y + R);
  ctx.stroke();
  for (const i of [11, 12, 13, 14, 23, 24, 25, 26]) circle(pts[i].x, pts[i].y, 6, INK);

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
  if (cat.health <= 0) return "celebrate";
  if (now < cat.hitUntil) return "hurt";
  if (now < s.distractedUntil) return "spinning";
  if (s.attack) return "attack";
  if (now < s.catShieldUntil) return "shield";
  return "normal";
}
function drawCat(now) {
  const st = catState(now), winding = s.attack?.phase === "telegraph" || s.laser?.phase === "charge";
  const x = cat.x + (winding ? Math.sin(now / 25) * 5 : 0), y = cat.y + Math.sin(now / 220) * 6;
  if (winding) {
    const g = ctx.createRadialGradient(x, y, 20, x, y, 190 * cat.scale);
    g.addColorStop(0, "rgba(229,72,77,0.5)"); g.addColorStop(1, "rgba(229,72,77,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 190 * cat.scale, 0, Math.PI * 2); ctx.fill();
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
function drawHud() {
  for (let i = 0; i < 3; i++) heart(34 + i * 34, 36, 10, i < s.playerHealth ? RED : "#cfcfcf");
  txt(`Cats restored  ${s.wins}`, 24, 72, 14, GREY, 500);

  // Cat HP: top centre so it never covers the cat's path
  const bw = 440, bx = (C.W - bw) / 2, by = 44;
  txt("CAT", bx, by - 10, 13, GREY, 700);
  txt(`PHASE ${s.phase}`, bx + bw, by - 10, 13, INK, 700, "right");
  ctx.fillStyle = "rgba(0,0,0,0.14)"; ctx.beginPath(); ctx.roundRect(bx, by, bw, 10, 5); ctx.fill();
  const frac = Math.max(cat.health, 0) / 100;
  if (frac > 0) { ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(10, bw * frac), 10, 5); ctx.fill(); }
  ctx.fillStyle = "#f2efe9";
  for (const mark of [C.PHASE2_HP, C.PHASE3_HP]) ctx.fillRect(bx + (bw * mark) / 100 - 1, by, 2, 10);

  panel(32, C.H - 60, 1216, 44);
  GUIDE.forEach(([name, how], i) => {
    const x = 32 + i * (1216 / 6);
    if (i) { ctx.fillStyle = "rgba(0,0,0,0.1)"; ctx.fillRect(x, C.H - 50, 1, 24); }
    txt(name, x + 18, C.H - 37, 14, INK, 700);
    txt(how, x + 18, C.H - 22, 12, GREY, 500);
  });

  if (s.debug) {
    txt(`thrust ${s.thrustSpeed.toFixed(2)} (> ${C.THRUST_SPEED})`, 24, C.H - 100, 15, INK);
    txt(`dance  ${s.danceEnergy.toFixed(2)} (> ${C.DANCE_ENERGY})`, 24, C.H - 80, 15, INK);
  }
}

// ---------- Main draw ----------
export function draw(pts, now) {
  front.clearRect(0, 0, C.W, C.H);
  stage.style.transform = now < fx.shakeUntil
    ? `translate(${(Math.random() - 0.5) * fx.shakeMag}px,${(Math.random() - 0.5) * fx.shakeMag}px)` : "";

  clearBack();
  if (now < s.distractedUntil) drawDiscoBack(now);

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
    } else if (!place(fireSprites[fi++], p.x, p.y, 120, { flip: C.FIREBALL_FLIP })) {
      drawOrb(p.x, p.y, 28); circle(p.x, p.y, 12, "#fff7c2");
    }
  }
  const a = s.attack;
  if (a?.phase === "fly" && !place(fireSprites[fi++], a.x, a.y, 130, { flip: !C.FIREBALL_FLIP, filter: "hue-rotate(200deg) saturate(1.4)" })) {
    drawOrb(a.x, a.y, 30); circle(a.x, a.y, 20, RED);
  }

  drawCat(now);

  if (now < s.reactUntil) {
    const t = 1 - (s.reactUntil - now) / 1400;
    place(thumbs, 130, C.H - 220, 170 * (0.8 + 0.2 * Math.min(1, t * 6)), { rot: Math.sin(now / 90) * 0.08 });
  }

  // ----- front layer -----
  ctx = front;
  if (now < s.catShieldUntil) {
    ctx.strokeStyle = `rgba(47,125,225,${0.6 + 0.3 * Math.sin(now / 120)})`; ctx.lineWidth = 5;
    ctx.fillStyle = "rgba(47,125,225,0.12)";
    ctx.beginPath(); ctx.arc(cat.x, cat.y, 160 * cat.scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (s.attack?.phase === "telegraph") label("!", cat.x, cat.y - 150 * cat.scale, 84, RED);

  for (const p of fx.particles) { ctx.globalAlpha = p.life / p.max; circle(p.x, p.y, 5, p.color); }
  for (const p of fx.popups) {
    ctx.globalAlpha = Math.min(1, p.life / 0.4);
    label(p.text, p.x, p.y, p.size, p.color);
  }
  for (const c of fx.comics) {
    const img = COMIC[c.name]; if (!img?.naturalWidth) continue;
    const t = 1 - c.life / c.max, sc = t < 0.25 ? 0.4 + (t / 0.25) * 0.8 : 1.2 - (t - 0.25) * 0.2;
    const w = 220 * sc, h = (w * img.naturalHeight) / img.naturalWidth;
    ctx.globalAlpha = Math.min(1, c.life / (c.max * 0.25));
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (now < s.reactUntil) label("NICE", 130, C.H - 320, 36, INK);

  if (s.laser) {
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now / 90);
    label(s.laser.phase === "charge" ? "LASER INCOMING: DANCE!" : "DANCE TO ESCAPE THE LASER!", C.W / 2, 130, 38, RED);
    ctx.globalAlpha = 1;
  }

  if (now < s.hurtUntil) { ctx.fillStyle = "rgba(229,72,77,0.18)"; ctx.fillRect(0, 0, C.W, C.H); }
  drawHud();

  if (s.mode === "over") {
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(0, 0, C.W, C.H);
    label(s.result === "win" ? "The cat is restored" : "The cat got you", C.W / 2, 170, 64, INK);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 250);
    txt("Click or press any key to play again", C.W / 2, 215, 22, GREY, 600, "center");
    ctx.globalAlpha = 1;
  }
  flushSprites();
}

// ---------- Screens ----------
export function drawTitle(now, cta) {
  stage.style.transform = "";
  front.clearRect(0, 0, C.W, C.H);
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
  place(titleCat, 1010, 430, 360);
  const pulse = 1 + 0.03 * Math.sin(now / 200);
  ctx.save(); ctx.translate(C.W / 2, 620); ctx.scale(pulse, pulse);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-290, -32, 580, 64, 32); ctx.fill();
  txt(cta, 0, 8, 22, "#fff", 600, "center");
  ctx.restore();
  flushSprites();
}

export function drawMessage(str) {
  stage.style.transform = "";
  front.clearRect(0, 0, C.W, C.H);
  clearBack();
  ctx = front;
  txt(str, C.W / 2, C.H / 2, 28, INK, 600, "center");
  flushSprites();
}
