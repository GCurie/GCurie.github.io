import * as C from "./config.js";

export const cat = {
  x: C.CAT_X, y: C.H / 2, r: 55, health: 100,
  ty: C.H / 2, retargetAt: 0, hitUntil: 0, scale: 1, staggerUntil: 0,
};

// Everything that changes during play lives on this one object.
export const s = {
  player: null,
  projectiles: [], rings: [],
  orbPos: null, orbHeld: null, orbFaded: null,
  lastOrbTime: -99999, lastLaunch: -99999,
  prevExt: null, prevT: performance.now(), thrustSpeed: 0,
  restoredAt: null, wins: 0, debug: false, finishAt: 0, naming: null, p3Ms: 0, phaseAt: 0,
  mode: "calibrate", introAt: 0, freezeUntil: 0, slowUntil: 0, banner: null,
  roundMs: 0, bestMs: 0, newBest: false, skipCal: false, calOkSince: null,
  cal: { head: false, hands: false, feet: false, progress: 0 }, result: null, overAt: 0, musicOn: false, phase: 1, laser: null,
  catShieldUntil: 0, nextShieldAt: performance.now() + 8000, reactUntil: 0,
  lastClap: -99999, wristDistHist: [], lastCast: -99999, lastNotReady: -99999, figFloorY: null,
  lastJump: -99999, hipYHist: [], lastDuckTime: -99999,
  blockSince: null, blockUntil: 0,
  playerHealth: 3, hurtUntil: 0, gameOverAt: null,
  attack: null, heightHistory: [], nextAttackAt: performance.now() + 5000,
  danceEnergy: 0, danceSince: null, lastDance: -99999, distractedUntil: 0, prevPts: null,
};
