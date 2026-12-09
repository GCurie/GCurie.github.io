// Local player profiles + stats, saved in this browser's localStorage.
// (Stats live on this device only. A shared online leaderboard would need a backend.)
const KEY = "restoreTheCat.players.v1";
export const MAX_NAME = 12;
let db = { current: null, players: [] };

try {
  const j = JSON.parse(localStorage.getItem(KEY));
  if (j && Array.isArray(j.players)) db = j;
} catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };

export const hasPlayers = () => db.players.length > 0;
export const names = () => db.players.map((p) => p.name);
export const current = () => db.players.find((p) => p.name === db.current) || null;

// Adds a player (or selects them if the name already exists, ignoring case). Returns false for an empty name.
export function addPlayer(raw) {
  const name = String(raw).trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
  if (!name) return false;
  const found = db.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (found) db.current = found.name;
  else {
    db.players.push({ name, wins: 0, losses: 0, bestMs: 0, streak: 0, bestStreak: 0, flawless: 0, lastPlayed: 0 });
    db.current = name;
  }
  save();
  return true;
}

export function cycle(dir) {
  const n = db.players.length;
  if (n < 2) return;
  const i = db.players.findIndex((p) => p.name === db.current);
  db.current = db.players[(i + dir + n) % n].name;
  save();
}

// Call once when a round ends. heartsLeft = hearts remaining (3 on a win = flawless).
export function recordRound(result, ms, heartsLeft) {
  const p = current();
  if (!p) return { newBest: false, bestMs: 0 };
  let newBest = false;
  if (result === "win") {
    p.wins++; p.streak++; p.bestStreak = Math.max(p.bestStreak, p.streak);
    if (heartsLeft >= 3) p.flawless++;
    if (!p.bestMs || ms < p.bestMs) { p.bestMs = Math.round(ms); newBest = true; }
  } else {
    p.losses++; p.streak = 0;
  }
  p.lastPlayed = Date.now();
  save();
  return { newBest, bestMs: p.bestMs };
}

// Fastest win first; players with no win yet go last (most wins first).
export function leaderboard(limit = 5) {
  return [...db.players]
    .sort((a, b) => (a.bestMs && b.bestMs ? a.bestMs - b.bestMs : a.bestMs ? -1 : b.bestMs ? 1 : b.wins - a.wins))
    .slice(0, limit);
}
