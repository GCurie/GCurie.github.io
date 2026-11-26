import { s, cat } from "./state.js";
import { initPose, detect } from "./pose.js";
import { updateSpells } from "./spells.js";
import { updateMoves, resetMoves } from "./moves.js";
import { updateCat, updateAttack, pauseAttacks } from "./cat.js";
import { updateProjectiles, updateRings } from "./projectiles.js";
import { draw, drawMessage } from "./render.js";

function updateEndStates(now) {
  if (cat.health <= 0) {
    if (!s.restoredAt) s.restoredAt = now;
    if (now - s.restoredAt > 4000) {
      cat.health = 100; s.restoredAt = null; s.projectiles = [];
    }
  }
  if (s.playerHealth <= 0) {
    if (!s.gameOverAt) s.gameOverAt = now;
    if (now - s.gameOverAt > 3000) {
      s.playerHealth = 3; cat.health = 100; s.projectiles = [];
      s.attack = null; s.gameOverAt = null; s.nextAttackAt = now + 5000;
    }
  }
}

async function start() {
  drawMessage("Loading camera and pose model... (allow the camera if asked)");
  try {
    await initPose();
  } catch (e) {
    console.error(e);
    drawMessage("Startup error: " + e.message + " (see console, F12)");
    return;
  }

  function loop() {
    const now = performance.now();
    const dt = Math.max((now - s.prevT) / 1000, 0.001);
    s.prevT = now;

    const pts = detect(now);
    updateEndStates(now);
    const active = cat.health > 0 && s.playerHealth > 0;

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
    draw(pts, now);
    requestAnimationFrame(loop);
  }
  loop();
}

start();
