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
const BEST_KEY = "restoreTheCat.bestMs";
const waitForInput = () => new Promise((res) => {
  window.addEventListener("click", res, { once: true });
  window.addEventListener("keydown", res, { once: true });
});

function endRound(result, now) {
  s.mode = "over"; s.result = result; s.overAt = now; s.musicOn = false;
  s.attack = null; s.laser = null; s.projectiles = []; s.rings = []; s.banner = null;
  if (result === "win") {
    s.wins++;
    playFor("win2", 3000); // first 3 seconds only
    s.newBest = !s.bestMs || s.roundMs < s.bestMs;
    if (s.newBest) {
      s.bestMs = Math.round(s.roundMs);
      try { localStorage.setItem(BEST_KEY, String(s.bestMs)); } catch {}
    }
  } else {
    play("telegraph"); // you lost all 3 hearts
  }
}

// Starts a round with the 3-2-1-FIGHT countdown
function restartRound(now) {
  stopMusic();
  s.mode = "intro"; s.introAt = now; s.result = null; s.phase = 1; s.laser = null; s.attack = null; s.banner = null;
  s.roundMs = 0; s.newBest = false;
  cat.health = 100; s.playerHealth = 3; s.projectiles = []; s.rings = [];
  s.distractedUntil = 0; s.nextAttackAt = now + C.INTRO_MS + 4000;
  resetCatFight(now);
}

// Calibration: head, hands and feet must all be inside the frame
function updateCalibration(pts, now) {
  const ok = (p, v = 0.5, m = 10) => p && p.v > v && p.x > m && p.x < C.W - m && p.y > m && p.y < C.H - m;
  const c = s.cal;
  c.head = !!pts && ok(pts[0]);
  c.hands = !!pts && ok(pts[15], 0.3) && ok(pts[16], 0.3);
  c.feet = !!pts && ok(pts[27]) && ok(pts[28]);
  if (c.head && c.hands && c.feet) {
    s.calOkSince ??= now;
    c.progress = Math.min(1, (now - s.calOkSince) / C.CAL_HOLD_MS);
  } else {
    s.calOkSince = null; c.progress = 0;
  }
  if (c.progress >= 1 || s.skipCal) { s.skipCal = false; restartRound(now); }
}

async function start() {
  await Promise.all([
    document.fonts.load("500 20px Inter"), document.fonts.load("700 20px Inter"), document.fonts.load("800 20px Inter"),
  ]).catch(() => {});
  try { s.bestMs = Number(localStorage.getItem(BEST_KEY)) || 0; } catch {}

  // Title screen (silent: browsers only allow sound after a click)
  const timer = setInterval(() => drawTitle(performance.now(), "Click or press any key to start"), 33);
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
  s.mode = "calibrate"; // soundtrack keeps playing until you are in position

  const onInput = () => {
    const n = performance.now();
    if (s.mode === "calibrate") s.skipCal = true;
    else if (s.mode === "over" && n - s.overAt > 1500) restartRound(n);
  };
  window.addEventListener("click", onInput);
  window.addEventListener("keydown", onInput);

  function loop() {
    const now = performance.now();
    const rawDt = Math.max((now - s.prevT) / 1000, 0.001);
    s.prevT = now;
    const dt = now < s.slowUntil ? rawDt * C.SLOWMO_SCALE : rawDt; // slow motion for the world only

    const pts = detect(now);

    if (s.mode === "calibrate") {
      s.player = pts ? { x: (pts[23].x + pts[24].x) / 2, y: (pts[23].y + pts[24].y) / 2 } : null;
      updateCalibration(pts, now);
      draw(pts, now);
      requestAnimationFrame(loop);
      return;
    }

    // hit-stop: freeze the world for a moment
    if (now < s.freezeUntil) { draw(pts, now); requestAnimationFrame(loop); return; }

    if (s.mode === "intro") {
      if (now - s.introAt > C.INTRO_MS) { s.mode = "play"; s.nextAttackAt = now + 4000; resetCatFight(now); }
    } else if (s.mode === "play") {
      s.roundMs += rawDt * 1000;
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
      updateSpells(pts, now, rawDt, active);
      updateMoves(pts, now, active);
      updateAttack(pts, now, dt, active);
    } else {
      s.player = null;
      s.prevExt = null;
      s.prevPts = null;
      s.danceSince = null;
      pauseAttacks(rawDt);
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
