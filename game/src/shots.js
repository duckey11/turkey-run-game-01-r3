// Deterministic screenshot states. Each shot builds a fixed game state from
// a seed, so the four screenshots are reproducible frame for frame. The
// page is opened with ?shot=<name>&seed=<n>; main.js renders one frame.
import { DINNER_SECONDS, GROUND_Y } from './config.js';
import { makeRng } from './random.js';

function basePlaying(game, seed, distance, score, lives, feathers, timeLeft) {
  game.rng = makeRng(seed);
  game.world.rng = game.rng;
  game.world.reset();
  game.world.distance = distance;
  game.turkey.reset();
  game.turkey.lives = lives;
  game.turkey.feathers = feathers;
  game.farmer.reset();
  game.elapsed = DINNER_SECONDS - timeLeft;
  game.timeLeft = timeLeft;
  game.bellRung = timeLeft <= 30;
  game.overtime = timeLeft <= 0;
  game.score = score;
  game.bonus = 0;
  game.state = 'playing';
  game.time = 2.4;
}

export function applyShot(game, name, seed = 7) {
  switch (name) {
    case 'title': {
      game.state = 'title';
      game.best = { distance: 742, time: null };
      game.time = 1.2;
      game.world.reset();
      game.world.distance = 0;
      // A calm farmyard behind the title, with Gus front and centre.
      game.turkey.reset();
      game.turkey.x = 400;
      game.turkey.y = GROUND_Y;
      game.farmer.reset();
      game.farmer.x = 1020;
      game.farmer.state = 'PATROL';
      game.farmer.suspicion = 30;
      break;
    }
    case 'farmyard-chase': {
      basePlaying(game, seed, 142, 1470, 3, 2, 71);
      game.farmer.state = 'CHASE';
      game.farmer.suspicion = 84;
      game.farmer.x = 150;
      game.turkey.y = GROUND_Y;
      game.world.obstacles = [
        { kind: 'fence', x: 560, w: 46, h: 66, hide: false, passed: false },
        { kind: 'haystack', x: 880, w: 96, h: 82, hide: true, passed: false },
        { kind: 'fence', x: 1120, w: 46, h: 66, hide: false, passed: false },
      ];
      game.world.corns = [
        { x: 700, y: GROUND_Y - 16, taken: false, bob: 1 },
        { x: 752, y: GROUND_Y - 16, taken: false, bob: 3 },
        { x: 804, y: GROUND_Y - 16, taken: false, bob: 5 },
      ];
      game.world.decor = [
        { worldM: 130, kind: 'post', seed: 0.2 },
        { worldM: 138, kind: 'tuft', seed: 0.5 },
        { worldM: 150, kind: 'cloud', seed: 0.3 },
        { worldM: 155, kind: 'tuft', seed: 0.8 },
      ];
      break;
    }
    case 'kitchen-oven': {
      basePlaying(game, seed, 812, 8340, 2, 1, 22);
      game.farmer.state = 'SUSPICIOUS';
      game.farmer.suspicion = 62;
      game.farmer.x = 120;
      game.turkey.y = GROUND_Y - 40; // mid-jump over the hot tile
      game.turkey.vy = -220;
      game.turkey.onGround = false;
      game.bellBannerT = 0;
      game.world.obstacles = [
        { kind: 'heat', x: 520, w: 110, h: 96, hide: false, phase: 0.25, passed: false },
        { kind: 'tile', x: 700, w: 96, h: 12, hide: false, passed: false },
        { kind: 'knife-swing', x: 920, w: 40, h: 300, hide: false, angle: 0.55, pivotY: 60, len: 300, seed: 0.4, passed: false },
        { kind: 'knife-fall', x: 1080, w: 34, h: 78, hide: false, phase: 'telegraph', teleT: 0.6, knifeY: -40, passed: false },
        { kind: 'table', x: 1090, w: 170, h: 112, hide: true, passed: false },
      ];
      game.world.corns = [{ x: 640, y: GROUND_Y - 16, taken: false, bob: 2 }];
      game.world.decor = [
        { worldM: 800, kind: 'cloud', seed: 0.6 },
        { worldM: 810, kind: 'tuft', seed: 0.1 },
      ];
      break;
    }
    case 'escaped': {
      game.state = 'escaped';
      game.world.reset();
      game.world.distance = 1000;
      game.turkey.reset();
      game.turkey.chefHat = true;
      game.turkey.x = 640;
      game.turkey.y = GROUND_Y;
      game.stats = { time: 74.3, score: 12840, corn: 12, nearMiss: 5 };
      game.score = 12840;
      game.best = { distance: 1000, time: 74.3 };
      game.elapsed = 74.3;
      game.timeLeft = 15.7;
      game.time = 1.0;
      break;
    }
    default: {
      game.state = 'title';
      break;
    }
  }
}
