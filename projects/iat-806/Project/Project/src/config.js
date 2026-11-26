// All tuning values live here. Change them while testing.
export const W = 1280, H = 720;

// Orb + launch
export const THRUST_SPEED = 1.2;      // lower = easier to launch
export const ORB_MEMORY_MS = 2000;    // how long the orb stays "charged" after hands drop
export const LAUNCH_COOLDOWN_MS = 600;
export const HIT_DAMAGE = 10;

// Shield
export const SHIELD_AFTER = 3;        // same spell this many times in a row = shield
export const SHIELD_MS = 3000;

// Wiggle
export const WIGGLE_AMPLITUDE = 10;   // pixels the hips must swing to count
export const WIGGLE_REVERSALS = 2;    // direction changes needed within 1 second
export const WIGGLE_COOLDOWN_MS = 1200;
export const WIGGLE_HOMING = 1.5;     // 0 = flies straight from your hands, higher = steers toward the cat

// Counterattack
export const ATTACK_DELAY_MS = [6000, 9000];
export const TELEGRAPH_MS = 1200;
export const FIREBALL_SPEED = 700;
export const DUCK_RATIO = 0.75;
export const SIDESTEP_PX = 150;

// Dance + combo
export const DANCE_ENERGY = 0.6;
export const DANCE_HOLD_MS = 1500;
export const DANCE_COOLDOWN_MS = 6000;
export const DISTRACT_MS = 4000;
export const COMBO_WINDOW_MS = 8000;
export const COMBO_DAMAGE = 30;
export const COMBO_HOMING = 3;

// Cat movement
export const CAT_SPEED = 260;               // pixels per second
export const CAT_RING = [300, 500];         // how far from you the cat picks its next spot
export const CAT_RETARGET_MS = 2500;        // picks a new spot at least this often
export const CAT_FOLLOWS_DISCO = true;      // cat runs to the disco ball when distracted

// Disco ball position (left side of the screen)
export const DISCO_X = 260;
export const DISCO_Y = 150;

// Clap
export const CLAP_CLOSE = 0.6;        // hands must end closer than this x shoulder width
export const CLAP_OPEN = 1.3;         // ...having been wider than this x shoulder width
export const CLAP_WINDOW_MS = 250;    // ...within this time
export const CLAP_COOLDOWN_MS = 800;
export const CLAP_RADIUS = 450;       // how far the shockwave reaches
export const CLAP_RING_SPEED = 1400;
export const CLAP_DAMAGE = 15;

// Jump
export const JUMP_RISE_PX = 55;       // hips must rise this much...
export const JUMP_WINDOW_MS = 350;    // ...within this time
export const JUMP_COOLDOWN_MS = 1500;
export const JUMP_DAMAGE = 15;
export const JUMP_HOMING = 2.5;

// Windmill (boomerang)
export const WINDMILL_SWEEP = 5.0;        // radians an arm must sweep (6.28 = full circle)
export const WINDMILL_WINDOW_MS = 1500;
export const WINDMILL_MIN_RADIUS = 90;    // arm must be reasonably extended
export const WINDMILL_COOLDOWN_MS = 3000;
export const BOOMERANG_SPEED = 900;
export const BOOMERANG_RANGE = 650;
export const BOOMERANG_DAMAGE = 10;

// Cross-arm block
export const BLOCK_CROSS = 0.1;       // wrists must pass the body centre by this x shoulder width
export const BLOCK_HOLD_MS = 250;     // hold the pose this long
export const BLOCK_GRACE_MS = 400;    // block stays up this long after the pose
