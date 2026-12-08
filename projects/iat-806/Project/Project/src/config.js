// All tuning values live here. Change them while testing.
export const W = 1280, H = 720;
export const VOLUME = 0.7;            // 0 to 1, master volume

// Orb + launch
export const THRUST_SPEED = 1.2;      // lower = easier to launch
export const ORB_MEMORY_MS = 2000;
export const LAUNCH_COOLDOWN_MS = 600;
export const LAUNCH_HOMING = 1.5;     // fireball steers toward the cat's height
export const HIT_DAMAGE = 10;

// Counterattack
export const ATTACK_DELAY_MS = [6000, 9000];
export const TELEGRAPH_MS = 1200;
export const FIREBALL_SPEED = 700;
export const DUCK_RATIO = 0.75;
export const SIDESTEP_PX = 150;

// Dance
export const DANCE_ENERGY = 0.6;
export const DANCE_HOLD_MS = 1500;
export const DANCE_COOLDOWN_MS = 6000;
export const DISTRACT_MS = 4000;

// Cat: stays on the right, moves up and down
export const CAT_X = W - 200;
export const CAT_Y_RANGE = [170, H - 150];
export const CAT_SPEED = 170;               // pixels per second
export const CAT_RETARGET_MS = 2200;
export const CAT_SPRITE_SIZE = 260;         // drawn width in pixels
export const CAT_SPRITE_FLIP = false;       // true if your image faces right

// Disco ball
export const DISCO_X = 260;
export const DISCO_Y = 150;

// Clap
export const CLAP_CLOSE = 0.6;
export const CLAP_OPEN = 1.3;
export const CLAP_WINDOW_MS = 250;
export const CLAP_COOLDOWN_MS = 800;
export const CLAP_RADIUS = 600;
export const CLAP_RING_SPEED = 1400;
export const CLAP_DAMAGE = 15;

// Jump
export const JUMP_RISE_PX = 55;
export const JUMP_WINDOW_MS = 350;
export const JUMP_COOLDOWN_MS = 1500;
export const JUMP_DAMAGE = 15;
export const JUMP_HOMING = 2.5;

// Cross-arm block
export const BLOCK_CROSS = 0.1;
export const BLOCK_HOLD_MS = 250;
export const BLOCK_GRACE_MS = 400;
