// Gus the turkey: the player. He runs on his own; the player steers with
// jump, dash and hide. Position is screen-fixed (TURKEY_X); the world
// scrolls past him, so his speed is really the world's scroll speed.
import { GROUND_Y, TUNING, TURKEY_X } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY_X;
    this.y = GROUND_Y; // feet position in px
    this.vy = 0;
    this.onGround = true;
    this.feathers = TUNING.featherMax;
    this.lives = TUNING.lives;
    this.invuln = 0;
    this.hidden = false;
    this.hideSpot = null;
    this.dashT = 0;
    this.dashCd = 0;
    this.peckT = 0;
    this.runPhase = 0;
    this.landT = 0; // time since landing, for the squash pose
    this.chefHat = false; // wearing the chef hat?
    this.dead = false;
  }

  get dashing() {
    return this.dashT > 0;
  }

  get width() {
    return 64;
  }

  get height() {
    return this.hidden ? 30 : 74;
  }

  // Body box used for collisions (feet-anchored).
  bounds() {
    return {
      x: this.x - 26,
      y: this.y - this.height,
      w: 52,
      h: this.height,
    };
  }

  jump(sfx) {
    if (!this.onGround || this.hidden || this.dead) return false;
    this.vy = -TUNING.jumpV;
    this.onGround = false;
    this.landT = 0;
    if (sfx) sfx.jump();
    return true;
  }

  dash(sfx) {
    if (this.feathers <= 0 || this.dashCd > 0 || this.hidden || this.dead) return false;
    this.feathers -= 1;
    this.dashT = TUNING.dashTime;
    this.dashCd = TUNING.dashTime + TUNING.dashCooldown;
    if (sfx) sfx.dash();
    return true;
  }

  hide(spot) {
    if (!this.onGround || this.dead) return false;
    this.hidden = true;
    this.hideSpot = spot;
    return true;
  }

  unhide() {
    this.hidden = false;
    this.hideSpot = null;
  }

  peckCorn(sfx) {
    this.peckT = 0.35;
    if (this.feathers < TUNING.featherMax) this.feathers += 1;
    if (sfx) sfx.peck();
  }

  takeHit() {
    if (this.invuln > 0 || this.dead) return false;
    this.lives -= 1;
    this.invuln = TUNING.invulnTime;
    if (this.lives <= 0) this.dead = true;
    return true;
  }

  update(dt, speedMs) {
    if (this.invuln > 0) this.invuln -= dt;
    if (this.dashT > 0) this.dashT -= dt;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.peckT > 0) this.peckT -= dt;
    if (this.landT > 0) this.landT -= dt;

    // Running legs animate with distance covered.
    this.runPhase += dt * (4 + speedMs * 1.6);

    if (!this.onGround) {
      this.vy += TUNING.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.landT = 0.18;
      }
    }
  }
}
