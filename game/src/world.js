// The world: distance, stages, obstacle spawning, pickups, background
// props and the two comic beats (the pie slip, the chef hat). Everything
// ahead of Gus is generated from a seeded RNG, so a run is reproducible.
import { GROUND_Y, PX_PER_M, STAGES, TUNING, stageOf } from './config.js';
import { chance, pick, randRange } from './random.js';

const OBSTACLE_DEFS = {
  fence: { w: 46, h: 66, hide: false, kind: 'fence' },
  haystack: { w: 96, h: 82, hide: true, kind: 'haystack' },
  barrel: { w: 56, h: 56, hide: false, kind: 'barrel', roll: 2.6 },
  'barrel-stack': { w: 84, h: 96, hide: true, kind: 'barrel-stack' },
  pitchfork: { w: 30, h: 98, hide: false, kind: 'pitchfork' },
  'knife-fall': { w: 34, h: 0, hide: false, kind: 'knife-fall' },
  heat: { w: 110, h: 0, hide: false, kind: 'heat' },
  tile: { w: 96, h: 12, hide: false, kind: 'tile' },
  table: { w: 170, h: 112, hide: true, kind: 'table' },
  'knife-swing': { w: 40, h: 0, hide: false, kind: 'knife-swing' },
};

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.distance = 0; // metres travelled
    this.obstacles = [];
    this.corns = [];
    this.decor = [];
    this.nextSpawnAt = 1350; // screen px where the next obstacle appears
    this.nextDecorAt = 0; // metres
    this.pieUsed = [false, false, false];
    this.pie = null; // the one pie currently on the ground
    this.hat = null; // the one chef hat in the whole run
    this.hatSpawned = false;
    this.hatTaken = false;
    this.time = 0;
    this.spawnedCount = 0;
  }

  stageIndex() {
    return stageOf(this.distance);
  }

  stage() {
    return STAGES[this.stageIndex()];
  }

  // Screen x of a world point is implicit: obstacles store screen x and
  // scroll left with the run speed.
  update(dt, game) {
    this.time += dt;
    const speedMs = game.currentSpeedMs();
    const pxPerSec = speedMs * PX_PER_M;

    this.distance += speedMs * dt;

    // Spawn ahead so there is always something to react to.
    const rightMost = this.obstacles.reduce((m, o) => Math.max(m, o.x), 0);
    if (rightMost < 1180) this.spawnObstacle(game);

    // The chef hat appears once, early in the kitchen.
    if (!this.hatSpawned && this.distance >= 690) {
      this.hatSpawned = true;
      this.hat = { x: 1400, y: GROUND_Y - 16, taken: false };
    }

    // Move everything left.
    for (const o of this.obstacles) {
      o.x -= pxPerSec * dt;
      if (o.kind === 'barrel') o.x -= OBSTACLE_DEFS.barrel.roll * PX_PER_M * dt;
      if (o.kind === 'knife-fall') this.updateFallingKnife(o, dt, game);
      if (o.kind === 'heat') o.phase = (o.phase + dt) % 1.7;
      if (o.kind === 'knife-swing') o.angle = Math.sin(this.time * 1.5 + o.seed) * 0.95;
    }
    for (const c of this.corns) c.x -= pxPerSec * dt;
    if (this.pie) this.pie.x -= pxPerSec * dt;
    if (this.hat) this.hat.x -= pxPerSec * dt;

    // Cull what scrolled off the left edge.
    this.obstacles = this.obstacles.filter((o) => o.x > -260);
    this.corns = this.corns.filter((c) => c.x > -60 && !c.taken);
    if (this.pie && (this.pie.x < -80 || this.pie.slipped)) this.pie = null;
    if (this.hat && (this.hat.x < -80 || this.hat.taken)) this.hat = null;

    // Background props: one every ~18-30 m, deterministic from the RNG.
    while (this.nextDecorAt < this.distance + 60) {
      const d = this.nextDecorAt;
      const kind = pick(this.rng, ['post', 'tuft', 'tuft', 'cloud', 'mushroom']);
      this.decor.push({ worldM: d, kind, seed: this.rng() });
      this.nextDecorAt += randRange(this.rng, 16, 30);
    }
    this.decor = this.decor.filter((p) => p.worldM > this.distance - 12);

    // The pie trips the farmer, once per stage.
    if (this.pie && !this.pie.slipped && game.farmer.x + 20 >= this.pie.x && game.farmer.state !== 'SLIP') {
      this.pie.slipped = true;
      game.farmer.slip(TUNING.pieSlipSeconds, game.sfx);
      game.toast('The farmer slipped on a pie!', '#ffd23e');
      game.score += 100;
    }
  }

  updateFallingKnife(o, dt, game) {
    if (o.phase === 'telegraph') {
      o.teleT -= dt;
      if (o.teleT <= 0) {
        o.phase = 'falling';
        o.knifeY = -40;
        if (game.sfx) game.sfx.whoosh();
      }
    } else if (o.phase === 'falling') {
      o.knifeY += 2600 * dt;
      if (o.knifeY >= GROUND_Y - 78) {
        o.knifeY = GROUND_Y - 78;
        o.phase = 'stuck';
        o.stuckT = 4;
      }
    } else if (o.phase === 'stuck') {
      o.stuckT -= dt;
    }
  }

  spawnObstacle(game) {
    const stage = this.stage();
    const si = this.stageIndex();
    let kind = pick(this.rng, stage.spawn);

    // One pie per stage, no more.
    if (kind === 'pie') {
      if (this.pieUsed[si]) kind = 'fence';
      else {
        this.pieUsed[si] = true;
        this.pie = { x: 1400, y: GROUND_Y - 8, slipped: false };
        this.nextSpawnAt = 1400;
        return;
      }
    }

    // The barn gets a static barrel stack to hide behind; the kitchen gets
    // its swinging knives hung from the ceiling.
    if (kind === 'haystack' && si === 1 && chance(this.rng, 0.4)) kind = 'barrel-stack';

    // Corn is a pickup, not an obstacle: spawn a cluster and nothing else.
    if (kind === 'corn') {
      const n = 2 + Math.floor(this.rng() * 3);
      for (let i = 0; i < n; i++) {
        this.corns.push({ x: 1400 + i * 52, y: GROUND_Y - 16, taken: false, bob: this.rng() * 6 });
      }
      return;
    }

    const def = OBSTACLE_DEFS[kind];
    const o = {
      kind,
      x: 1400,
      w: def.w,
      h: def.h,
      hide: def.hide,
      roll: def.roll || 0,
      passed: false, // for near-miss scoring once Gus clears it
      seed: this.rng(),
    };
    if (kind === 'knife-fall') {
      o.phase = 'telegraph';
      o.teleT = 0.85;
      o.knifeY = -40;
      o.h = 78;
    }
    if (kind === 'heat') {
      o.phase = this.rng() * 1.7;
      o.h = 96;
    }
    if (kind === 'knife-swing') {
      o.angle = 0;
      o.pivotY = 60;
      o.len = 300;
      o.h = 300;
    }
    this.obstacles.push(o);
    this.spawnedCount += 1;

    // Corn between obstacles: the fuel for dashes.
    if (chance(this.rng, 0.45)) {
      const n = 2 + Math.floor(this.rng() * 3);
      for (let i = 0; i < n; i++) {
        this.corns.push({ x: 1420 + i * 52, y: GROUND_Y - 16, taken: false, bob: this.rng() * 6 });
      }
    }
  }

  // Hide spots close enough for Gus to duck behind right now.
  nearbyHideSpot(turkeyX) {
    for (const o of this.obstacles) {
      if (!o.hide) continue;
      if (Math.abs(o.x + o.w / 2 - turkeyX) < o.w / 2 + 70) return o;
    }
    return null;
  }

  // Collision box for an obstacle at the current moment. Heat waves and
  // swinging knives are only dangerous in part of their cycle.
  hitbox(o) {
    if (o.kind === 'heat') {
      const up = o.phase < 0.7; // flames up for the first 0.7s of the cycle
      return up ? { x: o.x + 8, y: GROUND_Y - 96, w: o.w - 16, h: 96 } : null;
    }
    if (o.kind === 'knife-swing') {
      const tipX = o.x + Math.sin(o.angle) * o.len;
      const tipY = o.pivotY + Math.cos(o.angle) * o.len;
      return { x: tipX - 22, y: tipY - 70, w: 44, h: 78 };
    }
    if (o.kind === 'knife-fall') {
      if (o.phase === 'stuck') return { x: o.x - 6, y: GROUND_Y - 78, w: 34, h: 78 };
      return null;
    }
    return { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
  }
}
