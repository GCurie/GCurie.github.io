// Opening story (shown after the title screen). Edit the text, timing and sprites here.
// Each scene has: dur (ms), bg (colour, or null for the paper background), fade (default true), items[].
// Item types (at / until are ms from the start of the scene):
//   text   { text, at, until?, x?, y, size, color, typed?, speed?, slam?, weight? }
//   sprite { sprite: normal|attack|spinning|hurt|shield|celebrate|disco|fire, at, until?, x, y, w, bob?, shake?, zoom?, tilt?, flip?, filter?, freezeAt? (ms: show the gif frozen on its frame at that time) }
//   swarm  { sprite: "fish", mode: "orbit"|"rain", n, w, cx, cy, rx, ry, speed?, at, until? }
//   glow   { x, y, r, color: "rgba(r,g,b,", at, until?, pulse? }
//   bg     { color, at, until }   (colour cut inside a scene)
//   flash  { at }
export const CAT_NAME = "SIR PURRCIVAL";

const RAW = [
  {
    dur: 6000, bg: "#07070c",
    items: [
      { type: "text", text: "IN A WORLD...", at: 400, y: 330, size: 36, color: "#9a9aa6", typed: true, speed: 55 },
      { type: "text", text: "...WHERE CATS ARE PERFECTLY NORMAL", at: 1700, y: 396, size: 44, color: "#ffffff", typed: true, speed: 34 },
      { type: "text", text: "(THEY ARE NOT.)", at: 3300, y: 452, size: 26, color: "#6b6b78", typed: true, speed: 60 },
    ],
  },
  {
    dur: 6300, bg: null,
    items: [
      { type: "swarm", sprite: "fish", mode: "orbit", n: 7, w: 64, cx: 640, cy: 370, rx: 310, ry: 120, speed: 0.7, at: 300 },
      { type: "sprite", sprite: "normal", at: 0, x: 640, y: 370, w: 300, bob: 10 },
      { type: "text", text: `MEET ${CAT_NAME}.`, at: 500, y: 165, size: 58, color: "#111111", slam: true },
      { type: "text", text: "He loved naps. He loved fish.", at: 1700, until: 3300, y: 590, size: 30, color: "#4a4a4a", typed: true, weight: 600 },
      { type: "text", text: "He loved knocking things off tables.", at: 3300, y: 590, size: 30, color: "#4a4a4a", typed: true, weight: 600 },
    ],
  },
  {
    dur: 5000, bg: "#120a1f",
    items: [
      { type: "text", text: "BUT ONE FATEFUL TUESDAY...", at: 300, y: 170, size: 36, color: "#c9b6ff", typed: true, speed: 45 },
      { type: "glow", x: 640, y: 390, r: 280, color: "rgba(170,70,255,", at: 1400, pulse: true },
      { type: "flash", at: 1800 },
      { type: "sprite", sprite: "spinning", freezeAt: 1000, at: 1800, x: 640, y: 390, w: 300, shake: 3 }, // freezeAt: shows the gif frozen on its frame at 1s
      { type: "text", text: "HE LICKED A CURSED SOCK.", at: 1900, y: 610, size: 54, color: "#ffd0ff", slam: true },
    ],
  },
  {
    dur: 4800, bg: "#1a0508",
    items: [
      { type: "sprite", sprite: "attack", at: 0, x: 640, y: 360, w: 360, zoom: 0.45, shake: 4 },
      { type: "text", text: "NOW HE'S ANGRY.", at: 300, until: 1500, y: 610, size: 62, color: "#ff5a5f", slam: true },
      { type: "text", text: "NOW HE'S WEIRD.", at: 1500, until: 2700, y: 610, size: 62, color: "#ff5a5f", slam: true },
      { type: "text", text: "NOW PHYSICS IS ALLERGIC TO HIM.", at: 2700, y: 610, size: 46, color: "#ffffff", slam: true },
    ],
  },
  {
    dur: 5400, bg: "#0b0b10", fade: false, slow: 1.3,
    items: [
      { type: "bg", color: "#ff9f1c", at: 0, until: 1000 },
      { type: "bg", color: "#7b2cbf", at: 1000, until: 2000 },
      { type: "bg", color: "#2f7de1", at: 2000, until: 3500 },
      { type: "bg", color: "#222222", at: 3500, until: 5400 },
      { type: "sprite", sprite: "fire", at: 0, until: 1000, x: 640, y: 320, w: 300 },
      { type: "sprite", sprite: "disco", at: 1000, until: 2000, x: 640, y: 300, w: 300 },
      { type: "swarm", sprite: "fish", mode: "rain", n: 22, w: 60, at: 2000, until: 3500 },
      { type: "sprite", sprite: "hurt", at: 3500, until: 5400, x: 640, y: 340, w: 280 },
      { type: "text", text: "FIREBALLS.", at: 0, until: 1000, y: 610, size: 72, color: "#ffffff", slam: true },
      { type: "text", text: "DISCO.", at: 1000, until: 2000, y: 610, size: 72, color: "#ffffff", slam: true },
      { type: "text", text: "FISH.", at: 2000, until: 3500, y: 610, size: 72, color: "#ffffff", slam: true },
      { type: "text", text: "TEARS.", at: 3500, y: 610, size: 72, color: "#ffffff", slam: true },
    ],
  },
  {
    dur: 7600, bg: "#07070c",
    items: [
      { type: "text", text: "ONLY ONE HUMAN CAN HELP.", at: 400, until: 3600, y: 350, size: 50, color: "#ffffff", typed: true, speed: 45 },
      { type: "text", text: "(YES, YOU. STAND UP.)", at: 2000, until: 3600, y: 414, size: 28, color: "#9a9aa6", typed: true, speed: 50 },
      { type: "flash", at: 3700 },
      { type: "text", text: "RESTORE THE CAT", at: 3700, y: 350, size: 100, color: "#ffffff", slam: true },
      { type: "text", text: "Help him find his meow-ness again.", at: 4600, y: 420, size: 28, color: "#c9b6ff", typed: true, speed: 38 },
    ],
  },
];

// Everything above is written in "fast" time. SLOW stretches every scene (durations, delays, typing speed)
// so people have time to read. Raise it for even slower scenes; a scene can override it with `slow`.
const SLOW = 1.7;
const stretch = (sc) => {
  const k = sc.slow ?? SLOW;
  return {
    ...sc,
    dur: sc.dur * k,
    items: sc.items.map((it) => ({
      ...it,
      at: it.at * k,
      until: it.until == null ? it.until : it.until * k,
      speed: it.type === "text" && it.speed ? it.speed * k : it.speed, // typing speed (swarm speed is left alone)
    })),
  };
};
export const STORY = RAW.map(stretch);
