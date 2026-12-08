import * as C from "./config.js";
import { s, cat } from "./state.js";
import { fx } from "./fx.js";

const ctx = document.getElementById("canvas").getContext("2d");

// ---------- Assets (cat image is optional: falls back to a drawn cat) ----------
const catImg = new Image(); catImg.src = "assets/cat.png";
const catWinImg = new Image(); catWinImg.src = "assets/cat_restored.png";
const ok = (img) => img.complete && img.naturalWidth > 0;

const stars = Array.from({ length: 70 }, () => ({
  x: Math.random() * C.W, y: Math.random() * C.H * 0.8, r: 1 + Math.random() * 1.8, ph: Math.random() * 6,
}));

// ---------- Helpers ----------
const circle = (x, y, r, color) => {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};
const bigText = (str, x, y, size, fill, align = "center") => {
  ctx.font = `bold ${size}px system-ui, sans-serif`; ctx.textAlign = align;
  ctx.lineWidth = 8; ctx.strokeStyle = "rgba(0,0,0,0.75)"; ctx.lineJoin = "round";
  ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
};
const panel = (x, y, w, h, r = 14, fill = "rgba(10,10,30,0.6)") => {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
};

function drawOrb(x, y, r, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 2);
  g.addColorStop(0, `rgba(255,240,150,${alpha})`);
  g.addColorStop(0.4, `rgba(255,200,40,${0.6 * alpha})`);
  g.addColorStop(1, "rgba(255,200,40,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill();
}

