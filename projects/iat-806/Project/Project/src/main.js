import * as C from "./config.js";
import { s, cat } from "./state.js";
import { initPose, detect } from "./pose.js";
import { updateSpells } from "./spells.js";
import { updateMoves, resetMoves } from "./moves.js";
import { updateCat, updateAttack, pauseAttacks, resetCatFight } from "./cat.js";
import { updateProjectiles, updateRings } from "./projectiles.js";
import { updateFx, burst } from "./fx.js";
import { initSounds, play, playFor, startMusic, stopMusic } from "./sounds.js";
import { draw, drawMessage, drawTitle } from "./render.js";

window.addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "d") s.debug = !s.debug; });

const CONFETTI = ["#ffd23f", "#ff6b9d", "#4cc9f0", "#8ce99a"];
const waitForInput = () => new Promise((res) => {
  window.addEventListener("click", res, { once: true });
  window.addEventListener("keydown", res, { once: true });
});

function endRound(result, now) {
  s.mode = "over"; s.result = result; s.overAt = now; s.musicOn = false;
  s.attack = null; s.laser = null; s.projectiles = []; s.rings = [];
  if (result === "win") { s.wins++; playFor("win2", 3000); } // first 3 seconds only
  else play("telegraph");                                    // you lost all 3 hearts
}

function restartRound(now) {
  stopMusic();
  s.mode = "play"; s.result = null; s.phase = 1; s.laser = null; s.attack = null;
  cat.health = 100; s.playerHealth = 3; s.projectiles = []; s.rings = [];
  s.distractedUntil = 0; s.nextAttackAt = now + 5000;
  resetCatFight(now);
}

async function start() {
  await Promise.all([
    document.fonts.load("500 20px Inter"), document.fonts.load("700 20px Inter"), document.fonts.load("800 20px Inter"),
  ]).catch(() => {});

  // Title screen (silent: browsers only allow sound after a click)
  let timer = setInterval(() => drawTitle(performance.now(), "Click or press any key to start"), 33);
  await waitForInput();
  clearInterval(timer);
  initSounds();
  startMusic();

  drawMessage("Loading camera and pose model... (allow the camera if asked)");
  try {
    await initPose();
  } catch (e) {
    console.error(e);
    drawMessage("Startup error: " + e.message + " (see console, F12)");
    return;
  }

  // Ready screen: soundtrack keeps playing until the player begins
  timer = setInterval(() => drawTitle(performance.now(), "Camera ready. Click or press any key to begin"), 33);
  await waitForInput();
  clearInterval(timer);
  stopMusic();
  restartRound(performance.now());

  const again = () => { const n = performance.now(); if (s.mode === "over" && n - s.overAt > 1500) restartRound(n); };
  window.addEventListener("click", again);
  window.addEventListener("keydown", again);

  function loop() {
    const now = performance.now();
    const dt = Math.max((now - s.prevT) / 1000, 0.001);
    s.prevT = now;

    const pts = detect(now);

    if (s.mode === "play") {
      if (cat.health <= 0) endRound("win", now);
      else if (s.playerHealth <= 0) endRound("lose", now);
    } else {
      // results screen: soundtrack starts after the 3-second win/lose sound
      if (!s.musicOn && now - s.overAt > 3000) { startMusic(); s.musicOn = true; }
      if (s.result === "win" && Math.random() < 0.25) burst(100 + Math.random() * 1080, 120 + Math.random() * 200, CONFETTI[(Math.random() * 4) | 0], 8);
      if (now - s.overAt > 20000) restartRound(now);
    }
    const active = s.mode === "play";

    s.orbHeld = null;
    s.orbFaded = null;

    if (pts) {
      s.player = { x: (pts[23].x + pts[24].x) / 2, y: (pts[23].y + pts[24].y) / 2 };
      updateSpells(pts, now, dt, active);
      updateMoves(pts, now, active);
      updateAttack(pts, now, dt, active);
    } else {
      s.player = null;
      s.prevExt = null;
      s.prevPts = null;
      s.danceSince = null;
      pauseAttacks(dt);
      resetMoves();
    }

    updateCat(now, dt);
    updateProjectiles(now, dt);
    updateRings(now, dt);
    updateFx(dt);
    draw(pts, now);
    requestAnimationFrame(loop);
  }
  loop();
}

start();
