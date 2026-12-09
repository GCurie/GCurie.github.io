import * as C from "./config.js";
import { s, cat } from "./state.js";
import { initPose, detect, isFresh } from "./pose.js";
import * as P from "./players.js";
import { updateSpells } from "./spells.js";
import { updateMoves, resetMoves } from "./moves.js";
import { updateCat, updateAttack, pauseAttacks, resetCatFight } from "./cat.js";
import { updateProjectiles, updateRings } from "./projectiles.js";
import { updateFx, burst } from "./fx.js";
import { updateGlitch, updateFish, resetGlitch, startFishRain } from "./glitch.js";
import { initSounds, play, playFor, startMusic, stopMusic, fightMusic } from "./sounds.js";
import { draw, drawMessage, drawTitle, drawStory } from "./render.js";
import { STORY } from "./story.js";

window.addEventListener("keydown", (e) => { if (!s.naming && e.key.toLowerCase() === "d") s.debug = !s.debug; });

const CONFETTI = ["#ffd23f", "#ff6b9d", "#4cc9f0", "#8ce99a"];
const syncPlayer = () => { s.bestMs = P.current()?.bestMs || 0; };

// Name entry (title and results screens). Returns true if the key was used.
function namingKey(e) {
  const n = s.naming;
  if (!n) return false;
  if (e.key === "Enter") {
    if (P.addPlayer(n.text)) { s.naming = null; syncPlayer(); }
  } else if (e.key === "Escape") {
    if (P.hasPlayers()) s.naming = null;
  } else if (e.key === "Backspace") {
    n.text = n.text.slice(0, -1);
  } else if (e.key.length === 1 && /^[\p{L}\p{N} _-]$/u.test(e.key) && n.text.length < P.MAX_NAME) {
    n.text += e.key;
  }
  e.preventDefault();
  return true;
}
// Arrows switch player, N adds one. Returns true if the key was used.
function playerKey(e) {
  if (e.key === "ArrowLeft") P.cycle(-1);
  else if (e.key === "ArrowRight") P.cycle(1);
  else if (e.shiftKey && e.key.toLowerCase() === "r") P.resetFound();
  else if (e.key.toLowerCase() === "n") s.naming = { text: "" };
  else return false;
  syncPlayer();
  e.preventDefault();
  return true;
}
const isGo = (e) => e.key === "Enter" || e.key === " ";

// Title screen (silent: browsers only allow sound after a click or key press)
function titleScreen() {
  return new Promise((res) => {
    if (!P.hasPlayers()) s.naming = { text: "" };
    syncPlayer();
    const timer = setInterval(() => drawTitle(performance.now(), "Press Enter or click to start"), 33);
    const go = () => {
      if (s.naming || !P.hasPlayers()) return;
      clearInterval(timer);
      window.removeEventListener("click", go);
      window.removeEventListener("keydown", onKey);
      res();
    };
    const onKey = (e) => {
      if (namingKey(e) || playerKey(e)) return;
      if (isGo(e)) { e.preventDefault(); go(); }
    };
    window.addEventListener("click", go);
    window.addEventListener("keydown", onKey);
  });
}

// Opening story: a few short scenes. Enter / click = next scene, Esc = skip all.
function playStory() {
  return new Promise((res) => {
    let idx = 0, t0 = performance.now(), done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", next);
      res();
    };
    const next = () => { if (++idx >= STORY.length) finish(); else t0 = performance.now(); };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.key === "Escape") finish();
      else if (isGo(e) || e.key === "ArrowRight") { e.preventDefault(); next(); }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", next);
    const frame = () => {
      if (done) return;
      if (performance.now() - t0 >= STORY[idx].dur) next();
      if (done) return;
      const now = performance.now();
      drawStory(STORY[idx], now - t0, now, idx, STORY.length);
      requestAnimationFrame(frame);
    };
    frame();
  });
}

// World speed during the killing-blow slow motion (eases back to normal at the end)
const finishScale = (now) => {
  const left = C.FINISH_MS - (now - s.finishAt);
  return left > 600 ? C.FINISH_SLOWMO_SCALE : C.FINISH_SLOWMO_SCALE + (1 - C.FINISH_SLOWMO_SCALE) * (1 - left / 600);
};

function endRound(result, now) {
  s.mode = "over"; s.result = result; s.overAt = now; s.musicOn = false;
  s.attack = null; s.laser = null; s.projectiles = []; s.rings = []; s.banner = null;
  const rec = P.recordRound(result, s.roundMs, s.playerHealth);
  s.bestMs = rec.bestMs;
  s.newBest = result === "win" && rec.newBest;
  if (result === "win") s.wins++;
  else play("telegraph"); // you lost all 3 hearts
}

