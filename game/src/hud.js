// The HUD: score, distance + progress to the 1000 m gate, lives, the dinner
// clock, stage name, feather/dash meter and the farmer's suspicion.
import { DINNER_SECONDS, GOAL_M, W } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

export function drawHud(ctx, game) {
  if (game.state === 'title' || game.state === 'escaped') return;
  const t = game.turkey;
  const w = game.world;

  // Top-left: score + lives.
  panel(ctx, 16, 14, 250, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCORE', 30, 30);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`${game.score}`, 30, 56);
  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    const lx = 30 + i * 30;
    const ly = 82;
    ctx.fillStyle = i < t.lives ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(lx, ly + 5);
    ctx.bezierCurveTo(lx - 9, ly - 4, lx - 4, ly - 10, lx, ly - 4);
    ctx.bezierCurveTo(lx + 4, ly - 10, lx + 9, ly - 4, lx, ly + 5);
    ctx.fill();
  }

  // Top-centre: distance + progress bar to the forest gate.
  const dist = Math.min(GOAL_M, Math.floor(w.distance));
  panel(ctx, 300, 14, 680, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`${game.world.stage().name}`, 320, 30);
  ctx.textAlign = 'right';
  ctx.fillText(`${dist} m / ${GOAL_M} m`, 960, 30);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(320, 48, 640, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.roundRect(320, 48, Math.max(8, 640 * (dist / GOAL_M)), 18, 9);
  ctx.fill();
  // Gate marker.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('🌲 GATE', 320, 84);

  // Top-right: the dinner clock.
  const left = Math.max(0, game.timeLeft);
  const mins = Math.floor(left / 60);
  const secs = Math.floor(left % 60);
  const clock = `${mins}:${secs.toString().padStart(2, '0')}`;
  const urgent = left <= 30;
  panel(ctx, 1000, 14, 264, 86);
  ctx.fillStyle = urgent ? '#ff6b5e' : '#ffffff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('DINNER AT 6:00 PM', 1016, 30);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(urgent ? `🔔 ${clock}` : clock, 1016, 60);
  if (left <= 0) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('OVERTIME — farmer is faster!', 1016, 88);
  }

  // Bottom-left: feathers (dash fuel) + dash hint.
  panel(ctx, 16, 700, 250, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('DASH FEATHERS', 30, 718);
  for (let i = 0; i < 3; i++) {
    const fx = 34 + i * 34;
    const fy = 748;
    ctx.fillStyle = i < t.feathers ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 7, 13, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('SHIFT: burst of speed', 150, 748);

  // Bottom-right: farmer suspicion, labelled so it reads at a glance.
  const f = game.farmer;
  panel(ctx, 1010, 700, 254, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`FARMER: ${f.state}`, 1024, 718);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(1024, 734, 200, 12, 6);
  ctx.fill();
  const sus = f.suspicion / 100;
  ctx.fillStyle = sus < 0.35 ? '#7fb069' : sus < 0.7 ? '#ffd23e' : '#d23b2e';
  ctx.beginPath();
  ctx.roundRect(1024, 734, Math.max(4, 200 * sus), 12, 6);
  ctx.fill();

  // Hide prompt when a hide spot is in reach.
  if (game.hidePrompt) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(490, 640, 300, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD DOWN TO HIDE', 640, 663);
    ctx.textAlign = 'left';
  }
}
