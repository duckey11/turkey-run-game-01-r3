// Dinner at Six: A Turkey's Great Escape. Game loop, states, collisions,
// scoring and the dinner clock. One file, one job: orchestration.
import {
  DINNER_SECONDS,
  GOAL_M,
  GROUND_Y,
  H,
  TUNING,
  TURKEY_X,
  W,
} from './config.js';
import { makeRng } from './random.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { applyShot } from './shots.js';

const BEST_KEY = 'dinnerAtSix.best';

export class Game {
  constructor(canvas, seed = 20261128) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed;
    this.rng = makeRng(seed);
    this.input = new Input(canvas);
    this.sfx = new SoundFX();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(this.rng);
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.score = 0;
    this.bonus = 0;
    this.cornCount = 0;
    this.nearMissCount = 0;
    this.elapsed = 0;
    this.timeLeft = DINNER_SECONDS;
    this.bellRung = false;
    this.overtime = false;
    this.cornerT = 0;
    this.bellBannerT = 0;
    this.toasts = [];
    this.hidePrompt = false;
    this.time = 0;
    this.stats = { time: 0, score: 0, corn: 0, nearMiss: 0 };
    this.best = this.loadBest();
    this.raf = 0;
    this.lastNow = 0;

    this.input.onKey = (code) => this.handleKey(code);
    this.debug = {
      warpTo: (m) => {
        this.world.distance = Math.min(GOAL_M - 2, Math.max(0, m));
        this.world.obstacles = [];
        this.world.corns = [];
        this.world.pie = null;
      },
      forceFarmer: (state, suspicion = 80) => {
        this.farmer.state = state;
        this.farmer.suspicion = suspicion;
      },
    };
  }

  loadBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (raw) {
        const b = JSON.parse(raw);
        return { distance: b.distance || 0, time: b.time || null };
      }
    } catch { /* private mode or no storage: bests just don't persist */ }
    return { distance: 0, time: null };
  }

  saveBest() {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(this.best));
    } catch { /* ignore */ }
  }

  // Gus's current speed in m/s. Zero while hidden: the world stops, the
  // farmer loses him, and the dinner clock keeps ticking.
  currentSpeedMs() {
    if (this.turkey.hidden) return 0;
    if (this.turkey.dashing) return TUNING.dashSpeed;
    const warmup = Math.min(TUNING.warmupMax, this.world.distance * TUNING.warmupPerM);
    return TUNING.baseSpeed + warmup + TUNING.stageSpeedBonus[this.world.stageIndex()];
  }

  // Extra farmer speed once the bell has rung / the clock has run out.
  farmerBonusMs() {
    let b = 0;
    if (this.bellRung) b += TUNING.bellSpeedBonus;
    if (this.overtime) b += TUNING.overtimeSpeedBonus;
    return b;
  }

  toast(text, color = '#ffffff') {
    this.toasts.push({ text, color, t: 2.6 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  start() {
    this.rng = makeRng(this.seed + Math.floor(Math.random() * 1e9) % 100000);
    this.turkey.reset();
    this.farmer.reset();
    this.world.reset();
    this.score = 0;
    this.bonus = 0;
    this.cornCount = 0;
    this.nearMissCount = 0;
    this.elapsed = 0;
    this.timeLeft = DINNER_SECONDS;
    this.bellRung = false;
    this.overtime = false;
    this.cornerT = 0;
    this.bellBannerT = 0;
    this.toasts = [];
    this.state = 'playing';
    this.sfx.ensure();
    this.sfx.gobble();
    this.setStatus('Running! Dinner is at 6:00 PM. Reach the forest gate, 1000 metres away.');
  }

  handleKey(code) {
    this.sfx.ensure();
    if (code === 'Enter') {
      if (this.state === 'title' || this.state === 'caught' || this.state === 'escaped') {
        this.start();
      }
      return;
    }
    if (code === 'KeyM') {
      const muted = this.sfx.toggleMute();
      this.toast(muted ? 'Sound off' : 'Sound on');
      return;
    }
    if (code === 'KeyP') {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.setStatus('Paused.');
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.setStatus('Running!');
      }
      return;
    }
    if (code === 'KeyR') {
      if (this.state !== 'title') this.start();
    }
  }

  setStatus(msg) {
    const el = document.getElementById('status');
    if (el) el.textContent = msg;
  }

  update(dt) {
    this.time += dt;
    for (const toast of this.toasts) toast.t -= dt;
    this.toasts = this.toasts.filter((t) => t.t > 0);
    if (this.bellBannerT > 0) this.bellBannerT -= dt;
    if (this.cornerT > 0) this.cornerT -= dt;

    if (this.state !== 'playing') return;

    // Dinner clock.
    this.elapsed += dt;
    this.timeLeft = DINNER_SECONDS - this.elapsed;
    if (!this.bellRung && this.timeLeft <= 30) {
      this.bellRung = true;
      this.bellBannerT = 3;
      this.sfx.bell();
      this.toast("Dinner's almost ready!", '#ffd23e');
      this.setStatus("The dinner bell rang. The farmer is faster now.");
    }
    if (this.timeLeft <= 0 && !this.overtime) {
      this.overtime = true;
      this.toast('Dinner time! The farmer is MUCH faster now!', '#ff6b5e');
    }

    // Player actions.
    const t = this.turkey;
    if (this.input.jumpPressed) {
      if (t.hidden) t.unhide();
      t.jump(this.sfx);
    }
    if (this.input.dashPressed) {
      if (t.hidden) t.unhide();
      t.dash(this.sfx);
    }

    // Hiding: hold DOWN near a haystack, barrel stack or table.
    const spot = this.world.nearbyHideSpot(TURKEY_X);
    this.hidePrompt = !!spot && !t.hidden && t.onGround;
    if (!t.hidden && spot && this.input.hideHeld && t.onGround) {
      t.hide(spot);
      this.sfx.gobble();
      this.toast('Hidden! The farmer lost your trail.', '#7fb069');
    }
    if (t.hidden) {
      // Gus crouches behind the spot; the spot scrolls with him, frozen,
      // because the world only moves while he runs.
      if (t.hideSpot) t.x = t.hideSpot.x + t.hideSpot.w / 2;
      // The farmer may find him if he saw exactly where Gus ducked.
      if (this.farmer.state === 'SEARCH' && this.farmer.searchT > 1.2 && this.farmer.searchFinds) {
        this.onCaughtByFarmer(true);
      }
    } else {
      t.x = TURKEY_X;
    }

    // Slow motion: one frame of dt at 0.35x while cornered.
    const effDt = this.cornerT > 0 ? dt * 0.35 : dt;

    this.world.update(effDt, this);
    t.update(effDt, this.currentSpeedMs());
    // The farmer freezes during the CORNER warning: a fair beat to escape.
    if (this.cornerT <= 0) this.farmer.update(effDt, this);

    this.checkCollisions();
    this.checkCorner();

    // Score is distance plus bonuses.
    this.score = Math.floor(this.world.distance * 10) + this.bonus;

    // The forest gate.
    if (this.world.distance >= GOAL_M) this.onEscaped();

    this.input.consume();
  }

  checkCorner() {
    if (this.cornerT > 0 || this.turkey.hidden || this.turkey.dead) return;
    if (this.farmer.gap > 120) return;
    if (this.farmer.state !== 'CHASE') return;
    for (const o of this.world.obstacles) {
      if (o.x > TURKEY_X + 30 && o.x < TURKEY_X + 170) {
        this.cornerT = 0.9;
        this.sfx.whoosh();
        return;
      }
    }
  }

  checkCollisions() {
    const t = this.turkey;
    if (t.dead) return;
    const tb = t.bounds();

    // Corn: peck on touch, only near the ground and never while hidden.
    for (const c of this.world.corns) {
      if (c.taken) continue;
      if (Math.abs(c.x - t.x) < 42 && t.y > GROUND_Y - 70 && !t.hidden) {
        c.taken = true;
        this.cornCount += 1;
        this.bonus += TUNING.cornScore;
        t.peckCorn(this.sfx);
        this.toast(`+${TUNING.cornScore} corn!`, '#ffd23e');
      }
    }

    // Chef hat: once per run.
    const hat = this.world.hat;
    if (hat && !hat.taken && Math.abs(hat.x - t.x) < 46 && t.y > GROUND_Y - 70) {
      hat.taken = true;
      t.chefHat = true;
      this.bonus += 150;
      this.farmer.chefPause(TUNING.chefPauseSeconds);
      this.toast('Wait... are you the chef?', '#ffffff');
      this.sfx.gobble();
    }

    // Obstacles.
    for (const o of this.world.obstacles) {
      const hb = this.world.hitbox(o);
      // Near-miss tracking while the obstacle overlaps Gus horizontally.
      if (!o.passed && o.x + o.w < t.x - 26) {
        o.passed = true;
        if (o.minClearance !== undefined && o.minClearance < TUNING.nearMissClearance && !t.hidden) {
          this.nearMissCount += 1;
          this.bonus += TUNING.nearMissScore;
          this.toast(`NEAR MISS +${TUNING.nearMissScore}!`, '#ffd23e');
        }
      }
      if (hb && !t.hidden) {
        const overlapX = tb.x < hb.x + hb.w && tb.x + tb.w > hb.x;
        const overlapY = tb.y < hb.y + hb.h && tb.y + tb.h > hb.y;
        if (overlapX && overlapY) {
          if (t.invuln <= 0) this.onHitObstacle(o);
        } else if (overlapX && !t.onGround) {
          // Feet above the obstacle top: measure the clearance.
          const clearance = hb.y - t.y;
          if (clearance > 0) {
            o.minClearance = o.minClearance === undefined ? clearance : Math.min(o.minClearance, clearance);
          }
        }
      }
    }

    // The farmer's hands.
    if (
      this.farmer.state === 'CHASE' &&
      !t.hidden &&
      t.invuln <= 0 &&
      this.farmer.gap < TUNING.catchGap
    ) {
      this.onCaughtByFarmer(false);
    }
  }

  onHitObstacle(o) {
    const t = this.turkey;
    if (!t.takeHit()) return;
    this.sfx.thud();
    // The farmer closes in on a stumble.
    this.farmer.x = Math.min(TURKEY_X - 60, this.farmer.x + TUNING.hitFarmerCloseBy);
    this.farmer.suspicion = Math.min(100, this.farmer.suspicion + 25);
    if (t.dead) {
      this.onCaught();
    } else {
      this.toast('OUCH! -1 life', '#ff6b5e');
      this.setStatus(`Ouch! ${t.lives} ${t.lives === 1 ? 'life' : 'lives'} left.`);
    }
  }

  onCaughtByFarmer(foundHiding) {
    const t = this.turkey;
    if (!t.takeHit()) return;
    this.sfx.caught();
    if (t.dead) {
      this.onCaught();
      return;
    }
    // Thrown a few metres back; the farmer goes back to searching.
    this.world.distance = Math.max(0, this.world.distance - 15);
    this.world.obstacles = this.world.obstacles.filter((o) => o.x > 200);
    t.unhide();
    t.x = TURKEY_X;
    this.farmer.x = 60;
    this.farmer.loseTrack();
    this.toast(foundHiding ? 'Found hiding! -1 life, back 15 m' : 'Caught! -1 life, back 15 m', '#ff6b5e');
    this.setStatus('Caught! Gus scrambles back 15 metres.');
  }

  onCaught() {
    this.state = 'caught';
    this.sfx.caught();
    if (this.world.distance > this.best.distance) {
      this.best.distance = Math.floor(this.world.distance);
      this.saveBest();
    }
    this.setStatus(`Caught! Tomorrow's menu: you. Distance ${Math.floor(this.world.distance)} metres. Press Enter to run again.`);
  }

  onEscaped() {
    this.state = 'escaped';
    if (this.timeLeft > 0) this.bonus += Math.floor(this.timeLeft) * 20;
    this.score = Math.floor(this.world.distance * 10) + this.bonus;
    this.stats = {
      time: this.elapsed,
      score: this.score,
      corn: this.cornCount,
      nearMiss: this.nearMissCount,
    };
    if (!this.best.time || this.elapsed < this.best.time) {
      this.best.time = this.elapsed;
    }
    if (this.world.distance > this.best.distance) this.best.distance = Math.floor(this.world.distance);
    this.saveBest();
    this.sfx.fanfare();
    this.sfx.gobble();
    this.setStatus(`Escaped in ${this.elapsed.toFixed(1)} seconds! Press Enter to run again.`);
  }

  render() {
    drawScene(this.ctx, this);
    drawHud(this.ctx, this);
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastNow) / 1000));
    this.lastNow = now;
    try {
      if (this.state !== 'paused') this.update(dt);
      else this.time += dt; // keep title-pulse animations alive while paused
      this.render();
    } catch (err) {
      // One bad frame must never freeze the whole game.
      console.error('game frame error:', err);
    }
    this.input.consume();
    this.raf = requestAnimationFrame((n) => this.loop(n));
  }

  run() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      applyShot(this, shot, Number(params.get('seed') || 7));
      this.render();
      return;
    }
    this.lastNow = performance.now();
    this.raf = requestAnimationFrame((n) => this.loop(n));
  }
}

function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}

const canvas = document.getElementById('game');
fitCanvas(canvas);
window.addEventListener('resize', () => fitCanvas(canvas));

const game = new Game(canvas);
window.__game = game;
game.run();
