// IAT 806 · Lab 10 · personalities.js
// ------------------------------------------------------------
// Each personality decides how its creature chases and what
// colour it has. The Creature class does not need to know which
// personality it is using.
// ------------------------------------------------------------

class Personality {
  constructor(color, fleeSpeed) {
    this.color = color;
    this.fleeSpeed = fleeSpeed;
  }

  chase(creature, target) {}

  flee(creature, target) {
    let angle = atan2(creature.y - target.y, creature.x - target.x);
    creature.x += cos(angle) * this.fleeSpeed;
    creature.y += sin(angle) * this.fleeSpeed;
  }
}

class Brave extends Personality {
  constructor() {
    super([255, 200, 0], 2);
  }

  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.05);
    creature.y = lerp(creature.y, target.y, 0.05);
  }
}

class Timid extends Personality {
  constructor() {
    super([140, 190, 255], 5);
  }

  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.015);
    creature.y = lerp(creature.y, target.y, 0.015);
  }
}

//New personality
// Orbiter creatures circle around the target and try to keep a comfortable distance instead of moving directly into it.
class Orbiter extends Personality {
  constructor() {
    super([220, 130, 255], 3);
    this.orbitAngle = random(TWO_PI);
    this.orbitRadius = 65;
  }

  chase(creature, target) {
    this.orbitAngle += 0.035;

    let desiredX = target.x + cos(this.orbitAngle) * this.orbitRadius;
    let desiredY = target.y + sin(this.orbitAngle) * this.orbitRadius;

    creature.x = lerp(creature.x, desiredX, 0.045);
    creature.y = lerp(creature.y, desiredY, 0.045);
  }
}

function randomPersonality() {
  return random([new Brave(), new Timid(), new Orbiter()]);
}
