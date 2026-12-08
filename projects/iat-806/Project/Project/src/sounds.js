import * as C from "./config.js";

// Put these files in a "sounds" folder next to index.html. Missing files are simply skipped.
const FILES = {
  launch: "sounds/launch.mp3", clap: "sounds/clap.mp3", jump: "sounds/jump.mp3",
  disco: "sounds/disco.mp3", hit: "sounds/hit.mp3", telegraph: "sounds/telegraph.mp3",
  hurt: "sounds/hurt.mp3", block: "sounds/block.mp3", win: "sounds/win.mp3", lose: "sounds/lose.mp3",
};
const audio = {};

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

// Play a sound but cut it off after `ms` (used for the disco music)
export function playFor(name, ms) {
  const c = play(name);
  if (c) setTimeout(() => c.pause(), ms);
}
