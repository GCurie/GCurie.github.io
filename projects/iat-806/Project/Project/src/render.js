import * as C from "./config.js";
import { s, cat } from "./state.js";

const ctx = document.getElementById("canvas").getContext("2d");

const circle = (x, y, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};
const text = (str, x, y, size, color, align = "center") => {
  ctx.fillStyle = color; ctx.font = `${size}px sans-serif`; ctx.textAlign = align;
  ctx.fillText(str, x, y);
};

function drawOrb(x, y, r, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 2);
  g.addColorStop(0, `rgba(255,240,150,${alpha})`);
  g.addColorStop(0.4, `rgba(255,200,40,${0.6 * alpha})`);
  g.addColorStop(1, "rgba(255,200,40,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill();
}

function drawProjectile(p, now) {
  if (p.type === "quake") {
    ctx.fillStyle = "rgba(192,133,82,0.95)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 44, 16, 0, 0, Math.PI * 2); ctx.fill();
  } else if (p.type === "boomerang") {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(now / 80);
    ctx.strokeStyle = "#7ee787"; ctx.lineWidth = 12; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-28, -18); ctx.lineTo(0, 0); ctx.lineTo(28, -18); ctx.stroke();
    ctx.restore();
  } else if (p.type === "wiggle") {
    circle(p.x, p.y, 22, "rgba(80,220,255,0.9)");
  } else if (p.type === "combo") {
    drawOrb(p.x, p.y, 50);
    circle(p.x, p.y, 38, "rgba(255,90,200,0.95)");
  } else {
    drawOrb(p.x, p.y, 26);
  }
}

function drawDisco(now) {
  const bx = C.DISCO_X, by = C.DISCO_Y;
  ctx.strokeStyle = "#cfd8dc"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, by - 28); ctx.stroke();
  circle(bx, by, 28, "#cfd8dc");
  for (let i = 0; i < 8; i++) {
    const a = now / 300 + i * 0.8;
    ctx.fillStyle = "#fff59d";
    ctx.fillRect(bx + Math.cos(a) * 80 - 4, by + 30 + Math.sin(a) * 40 - 4, 8, 8);
  }
}

function drawCat(now) {
  const restored = cat.health <= 0;
  if (now < s.shieldUntil) {
    ctx.strokeStyle = "rgba(190,120,255,0.9)"; ctx.lineWidth = 8;
    ctx.fillStyle = "rgba(190,120,255,0.2)";
    ctx.beginPath(); ctx.arc(cat.x, cat.y, cat.r + 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  circle(cat.x, cat.y, cat.r, restored ? "#ffb066" : "#e8590c");
  ctx.fillStyle = restored ? "#ffb066" : "#e8590c";
  for (const sg of [-1, 1]) { // ears
    ctx.beginPath();
    ctx.moveTo(cat.x + sg * 30, cat.y - cat.r + 10);
    ctx.lineTo(cat.x + sg * 80, cat.y - cat.r - 40);
    ctx.lineTo(cat.x + sg * 75, cat.y - cat.r + 30);
    ctx.fill();
  }
  const eye = restored ? "#222" : s.attack?.phase === "telegraph" ? "#ff2d2d" : "#ffe066";
  for (const sg of [-1, 1]) circle(cat.x + sg * 30, cat.y - 10, 10, eye);
  ctx.fillStyle = "#333"; ctx.fillRect(cat.x - 100, cat.y - cat.r - 70, 200, 16);
  ctx.fillStyle = "#e03131";
  ctx.fillRect(cat.x - 100, cat.y - cat.r - 70, 2 * Math.max(cat.health, 0), 16);
}

export function draw(pts, now) {
  ctx.fillStyle = "#111"; ctx.fillRect(0, 0, C.W, C.H);

  if (cat.health <= 0) text("The cat is restored!", C.W / 2, 90, 48, "#8ce99a");

  if (pts) {
    for (const p of pts) circle(p.x, p.y, 5, "#ffd84d");
    if (s.orbHeld) drawOrb(s.orbHeld.x, s.orbHeld.y, 30);
    if (s.orbFaded) drawOrb(s.orbFaded.x, s.orbFaded.y, 24, 0.5);
  } else {
    text("Step into view", C.W / 2, C.H / 2, 32, "#aaa");
  }

  for (const p of s.projectiles) drawProjectile(p, now);
  for (const r of s.rings) {
    ctx.strokeStyle = `rgba(160,210,255,${Math.max(0, 1 - r.r / C.CLAP_RADIUS)})`;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
  }
  if (pts && now < s.blockUntil) {
    const bx = (pts[11].x + pts[12].x) / 2, by = (pts[11].y + pts[12].y) / 2 + 40;
    ctx.strokeStyle = "rgba(120,200,255,0.9)"; ctx.lineWidth = 8; ctx.fillStyle = "rgba(120,200,255,0.2)";
    ctx.beginPath(); ctx.arc(bx, by, 130, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  const a = s.attack;
  if (a?.phase === "fly") circle(a.x, a.y, 30, "#ff4d4d");
  if (a?.phase === "telegraph") text("!", cat.x, cat.y - cat.r - 90, 64, "#ff4d4d");

  for (let i = 0; i < s.playerHealth; i++) text("♥", 20 + i * 44, 50, 40, "#ff6b6b", "left");
  if (now < s.hurtUntil) { ctx.fillStyle = "rgba(255,0,0,0.25)"; ctx.fillRect(0, 0, C.W, C.H); }
  if (s.playerHealth <= 0) text("The cat got you! Try again...", C.W / 2, 90, 48, "#ffa8a8");

  if (now < s.distractedUntil) drawDisco(now);
  drawCat(now);

  // Debug readout (remove later)
  ctx.fillStyle = "#888"; ctx.font = "18px monospace"; ctx.textAlign = "left";
  ctx.fillText(`thrust speed: ${s.thrustSpeed.toFixed(2)} (needs > ${C.THRUST_SPEED})`, 20, C.H - 20);
  ctx.fillText(`dance energy: ${s.danceEnergy.toFixed(2)} (needs > ${C.DANCE_ENERGY})`, 20, C.H - 44);
}

export function drawMessage(str) {
  ctx.fillStyle = "#111"; ctx.fillRect(0, 0, C.W, C.H);
  text(str, C.W / 2, C.H / 2, 28, "#ddd");
}
