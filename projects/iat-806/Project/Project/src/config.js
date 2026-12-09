// All tuning values live here. Change them while testing.
export const W = 1280, H = 720;
export const VOLUME = 0.7;            // 0 to 1, master volume

// Orb + launch
export const THRUST_SPEED = 0.7;      // lower = easier to launch
export const ORB_MEMORY_MS = 2000;
export const LAUNCH_COOLDOWN_MS = 3000;
export const LAUNCH_HOMING = 1.5;
export const HIT_DAMAGE = 6;
export const FIREBALL_FLIP = false;   // true if fireball.gif points left instead of right

// Counterattack
export const ATTACK_DELAY_MS = [5500, 8500];
export const TELEGRAPH_MS = 1600;
export const FIREBALL_SPEED = 420;
export const DUCK_RATIO = 0.75;
export const SIDESTEP_PX = 150;

// Cat shield: blocks fireballs and quakes. A clap shockwave breaks it.
export const CAT_SHIELD_MS = 4000;
export const CAT_SHIELD_EVERY_MS = [8000, 11000];

// Dance
export const DANCE_ENERGY = 0.6;
export const DANCE_HOLD_MS = 1500;
export const DANCE_COOLDOWN_MS = 10000;
export const DISTRACT_MS = 4000;      // also how long the disco music plays

// Cat: stays on the right, moves up and down
export const CAT_X = W - 200;
export const CAT_Y_RANGE = [100, H - 140];   // big vertical distance to travel
export const CAT_SPEED_RANGE = [110, 300];   // random speed for every move
export const CAT_RETARGET_MS = [500, 1800]; // random time before it changes its mind
// Drawn width of each cat image in pixels, and whether to mirror it (true if it faces right)
export const CAT_SPRITE_WIDTH = { normal: 160, attack: 160, spinning: 160, hurt: 160, shield: 175, celebrate: 200 };
export const CAT_SPRITE_FLIP  = { normal: false, attack: true, spinning: false, hurt: false, shield: false, celebrate: false };

// Disco ball
export const DISCO_X = 260;
export const DISCO_Y = 150;

// Clap
export const CLAP_CLOSE = 0.6;
export const CLAP_OPEN = 1.3;
export const CLAP_WINDOW_MS = 250;
export const CLAP_COOLDOWN_MS = 5000;
export const CLAP_RADIUS = 600;
export const CLAP_RING_SPEED = 1400;

// Jump
export const JUMP_RISE_PX = 55;
export const JUMP_WINDOW_MS = 350;
export const JUMP_COOLDOWN_MS = 6500;
export const JUMP_DAMAGE = 12;
export const JUMP_HOMING = 2.5;

// Cross-arm block
export const BLOCK_CROSS = 0.1;
export const BLOCK_HOLD_MS = 250;
export const BLOCK_GRACE_MS = 400;

// Phases (by cat HP): 1 = normal, 2 = faster and smaller, 3 = laser you can only escape by dancing
export const PHASE2_HP = 66;
export const PHASE3_HP = 33;
export const PHASE2_SPEED = 1.3;      // cat speed multiplier from phase 2
export const PHASE2_SCALE = 0.8;      // cat size multiplier from phase 2 (also shrinks its hitbox)
export const LASER_CHARGE_MS = 2200;  // warning time before the beam fires
export const LASER_TICK_MS = 1300;    // you lose a heart this often while the beam is on you
export const LASER_COOLDOWN_MS = 7000;// quiet time after you dance the laser away

// Face: eyes and nose are tracked too; set true to draw them
export const FACE_EYES_NOSE = false;

export const COMIC_WIDTH = 130;       // size of the BOOM / POW stickers

// Game feel
export const HITSTOP_MS = 60;         // tiny freeze when a hit lands
export const SLOWMO_MS = 700;         // slow motion when a new phase starts
export const SLOWMO_SCALE = 0.35;
export const INTRO_MS = 3200;         // 3-2-1-FIGHT countdown
export const CAL_HOLD_MS = 1500;      // hold still this long in the calibration screen

// ---- Spell balance (added) ----
export const GCD_MS = 900;               // global lockout: after ANY attack spell you wait this long before the next
export const PLAYER_FIREBALL_SPEED = 850; // your fireball (was 1100)
export const QUAKE_SPEED = 600;          // your quake (was 700)
// Clap does NO damage. It breaks the shield and staggers the cat.
export const STAGGER_MS = 2000;          // cat is stunned this long after you break its shield
export const CLAP_STAGGER_MS = 1200;     // shorter stun if you clap when there is no shield
export const STAGGER_BONUS = 1.5;        // damage multiplier while the cat is staggered

// ---- Stick figure proportions (1 = what the camera sees) ----
export const BODY = { NECK_GAP: 0.3, TORSO: 0.8, LEG: 0.8 };

// ---- Killing blow (added) ----
export const KILL_HITSTOP_MS = 220;      // dramatic freeze on the last hit
export const FINISH_MS = 2400;           // length of the slow-motion zoom before the results screen
export const FINISH_ZOOM = 1.6;          // how far the camera zooms in on the cat
export const FINISH_SLOWMO_SCALE = 0.2;  // world speed during the finish (1 = normal)

// ---- Fish rain (rare surprise) ----
export const FISH_CHANCE = 0.012;  // chance per fireball hit (max once per round). Also: flawless win, or finding all 6 spells.
export const FISH_COUNT = 44;      // how many fish fall

// ---- Screen wobble (quake tilt, disco sway) ----
export const SCREEN_WOBBLE = 0.3;  // 0 = never tilt/sway the screen, 1 = full strength

// ---- Fight music ----
export const FIGHT_MUSIC_VOLUME = 0.25;  // soundtrack volume during fights, as a fraction of VOLUME. 0 = silent fights.
