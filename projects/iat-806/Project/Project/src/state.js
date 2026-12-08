import * as C from "./config.js";

export const cat = {
  x: C.CAT_X, y: C.H / 2, r: 90, health: 100,
  ty: C.H / 2, retargetAt: 0, hitUntil: 0,
};

// Everything that changes during play lives on this one object.
export const s = {
  player: null,
  projectiles: [], rings: [],
  orbPos: null, orbHeld: null, orbFaded: null,
  lastOrbTime: -99999, lastLaunch: -99999,
  prevExt: null, prevT: performance.now(), thrustSpeed: 0,
  restoredAt: null, wins: 0, debug: false,
  lastClap: -99999, wristDistHist: [],
  lastJump: -99999, hipYHist: [], lastDuckTime: -99999,
  blockSince: null, blockUntil: 0,
  playerHealth: 3, hurtUntil: 0, gameOverAt: null,
  attack: null, heightHistory: [], nextAttackAt: performance.now() + 5000,
  danceEnergy: 0, danceSince: null, lastDance: -99999, distractedUntil: 0, prevPts: null,
};
