// The farmer: one AI with five visible states. His state is always drawn
// above his head (? / ! / Zzz) plus a suspicion meter, so the player can
// read him at a glance. He starts CHASE the moment a run begins.
import { GROUND_Y, TUNING, TURKEY_X } from './config.js';

export const FARMER_STATES = ['PATROL', 'SUSPICIOUS', 'CHASE', 'SEARCH', 'SLIP'];

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 70; // screen px, starts just inside the left edge
    this.y = GROUND_Y;
    this.state = 'CHASE'; // the hook: he is already after Gus at second one
    this.suspicion = 82;
    this.stateT = 0;
    this.searchX = TURKEY_X;
    this.searchT = 0;
    this.searchFinds = false;
    this.slipT = 0;
    this.chefPauseT = 0;
    this.walkPhase = 0;
    this.stepTimer = 0;
    this.patrolDir = 1;
    this.patrolMin = 60;
    this.patrolMax = 260;
    this.lastSeenX = TURKEY_X;
  }

  get gap() {
    return TURKEY_X - this.x;
  }

  get speedMs() {
    // m/s in world terms; converted to px by the game.
    switch (this.state) {
      case 'PATROL': return 2.2;
      case 'SUSPICIOUS': return 4.6;
      case 'CHASE': return 0; // set by game: turkey speed + chase bonus
      case 'SEARCH': return 3.4;
      default: return 0;
    }
  }

  slip(seconds, sfx) {
    if (this.slipT > 0) return;
    this.slipT = seconds;
    this.state = 'SLIP';
    this.suspicion = 15;
    if (sfx) sfx.slip();
  }

  chefPause(seconds) {
    this.chefPauseT = seconds;
  }

  loseTrack() {
    // Called when Gus hides: the farmer storms to the last place he saw him.
    // If the farmer was close enough to see exactly where Gus ducked, the
    // search finds him; otherwise he rummages the wrong spot and gives up.
    this.searchFinds = this.gap < 120;
    this.searchX = this.lastSeenX;
    this.searchT = 0;
    this.state = 'SEARCH';
    this.suspicion = 45;
  }

  update(dt, game) {
    const turkey = game.turkey;
    const turkeySpeed = game.currentSpeedMs();
    this.stateT += dt;

    if (this.slipT > 0) {
      this.slipT -= dt;
      if (this.slipT <= 0) {
        this.state = 'SUSPICIOUS';
        this.suspicion = 40;
        this.stateT = 0;
      }
      return;
    }
    if (this.chefPauseT > 0) {
      this.chefPauseT -= dt;
      return;
    }

    const gap = this.gap;
    const pxPerM = 24;

    // Suspicion: rises when Gus is visible and close or loud, falls when
    // he is far away or hidden.
    if (!turkey.hidden && !turkey.dead) {
      if (gap < 380) this.suspicion += dt * 26;
      else if (gap < 560) this.suspicion += dt * 8;
      else this.suspicion -= dt * 10;
      if (turkey.dashing) this.suspicion += dt * 30;
      if (!turkey.onGround) this.suspicion += dt * 6;
      this.lastSeenX = TURKEY_X;
    } else {
      this.suspicion -= dt * 22;
    }
    this.suspicion = Math.max(0, Math.min(100, this.suspicion));

    switch (this.state) {
      case 'PATROL': {
        this.x += this.patrolDir * this.speedMs * pxPerM * dt;
        if (this.x > this.patrolMax) this.patrolDir = -1;
        if (this.x < this.patrolMin) this.patrolDir = 1;
        if (this.suspicion >= 35 && !turkey.hidden) {
          this.state = 'SUSPICIOUS';
          this.stateT = 0;
        }
        break;
      }
      case 'SUSPICIOUS': {
        // Closes in on the noise, not yet sprinting.
        this.x += this.speedMs * pxPerM * dt;
        if (this.suspicion >= 70) {
          this.state = 'CHASE';
          this.stateT = 0;
        } else if (this.suspicion < 25) {
          this.state = 'PATROL';
          this.stateT = 0;
        }
        break;
      }
      case 'CHASE': {
        // Faster than Gus's steady run: dash or hide, or he catches up.
        const chaseMs = turkeySpeed + TUNING.chaseCloseSpeed + game.farmerBonusMs();
        this.x += chaseMs * pxPerM * dt;
        if (turkey.hidden) {
          this.loseTrack();
        } else if (gap > 640) {
          this.state = 'SUSPICIOUS';
          this.suspicion = 55;
          this.stateT = 0;
        }
        break;
      }
      case 'SEARCH': {
        // Storm to the last seen spot, rummage, then give up.
        const target = this.searchX - 40;
        const dx = target - this.x;
        if (Math.abs(dx) > 12) {
          this.x += Math.sign(dx) * this.speedMs * pxPerM * dt;
        } else {
          this.searchT += dt;
          if (this.searchT > 2.2) {
            this.state = 'PATROL';
            this.suspicion = 12;
            this.stateT = 0;
            this.patrolMin = Math.max(40, this.x - 120);
            this.patrolMax = Math.min(420, this.x + 120);
          }
        }
        break;
      }
      default:
        break;
    }

    // Heavy boot steps, audible when he is close.
    const moving = this.state !== 'SLIP' && this.chefPauseT <= 0;
    if (moving) {
      this.walkPhase += dt * 9;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0 && gap < 520) {
        this.stepTimer = 0.42;
        if (game.sfx) game.sfx.step();
      }
    }
  }
}
