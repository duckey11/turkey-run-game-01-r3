// Dinner at Six: A Turkey's Great Escape
// Tuning constants and stage definitions. One source of truth for every
// number the game balances on: speed, jump, dinner clock, stages.
export const W = 1280;
export const H = 800;
export const GROUND_Y = 640;
export const GOAL_M = 1000;
export const DINNER_SECONDS = 90;
export const BELL_AT_SECONDS_LEFT = 30;
export const PX_PER_M = 24;
export const TURKEY_X = 300;

export const TUNING = {
  baseSpeed: 6.5, // m/s, Gus's steady run
  warmupPerM: 0.002, // m/s gained per metre travelled, caps below
  warmupMax: 2.2,
  stageSpeedBonus: [0, 0.4, 0.9], // farmyard, barn, kitchen
  gravity: 2600, // px/s^2
  jumpV: 1000, // px/s, clears a 70px fence with room to spare
  dashSpeed: 15.5, // m/s while dashing
  dashTime: 0.55, // seconds of dash
  dashCooldown: 0.25,
  featherMax: 3,
  lives: 3,
  invulnTime: 1.6, // seconds after taking a hit
  cornScore: 50,
  nearMissScore: 25,
  nearMissClearance: 26, // px of clearance that still counts as a near miss
  pieSlipSeconds: 3, // farmer down after slipping on a pie
  chefPauseSeconds: 2.5, // farmer frozen by the chef hat
  catchGap: 46, // px: farmer this close to Gus = caught
  chaseCloseSpeed: 1.2, // m/s faster than Gus while in CHASE
  bellSpeedBonus: 0.5, // m/s extra once the bell rings (30s left)
  overtimeSpeedBonus: 1.0, // m/s extra once the dinner clock hits zero
  hideResetSuspicion: 18,
  hitFarmerCloseBy: 80, // px the farmer closes in when Gus hits an obstacle
};

// Stages are distance bands. Each one changes the palette, the props and
// which obstacles the spawner may pick, so the run visibly hardens.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'FARMYARD',
    from: 0,
    to: 300,
    skyTop: '#ffe9a8',
    skyBottom: '#ffb347',
    sun: '#fff3c4',
    ground: '#9c6b33',
    groundDark: '#7d5222',
    grass: '#7fb069',
    accent: '#e07a2f',
    dark: false,
    spawn: ['fence', 'haystack', 'corn', 'fence', 'haystack', 'corn', 'pie'],
  },
  {
    id: 'barn',
    name: 'THE BARN',
    from: 300,
    to: 650,
    skyTop: '#3a2f4a',
    skyBottom: '#8a5a3b',
    sun: '#ffd9a0',
    ground: '#6b4a2a',
    groundDark: '#4e3319',
    grass: '#5d7a4a',
    accent: '#c94f2e',
    dark: true,
    spawn: ['barrel', 'pitchfork', 'haystack', 'barrel', 'corn', 'pitchfork', 'pie'],
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    from: 650,
    to: 1000,
    skyTop: '#2b1a2e',
    skyBottom: '#a03d1e',
    sun: '#ff9a3c',
    ground: '#7a3b22',
    groundDark: '#572717',
    grass: '#8a6a4a',
    accent: '#ff5a2a',
    dark: true,
    spawn: ['heat', 'knife-swing', 'knife-fall', 'tile', 'table', 'corn', 'heat', 'pie'],
  },
];

export function stageOf(distanceM) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distanceM < STAGES[i].to) return i;
  }
  return STAGES.length - 1;
}

export function stageName(distanceM) {
  return STAGES[stageOf(distanceM)].name;
}