// Killing blow: slow motion + zoom on the cat, then the results screen
function startFinish(now) {
  s.mode = "finish"; s.finishAt = now;
  s.attack = null; s.laser = null; s.banner = null; s.catShieldUntil = 0;
  playFor("win2", 3000); // first 3 seconds only
  if (s.playerHealth >= 3) startFishRain(now); // flawless win: it rains fish
}

// Starts a round with the 3-2-1-FIGHT countdown
function restartRound(now) {
  if (C.FIGHT_MUSIC_VOLUME > 0) fightMusic(1); else stopMusic();
  s.mode = "intro"; s.introAt = now; s.result = null; s.phase = 1; s.laser = null; s.attack = null; s.banner = null;
  s.roundMs = 0; s.newBest = false;
  cat.health = 100; cat.staggerUntil = 0; s.playerHealth = 3;
  s.lastLaunch = s.lastClap = s.lastJump = s.lastDance = s.lastCast = -99999; s.projectiles = []; s.rings = [];
  s.distractedUntil = 0; s.nextAttackAt = now + C.INTRO_MS + 4000;
  resetCatFight(now);
  resetGlitch();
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
  await titleScreen();
  initSounds();
  startMusic();

  // Load the camera and pose model in the background while the story plays
  let poseErr = null;
  const poseReady = initPose().catch((e) => { poseErr = e; });
  await playStory();
  drawMessage("Loading camera and pose model... (allow the camera if asked)");
  await poseReady;
  if (poseErr) {
    console.error(poseErr);
    drawMessage("Startup error: " + poseErr.message + " (see console, F12)");
    return;
  }
  s.mode = "calibrate"; // soundtrack keeps playing until you are in position

  const onClick = () => {
    const n = performance.now();
    if (s.mode === "calibrate") s.skipCal = true;
    else if (s.mode === "over" && !s.naming && n - s.overAt > 1500) restartRound(n);
  };
  const onKeyDown = (e) => {
    const n = performance.now();
    if (s.mode === "calibrate") { s.skipCal = true; return; }
    if (s.mode !== "over") return;
    if (namingKey(e) || playerKey(e)) return;
    if (isGo(e) && n - s.overAt > 1500) { e.preventDefault(); restartRound(n); }
  };
  window.addEventListener("click", onClick);
  window.addEventListener("keydown", onKeyDown);

  let lastFreshT = performance.now(); // time of the last NEW camera frame
  function loop() {
    const now = performance.now();
    const rawDt = Math.max((now - s.prevT) / 1000, 0.001);
    s.prevT = now;
    const dt = rawDt * (s.mode === "finish" ? finishScale(now) : now < s.slowUntil ? C.SLOWMO_SCALE : 1); // slow motion for the world only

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
      if (cat.health <= 0) startFinish(now);
      else if (s.playerHealth <= 0) endRound("lose", now);
    } else if (s.mode === "finish") {
      if (now - s.finishAt > 500 && Math.random() < 0.2) burst(100 + Math.random() * 1080, 120 + Math.random() * 200, CONFETTI[(Math.random() * 4) | 0], 8);
      if (now - s.finishAt > C.FINISH_MS) endRound("win", now);
    } else {
      // results screen: soundtrack starts after the 3-second win/lose sound
      if (!s.musicOn && now - s.overAt > (s.result === "win" ? 800 : 3000)) { startMusic(); s.musicOn = true; }
      if (s.result === "win" && Math.random() < 0.25) burst(100 + Math.random() * 1080, 120 + Math.random() * 200, CONFETTI[(Math.random() * 4) | 0], 8);
      if (now - s.overAt > 20000) restartRound(now);
    }
    const active = s.mode === "play";

    // Gesture detection only runs on NEW camera frames, with the time since the previous new frame
    const fresh = isFresh();
    if (fresh || !pts) { s.orbHeld = null; s.orbFaded = null; }

    if (pts) {
      s.player = { x: (pts[23].x + pts[24].x) / 2, y: (pts[23].y + pts[24].y) / 2 };
      if (fresh) {
        const poseDt = Math.max((now - lastFreshT) / 1000, 0.001);
        lastFreshT = now;
        updateSpells(pts, now, poseDt, active);
        updateMoves(pts, now, active);
      }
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
    updateGlitch(now);
    updateFish(dt);
    draw(pts, now);
    requestAnimationFrame(loop);
  }
  loop();
}

start();