// ---------- Background ----------
function drawBackground(now) {
  const g = ctx.createLinearGradient(0, 0, 0, C.H);
  g.addColorStop(0, "#1a0f3d"); g.addColorStop(0.7, "#1b2f5e"); g.addColorStop(1, "#2a1a4a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
  for (const st of stars) {
    ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * Math.sin(now / 600 + st.ph)})`;
    ctx.fillRect(st.x, st.y, st.r, st.r);
  }
  const f = ctx.createLinearGradient(0, C.H - 120, 0, C.H);
  f.addColorStop(0, "rgba(160,100,255,0)"); f.addColorStop(1, "rgba(160,100,255,0.25)");
  ctx.fillStyle = f; ctx.fillRect(0, C.H - 120, C.W, 120);
}

// ---------- Stick figure ----------
const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
function drawStickFigure(pts) {
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.shadowColor = "#4dd4ff"; ctx.shadowBlur = 18;
  ctx.strokeStyle = "#e8fbff"; ctx.lineWidth = 9;
  ctx.beginPath();
  for (const [a, b] of BONES) { ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); }
  const sm = { x: (pts[11].x + pts[12].x) / 2, y: (pts[11].y + pts[12].y) / 2 };
  const headR = Math.max(26, Math.hypot(pts[7].x - pts[8].x, pts[7].y - pts[8].y) * 0.7);
  ctx.moveTo(sm.x, sm.y); ctx.lineTo(pts[0].x, pts[0].y + headR * 0.6);
  ctx.stroke();
  ctx.fillStyle = "#1a2a4a"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  for (const i of [15, 16]) { drawOrb(pts[i].x, pts[i].y, 12, 0.9); circle(pts[i].x, pts[i].y, 8, "#ffd84d"); }
}

// ---------- Projectiles ----------
function drawProjectile(p) {
  if (p.type === "quake") {
    ctx.fillStyle = "rgba(192,133,82,0.95)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 44, 16, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    drawOrb(p.x, p.y, 28);
    circle(p.x, p.y, 12, "#fff7c2");
  }
}

// ---------- Disco ----------
function drawDisco(now) {
  const bx = C.DISCO_X, by = C.DISCO_Y;
  ctx.fillStyle = `hsla(${(now / 8) % 360},90%,60%,0.10)`; ctx.fillRect(0, 0, C.W, C.H);
  for (let i = 0; i < 6; i++) {
    const a = now / 700 + i * 1.05;
    ctx.fillStyle = `hsla(${(i * 60 + now / 6) % 360},90%,65%,0.18)`;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a) * 900, by + Math.sin(a) * 900);
    ctx.lineTo(bx + Math.cos(a + 0.18) * 900, by + Math.sin(a + 0.18) * 900);
    ctx.fill();
  }
  ctx.strokeStyle = "#cfd8dc"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, by - 34); ctx.stroke();
  circle(bx, by, 34, "#cfd8dc");
  for (let i = 0; i < 10; i++) {
    const a = now / 300 + i * 0.63;
    ctx.fillStyle = "#fff"; ctx.fillRect(bx + Math.cos(a) * 20 - 3, by + Math.sin(a) * 20 - 3, 6, 6);
  }
}

// ---------- Cat ----------
function drawCat(now) {
  const restored = cat.health <= 0;
  const winding = s.attack?.phase === "telegraph";
  const dancing = now < s.distractedUntil;
  const bob = Math.sin(now / 200) * 6;
  const shakeX = winding ? Math.sin(now / 25) * 5 : 0;
  const x = cat.x + shakeX, y = cat.y + bob;

  if (winding) {
    const g = ctx.createRadialGradient(x, y, 20, x, y, 190);
    g.addColorStop(0, "rgba(255,40,40,0.55)"); g.addColorStop(1, "rgba(255,40,40,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 190, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  if (dancing) ctx.rotate(Math.sin(now / 150) * 0.25);
  if (now < cat.hitUntil) ctx.filter = "brightness(2.2)";
  const img = restored && ok(catWinImg) ? catWinImg : catImg;
  if (ok(img)) {
    if (restored && img === catImg) ctx.filter = "saturate(0.6) brightness(1.25)";
    const w = C.CAT_SPRITE_SIZE, h = w * img.naturalHeight / img.naturalWidth;
    if (C.CAT_SPRITE_FLIP) ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    const col = restored ? "#ffb066" : "#e8590c";
    circle(0, 0, cat.r, col);
    ctx.fillStyle = col;
    for (const sg of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sg * 30, -cat.r + 10); ctx.lineTo(sg * 80, -cat.r - 40); ctx.lineTo(sg * 75, -cat.r + 30); ctx.fill();
    }
    const eye = restored ? "#222" : winding ? "#ff2d2d" : "#ffe066";
    for (const sg of [-1, 1]) circle(sg * 30, -10, 10, eye);
  }
  ctx.restore();

  if (winding) bigText("!", x, y - cat.r - 70, 72, "#ff4d4d");
  if (dancing) bigText("♪", x + 90, y - 80 + Math.sin(now / 120) * 10, 48, "#ff7bff");
}

// ---------- HUD ----------
const GUIDE = [
  ["🙌", "Hands up, then thrust", "Fireball"], ["👏", "Clap", "Shockwave"], ["🦘", "Jump", "Quake"],
  ["💃", "Dance", "Disco!"], ["🙅", "Cross arms", "Block"], ["🧎", "Duck / step aside", "Dodge"],
];
function drawHud(now) {
  for (let i = 0; i < 3; i++) {
    const full = i < s.playerHealth;
    ctx.font = "44px sans-serif"; ctx.textAlign = "left";
    ctx.globalAlpha = full ? 1 : 0.25;
    ctx.fillStyle = "#ff6b6b";
    ctx.fillText("♥", 24 + i * 50, 56);
  }
  ctx.globalAlpha = 1;

  const bx = C.W - 424, by = 24, bw = 400, bh = 30;
  panel(bx - 12, by - 10, bw + 24, 82, 16);
  bigText("CAT", bx, by + 22, 22, "#fff", "left");
  ctx.fillStyle = "#2a2a3a"; ctx.beginPath(); ctx.roundRect(bx + 70, by, bw - 70, bh, 15); ctx.fill();
  const frac = Math.max(cat.health, 0) / 100;
  if (frac > 0) {
    const g = ctx.createLinearGradient(bx + 70, 0, bx + bw, 0);
    g.addColorStop(0, "#ff8787"); g.addColorStop(1, "#e03131");
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(bx + 70, by, (bw - 70) * frac, bh, 15); ctx.fill();
  }
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(bx + 70, by, bw - 70, bh, 15); ctx.stroke();
  ctx.font = "bold 18px system-ui"; ctx.textAlign = "left"; ctx.fillStyle = "#ddd";
  ctx.fillText(`Cats restored: ${s.wins}`, bx, by + 62);

  const cw = 192, gap = 10, x0 = (C.W - (cw * 6 + gap * 5)) / 2, y0 = C.H - 70;
  GUIDE.forEach(([icon, how, name], i) => {
    const x = x0 + i * (cw + gap);
    panel(x, y0, cw, 56, 12, "rgba(10,10,30,0.55)");
    ctx.font = "28px sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.fillText(icon, x + 10, y0 + 38);
    ctx.font = "bold 16px system-ui"; ctx.fillStyle = "#ffd84d"; ctx.fillText(name, x + 52, y0 + 24);
    ctx.font = "12px system-ui"; ctx.fillStyle = "#cbd5e1"; ctx.fillText(how, x + 52, y0 + 43);
  });

  if (s.debug) {
    ctx.fillStyle = "#9ca3af"; ctx.font = "16px monospace"; ctx.textAlign = "left";
    ctx.fillText(`thrust ${s.thrustSpeed.toFixed(2)} (> ${C.THRUST_SPEED})`, 24, C.H - 100);
    ctx.fillText(`dance  ${s.danceEnergy.toFixed(2)} (> ${C.DANCE_ENERGY})`, 24, C.H - 80);
  }
}

// ---------- Main draw ----------
export function draw(pts, now) {
  ctx.save();
  if (now < fx.shakeUntil) ctx.translate((Math.random() - 0.5) * fx.shakeMag, (Math.random() - 0.5) * fx.shakeMag);
  drawBackground(now);
  if (now < s.distractedUntil) drawDisco(now);

  if (pts) {
    drawStickFigure(pts);
    if (s.orbHeld) drawOrb(s.orbHeld.x, s.orbHeld.y, 32);
    if (s.orbFaded) drawOrb(s.orbFaded.x, s.orbFaded.y, 24, 0.5);
  } else {
    bigText("Step into view", C.W / 2, C.H / 2, 40, "#ddd");
  }

  if (pts && now < s.blockUntil) {
    const bx = (pts[11].x + pts[12].x) / 2, by = (pts[11].y + pts[12].y) / 2 + 40;
    ctx.strokeStyle = "rgba(120,200,255,0.9)"; ctx.lineWidth = 8; ctx.fillStyle = "rgba(120,200,255,0.25)";
    ctx.beginPath(); ctx.arc(bx, by, 130, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  for (const p of s.projectiles) drawProjectile(p);
  for (const r of s.rings) {
    ctx.strokeStyle = `rgba(160,210,255,${Math.max(0, 1 - r.r / C.CLAP_RADIUS)})`;
    ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
  }

  drawCat(now);
  const a = s.attack;
  if (a?.phase === "fly") { drawOrb(a.x, a.y, 30); circle(a.x, a.y, 20, "#ff4d4d"); }

  for (const p of fx.particles) { ctx.globalAlpha = p.life / p.max; circle(p.x, p.y, 5, p.color); }
  ctx.globalAlpha = 1;
  for (const p of fx.popups) { ctx.globalAlpha = Math.min(1, p.life / 0.4); bigText(p.text, p.x, p.y, p.size, p.color); }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (now < s.hurtUntil) { ctx.fillStyle = "rgba(255,0,0,0.25)"; ctx.fillRect(0, 0, C.W, C.H); }
  drawHud(now);

  if (cat.health <= 0) bigText("🎉 The cat is restored! 🎉", C.W / 2, 110, 54, "#8ce99a");
  if (s.playerHealth <= 0) bigText("The cat got you! Try again...", C.W / 2, 110, 54, "#ffa8a8");
}

// ---------- Screens ----------
export function drawTitle(now) {
  drawBackground(now);
  bigText("Restore the Cat!", C.W / 2, 170, 84, "#ffd84d");
  bigText("Use your body to cast spells and tame the angry cat", C.W / 2, 225, 28, "#fff");
  GUIDE.forEach(([icon, how, name], i) => {
    const x = 320 + (i % 2) * 340, y = 290 + Math.floor(i / 2) * 80;
    panel(x, y, 320, 64, 14);
    ctx.font = "36px sans-serif"; ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.fillText(icon, x + 14, y + 44);
    ctx.font = "bold 20px system-ui"; ctx.fillStyle = "#ffd84d"; ctx.fillText(name, x + 66, y + 28);
    ctx.font = "15px system-ui"; ctx.fillStyle = "#cbd5e1"; ctx.fillText(how, x + 66, y + 50);
  });
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 300);
  bigText("Click or press any key to start", C.W / 2, 600, 36, "#8ce99a");
  ctx.globalAlpha = 1;
}

export function drawMessage(str) {
  drawBackground(performance.now());
  bigText(str, C.W / 2, C.H / 2, 28, "#ddd");
}
