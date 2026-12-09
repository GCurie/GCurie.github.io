// Spell "world effects", the game slowly falling apart (phases 2 and 3), and the rare fish rain.
import * as C from "./config.js";
import { s, cat } from "./state.js";
import { playFor } from "./sounds.js";
import { popup } from "./fx.js";

const NEVER = -1e9;
const rand = (a, b) => a + Math.random() * (b - a);

// ---------- Spell effects: timestamps the renderer turns into visuals ----------
export const world = { quakeAt: NEVER, stretchAt: NEVER, balloonAt: NEVER, wallAt: NEVER };
export const trigger = (name, now) => { world[name + "At"] = now; };

// ---------- Corruption: 0 = phase 1 (clean), 1 = phase 2 (glitchy), 2 = phase 3 (falling apart) ----------
export const corruption = () => (s.mode === "play" ? s.phase - 1 : 0);

const WARNINGS = [
  "Physics not found. Using vibes instead.", "cat.exe is not responding", "Gravity update available (optional)",
  "Low courage detected", "Camera noticed a ghost behind you", "Cooldowns are a social construct",
  "Memory full of fish", "The spellbook has been moved", "Fatal error: cat is too cat",
  "Reality.dll failed to load", "Please do not look at the cat", "Hearts are leaving. No reason given.",
];
export const warn = { list: [] };                 // fake system pop-ups
export const ghost = { x: 0, y: 0, t0: 0, until: 0 }; // decoy cat that flickers in somewhere it shouldn't be
let nextWarnAt = 0, nextGhostAt = 0;

export function updateGlitch(now) {
  const lv = corruption();
  warn.list = warn.list.filter((w) => now < w.until);
  if (!lv) { warn.list = []; ghost.until = 0; nextWarnAt = 0; nextGhostAt = 0; return; }

  if (!nextWarnAt) { nextWarnAt = now + 2500; nextGhostAt = now + 4000; }
  if (now > nextWarnAt) {
    warn.list.push({ text: WARNINGS[(Math.random() * WARNINGS.length) | 0], x: rand(150, 760), y: rand(130, 520), t0: now, until: now + 2600 });
    if (warn.list.length > 2) warn.list.shift();
    nextWarnAt = now + (lv === 1 ? rand(11000, 19000) : rand(5000, 10000));
  }
  if (now > nextGhostAt) {
    let x, y, tries = 0;
    do { x = rand(150, C.W - 150); y = rand(130, C.H - 170); } while (Math.hypot(x - cat.x, y - cat.y) < 220 && ++tries < 10);
    Object.assign(ghost, { x, y, t0: now, until: now + (lv === 1 ? 450 : 650) });
    nextGhostAt = now + (lv === 1 ? rand(6000, 10000) : rand(2500, 5000));
  }
}

// ---------- Fish rain (rare!) ----------
export const fish = [];
let lastFishAt = NEVER, fishThisRound = false;

export function startFishRain(now) {
  if (now - lastFishAt < 15000) return false; // never twice in quick succession
  lastFishAt = now;
  for (let i = 0; i < C.FISH_COUNT; i++) {
    fish.push({ x: rand(0, C.W), y: -60 - Math.random() * 900, vy: rand(260, 520), size: rand(56, 96), ph: Math.random() * 6.28 });
  }
  popup("IT'S RAINING FISH!", C.W / 2, s.mode === "finish" ? 440 : 260, "#2f7de1", 46);
  playFor("fish", 6000);
  return true;
}
// A tiny chance on a fireball hit, at most once per round
export function fishLuck(now) {
  if (fishThisRound || Math.random() >= C.FISH_CHANCE) return;
  if (startFishRain(now)) fishThisRound = true;
}
export function updateFish(dt) {
  for (const f of fish) { f.y += f.vy * dt; f.x += Math.sin(f.y / 90 + f.ph) * 30 * dt; }
  for (let i = fish.length - 1; i >= 0; i--) if (fish[i].y > C.H + 90) fish.splice(i, 1);
}

export function resetGlitch() {
  Object.assign(world, { quakeAt: NEVER, stretchAt: NEVER, balloonAt: NEVER, wallAt: NEVER });
  warn.list = []; ghost.until = 0; nextWarnAt = 0; nextGhostAt = 0;
  fish.length = 0; fishThisRound = false;
}
