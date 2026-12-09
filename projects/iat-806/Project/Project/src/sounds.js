import * as C from "./config.js";

// Put these files in a "sounds" folder next to index.html. Missing files are simply skipped.
const FILES = {
  launch: "sounds/launch.mp3",       // you fire a fireball
  clap: "sounds/clap.mp3",           // you clap
  jump: "sounds/jump.mp3",           // you jump
  disco: "sounds/disco.mp3",         // you dance (cut off after DISTRACT_MS)
  hit: "sounds/hit.mp3",             // cat loses HP
  hurt: "sounds/hurt.mp3",           // you lose a heart
  block: "sounds/block.mp3",         // you defend (block, duck or dodge)
  telegraph: "sounds/telegraph.mp3", // you lose all 3 hearts
  win2: "sounds/win2.mp3",           // you win (first 3 seconds only)
  fish: "sounds/fish.mp3",           // optional: rare fish rain
  endofgame: "sounds/endofgame.mp3", // soundtrack: title screen and results screen
};
const audio = {};
let music = null;

export function initSounds() {
  for (const [k, src] of Object.entries(FILES)) {
    const a = new Audio(src);
    a.preload = "auto";
    a.volume = C.VOLUME;
    audio[k] = a;
  }
}

export function play(name) {
  const a = audio[name];
  if (!a) return null;
  const c = a.cloneNode();
  c.volume = C.VOLUME;
  c.play().catch(() => {});
  return c;
}

// Play a sound but cut it off after `ms` with a short fade-out
export function playFor(name, ms) {
  const c = play(name);
  if (!c) return;
  const t0 = performance.now(), fade = 600;
  const id = setInterval(() => {
    const left = ms - (performance.now() - t0);
    if (left <= 0) { c.pause(); clearInterval(id); return; }
    c.volume = C.VOLUME * Math.min(1, left / fade);
  }, 50);
}

export function startMusic() {
  music = audio.endofgame;
  if (!music) return;
  music.loop = true;
  music.volume = C.VOLUME * 0.6;
  music.currentTime = 0;
  music.play().catch(() => {});
}
export function stopMusic() { if (music) music.pause(); }
