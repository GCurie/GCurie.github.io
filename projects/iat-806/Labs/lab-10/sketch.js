// IAT 806 · Lab 10
// ------------------------------------------------------------
// Creatures wander, chase their target, and flee when clicked.
// New behaviours for this version:
//   1. STATE: creatures become dizzy after escaping a scare.
//   2. PERSONALITY: some creatures orbit the target instead of
//      moving directly toward it.
// ------------------------------------------------------------

//adding a new state
const STATES = {
  wandering: "wandering",
  chasing: "chasing",
  fleeing: "fleeing",
  dizzy: "dizzy",
};

let creatures = [];
let enemy;

function setup() {
  let canvas = createCanvas(600, 400);
  canvas.parent("sketch-holder");

  enemy = new Ball();

  for (let i = 0; i < 20; i++) {
    creatures.push(
      new Creature(random(width), random(height), randomPersonality()),
    );
  }
}

function draw() {
  background(240);

  let target = { x: mouseX, y: mouseY };

  for (let c of creatures) {
    c.update(target);
    c.show(target);
  }
}

function mousePressed() {
  for (let c of creatures) {
    if (dist(c.x, c.y, mouseX, mouseY) < 150) {
      c.state = STATES.fleeing;
      c.dizzyTimer = 0;
    }
  }
}

class Creature {
  constructor(x, y, personality) {
    this.x = x;
    this.y = y;
    this.personality = personality;
    this.state = STATES.wandering;
    this.dizzyTimer = 0;
  }

  update(target) {
    let d = dist(this.x, this.y, target.x, target.y);

    switch (this.state) {
      case STATES.wandering:
        this.wander();
        if (d < 100) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.chasing:
        this.personality.chase(this, target);
        if (d > 150) {
          this.state = STATES.wandering;
        }
        break;

      case STATES.fleeing:
        this.personality.flee(this, target);
        //once a creature has escaped far enough, it gets dizzy instead of immediately returning to wandering.
        if (d > 200) {
          this.state = STATES.dizzy;
          this.dizzyTimer = 0;
        }
        break;

      case STATES.dizzy:
        this.x += random(-3, 3);
        this.y += random(-3, 3);
        this.dizzyTimer++;
        if (this.dizzyTimer > 75) {
          this.state = STATES.wandering;
        }
        break;
    }

    this.x = constrain(this.x, 15, width - 15);
    this.y = constrain(this.y, 15, height - 15);
  }

  wander() {
    this.x += random(-2, 2);
    this.y += random(-2, 2);
  }

  show(target) {
    stroke(0);
    strokeWeight(1);

    if (this.state === STATES.fleeing) {
      fill(255, 90, 90);
    } else if (this.state === STATES.dizzy) {
      //pink is for recovery
      fill(255, 150, 220);
    } else {
      fill(this.personality.color);
    }

    circle(this.x, this.y, 30);

    let angle = atan2(target.y - this.y, target.x - this.x);
    fill(255);
    circle(this.x + cos(angle) * 6, this.y + sin(angle) * 6, 12);
    fill(0);
    circle(this.x + cos(angle) * 8, this.y + sin(angle) * 8, 5);

    //special dizzy effect when the creature is in the dizzy state
    if (this.state === STATES.dizzy) {
      noFill();
      stroke(190, 70, 150);
      arc(this.x, this.y - 22, 15, 10, PI, TWO_PI);
      arc(this.x, this.y - 22, 15, 10, 0, PI);
    }
  }
}

class Ball {
  constructor() {
    this.x = width / 2;
    this.y = height / 2;
  }

  move() {
    this.x += random(-5, 5);
    this.y += random(-5, 5);
    this.x = constrain(this.x, 0, width);
    this.y = constrain(this.y, 0, height);
  }

  show() {
    noStroke();
    fill("red");
    circle(this.x, this.y, 25);
  }
}
