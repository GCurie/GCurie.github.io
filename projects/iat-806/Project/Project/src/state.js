import * as C from "./config.js";

export const cat = {
  x: C.W - 220, y: C.H / 2 + 60, r: 90, health: 100,
  tx: C.W - 220, ty: C.H / 2, retargetAt: 0,   // where it is running to
};

// Everything that changes during play lives on this one object.
export const s = {
  player: null,                 // { x, y } hip centre, null when nobody is in view
  projectiles: [],
  orbPos: null, orbHeld: null, orbFaded: null,
  lastOrbTime: -99999, lastLaunch: -99999,
  prevExt: null, prevT: performance.now(), thrustSpeed: 0,
  restoredAt: null,
  spellHistory: [], recentCasts: [], comboPending: false,
  shieldUntil: 0, shieldSpell: null,
  hipHistory: [], lastWiggle: -99999,
  rings: [], lastClap: -99999, wristDistHist: [],
  lastJump: -99999, hipYHist: [], lastDuckTime: -99999,
  lastWindmill: -99999, arms: [{ prev: null, ang: 0, hist: [] }, { prev: null, ang: 0, hist: [] }],
  blockSince: null, blockUntil: 0,
  playerHealth: 3, hurtUntil: 0, gameOverAt: null,
  attack: null, heightHistory: [], nextAttackAt: performance.now() + 5000,
  danceEnergy: 0, danceSince: null, lastDance: -99999, distractedUntil: 0, prevPts: null,
};
