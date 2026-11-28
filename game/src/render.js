// All drawing: the world, Gus, the farmer, and the screens. Every piece of
// art is vector shapes drawn in code; there are no image assets.
import { GROUND_Y, GOAL_M, H, PX_PER_M, TURKEY_X, W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- turkey
function drawTurkey(ctx, game) {
  const t = game.turkey;
  if (t.dead) return;
  const hidden = t.hidden;
  const x = t.x;
  const y = t.y;
  const blink = t.invuln > 0 && Math.floor(t.invuln * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(x, y);
  if (t.dashing) ctx.rotate(-0.12);
  if (!t.onGround) ctx.rotate(0.08);
  const squash = t.landT > 0 ? 0.88 : 1;
  ctx.scale(1, squash);

  const legSwing = t.onGround ? Math.sin(t.runPhase) * 12 : 6;
  // Tail feathers: a fan of five, always visible even when hidden.
  ctx.fillStyle = '#6b4423';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-26, -46);
    ctx.rotate(i * 0.32 - 0.5);
    ellipse(ctx, 0, -16, 7, 22);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#a4713a';
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(-24, -44);
    ctx.rotate(i * 0.3 - 0.5);
    ellipse(ctx, 0, -14, 5, 18);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -14);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 0, -38, 34, 26);
  ctx.fill();
  ctx.fillStyle = '#c99a5f';
  ellipse(ctx, 6, -32, 22, 16);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b4423';
  ctx.save();
  ctx.translate(-4, -40);
  ctx.rotate(t.onGround ? Math.sin(t.runPhase) * 0.25 : -0.5);
  ellipse(ctx, 0, 0, 18, 10);
  ctx.fill();
  ctx.restore();
  // Neck + head.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(20, -72, 12, 30);
  ctx.fillStyle = '#a4713a';
  ellipse(ctx, 28, -76, 15, 14);
  ctx.fill();
  // Wattle + beak.
  ctx.fillStyle = '#d23b2e';
  ellipse(ctx, 34, -64, 4, 7);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(40, -80);
  ctx.lineTo(54, -74);
  ctx.lineTo(40, -69);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 32, -80, 2.6, 2.6);
  ctx.fill();
  // Pecking beak dip.
  if (t.peckT > 0) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(40, -70);
    ctx.lineTo(52, -58);
    ctx.lineTo(40, -60);
    ctx.closePath();
    ctx.fill();
  }
  // The chef hat, once found: white, tall, unmistakable.
  if (t.chefHat) {
    ctx.fillStyle = '#ffffff';
    rr(ctx, 14, -102, 30, 16, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -102, 9, Math.PI, 0);
    ctx.arc(29, -102, 9, Math.PI, 0);
    ctx.arc(38, -102, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(14, -88, 30, 4);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Dash speed lines.
  if (t.dashing) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const ly = y - 30 - i * 14;
      ctx.beginPath();
      ctx.moveTo(x - 44 - i * 8, ly);
      ctx.lineTo(x - 84 - i * 8, ly);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- farmer
function drawFarmer(ctx, game) {
  const f = game.farmer;
  const x = f.x;
  const y = f.y;
  ctx.save();
  ctx.translate(x, y);
  if (f.slipT > 0) {
    // Flat on his back, stars circling.
    ctx.rotate(-Math.PI / 2 + 0.25);
    ctx.translate(0, 10);
  }
  const walk = Math.sin(f.walkPhase) * 8;
  // Legs (blue overalls).
  ctx.strokeStyle = '#2b4a8f';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + walk, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 - walk, 0);
  ctx.stroke();
  // Torso: red shirt, blue overalls bib.
  ctx.fillStyle = '#b8322a';
  rr(ctx, -18, -104, 38, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#2b4a8f';
  rr(ctx, -14, -104, 30, 34, 8);
  ctx.fill();
  // Arms, one holding the pitchfork.
  ctx.strokeStyle = '#b8322a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -92);
  ctx.lineTo(30, -70);
  ctx.moveTo(-14, -92);
  ctx.lineTo(-26, -72);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(30, -70);
  ctx.lineTo(44, -138);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(44 + i * 6, -138);
    ctx.lineTo(44 + i * 8, -152);
    ctx.stroke();
  }
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 2, -118, 14, 14);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, 2, -128, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#c78f2e';
  rr(ctx, -8, -146, 20, 10, 4);
  ctx.fill();
  // Angry eyes + moustache when chasing.
  ctx.fillStyle = '#1a1a1a';
  const angry = f.state === 'CHASE';
  ellipse(ctx, -3, -120, 2.2, angry ? 1.4 : 2.2);
  ctx.fill();
  ellipse(ctx, 8, -120, 2.2, angry ? 1.4 : 2.2);
  ctx.fill();
  if (angry) {
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -126);
    ctx.lineTo(0, -122);
    ctx.moveTo(12, -126);
    ctx.lineTo(5, -122);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a21';
  ellipse(ctx, 2, -110, 7, 2.6);
  ctx.fill();
  ctx.restore();

  // State icon above his head.
  const iconY = y - 168;
  if (f.slipT > 0) {
    text(ctx, '✦ ✦', x, iconY, 20, '#ffd23e');
  } else if (f.chefPauseT > 0) {
    text(ctx, 'Wait... are you the chef?', x + 90, iconY - 6, 17, '#ffffff', 'center', 'bold', 'Georgia, serif');
    text(ctx, '?', x, iconY, 26, '#ffd23e');
  } else if (f.state === 'CHASE') {
    ctx.fillStyle = '#d23b2e';
    ellipse(ctx, x, iconY, 15, 15);
    ctx.fill();
    text(ctx, '!', x, iconY + 1, 22, '#ffffff');
  } else if (f.state === 'SUSPICIOUS') {
    ctx.fillStyle = '#ffd23e';
    ellipse(ctx, x, iconY, 15, 15);
    ctx.fill();
    text(ctx, '?', x, iconY + 1, 22, '#3a2a00');
  } else if (f.state === 'SEARCH') {
    text(ctx, '...', x, iconY, 22, '#ffffff');
  }

  // Suspicion meter above the icon.
  const mw = 64;
  const mx = x - mw / 2;
  const my = iconY - 30;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, mx - 2, my - 2, mw + 4, 10, 4);
  ctx.fill();
  const sus = f.suspicion / 100;
  ctx.fillStyle = sus < 0.35 ? '#7fb069' : sus < 0.7 ? '#ffd23e' : '#d23b2e';
  if (sus > 0.02) {
    rr(ctx, mx, my, mw * sus, 6, 3);
    ctx.fill();
  }
}

// ------------------------------------------------------------- obstacles
function drawObstacle(ctx, o, game) {
  const gy = GROUND_Y;
  switch (o.kind) {
    case 'fence': {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(o.x, gy - 66, 6, 66);
      ctx.fillRect(o.x + 40, gy - 66, 6, 66);
      ctx.fillStyle = '#9c6b33';
      ctx.fillRect(o.x - 4, gy - 60, o.w + 8, 9);
      ctx.fillRect(o.x - 4, gy - 36, o.w + 8, 9);
      ctx.fillStyle = '#b5824a';
      ctx.fillRect(o.x - 4, gy - 60, o.w + 8, 3);
      break;
    }
    case 'haystack': {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(o.x, gy);
      ctx.quadraticCurveTo(o.x + o.w / 2, gy - 150, o.x + o.w, gy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b5822e';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const hx = o.x + 14 + i * 16;
        ctx.beginPath();
        ctx.moveTo(hx, gy - 8);
        ctx.quadraticCurveTo(hx + 4, gy - 50, hx - 2, gy - 74);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(o.x + o.w / 2 - 14, gy - 88, 28, 8);
      break;
    }
    case 'barrel-stack': {
      for (let i = 0; i < 3; i++) {
        const bx = o.x + (i === 2 ? 22 : i * 44);
        const by = gy - (i === 2 ? 96 : 48);
        ctx.fillStyle = '#8a5a2b';
        rr(ctx, bx, by - 44, 40, 46, 8);
        ctx.fill();
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(bx, by - 34, 40, 4);
        ctx.fillRect(bx, by - 14, 40, 4);
      }
      break;
    }
    case 'barrel': {
      ctx.save();
      ctx.translate(o.x + 28, gy - 28);
      ctx.rotate(o.x * 0.03);
      ctx.fillStyle = '#8a5a2b';
      ellipse(ctx, 0, 0, 28, 28);
      ctx.fill();
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 4;
      ellipse(ctx, 0, 0, 28, 28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'pitchfork': {
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(o.x + 15, gy);
      ctx.lineTo(o.x + 15, gy - 78);
      ctx.stroke();
      ctx.strokeStyle = '#d8d8d8';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(o.x + 15 + i * 9, gy - 78);
        ctx.lineTo(o.x + 15 + i * 12, gy - 98);
        ctx.stroke();
      }
      break;
    }
    case 'knife-fall': {
      if (o.phase === 'telegraph') {
        // Shadow + glint telegraph on the ground before the blade drops.
        const pulse = 0.5 + 0.5 * Math.sin(game.time * 18);
        ctx.fillStyle = `rgba(0,0,0,${0.25 + pulse * 0.25})`;
        ellipse(ctx, o.x + 17, gy - 4, 30, 7);
        ctx.fill();
        ctx.fillStyle = `rgba(255,240,150,${0.5 + pulse * 0.5})`;
        ctx.font = 'bold 26px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', o.x + 17, gy - 34);
        text(ctx, '!', o.x + 17, gy - 66, 26, '#ffd23e');
      } else {
        ctx.save();
        ctx.translate(o.x + 17, o.knifeY);
        ctx.fillStyle = '#d8d8d8';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(10, 62);
        ctx.lineTo(0, 78);
        ctx.lineTo(-10, 62);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5d3a1a';
        ctx.fillRect(-5, -22, 10, 24);
        ctx.restore();
        if (o.phase === 'stuck') {
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ellipse(ctx, o.x + 17, gy - 2, 22, 5);
          ctx.fill();
        }
      }
      break;
    }
    case 'heat': {
      // Oven vent: flames only while the wave is up.
      ctx.fillStyle = '#3a3a3a';
      rr(ctx, o.x, gy - 14, o.w, 14, 4);
      ctx.fill();
      if (o.phase < 0.7) {
        const h = 40 + 56 * (0.7 - o.phase);
        for (let i = 0; i < 4; i++) {
          const fx = o.x + 14 + i * 26;
          const fh = h * (0.8 + 0.2 * Math.sin(game.time * 12 + i * 2));
          ctx.fillStyle = i % 2 ? '#ff9a3c' : '#ff5a2a';
          ctx.beginPath();
          ctx.moveTo(fx, gy - 12);
          ctx.quadraticCurveTo(fx + 6, gy - 12 - fh, fx + 12, gy - 12);
          ctx.quadraticCurveTo(fx + 18, gy - 12 - fh * 0.5, fx + 24, gy - 12);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,120,40,0.25)';
        ellipse(ctx, o.x + o.w / 2, gy - 40, o.w / 2 + 10, 44);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffd23e';
        ctx.font = 'bold 15px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('cooling...', o.x + o.w / 2, gy - 26);
      }
      break;
    }
    case 'tile': {
      ctx.fillStyle = '#ff5a2a';
      rr(ctx, o.x, gy - 12, o.w, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      for (let i = 0; i < 3; i++) {
        ellipse(ctx, o.x + 20 + i * 28, gy - 6, 8, 3);
        ctx.fill();
      }
      break;
    }
    case 'table': {
      // Dining table: the last gauntlet. Jump it, or hide beneath it.
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(o.x + 8, gy - 46, 12, 46);
      ctx.fillRect(o.x + o.w - 20, gy - 46, 12, 46);
      ctx.fillStyle = '#8a5a2b';
      rr(ctx, o.x, gy - 112, o.w, 66, 8);
      ctx.fill();
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(o.x + 4, gy - 112, o.w - 8, 10);
      // Plates, glasses, a roast (not Gus) on top.
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, o.x + 34, gy - 116, 16, 4);
      ctx.fill();
      ellipse(ctx, o.x + o.w - 34, gy - 116, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#b8322a';
      ellipse(ctx, o.x + o.w / 2, gy - 120, 22, 9);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('DINNER', o.x + o.w / 2, gy - 132);
      break;
    }
    case 'knife-swing': {
      const pivotX = o.x;
      const pivotY = o.pivotY;
      const tipX = pivotX + Math.sin(o.angle) * o.len;
      const tipY = pivotY + Math.cos(o.angle) * o.len;
      ctx.strokeStyle = '#888888';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY - 60);
      ctx.lineTo(pivotX, pivotY);
      ctx.stroke();
      ctx.strokeStyle = '#c0c0c0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(tipX, tipY - 40);
      ctx.stroke();
      ctx.save();
      ctx.translate(tipX, tipY - 40);
      ctx.rotate(o.angle);
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(12, 56);
      ctx.lineTo(0, 72);
      ctx.lineTo(-12, 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(-6, -20, 12, 22);
      ctx.restore();
      // Glint on the blade.
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ellipse(ctx, tipX, tipY - 30, 4, 8);
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

// ----------------------------------------------------------------- scenes
function drawBackground(ctx, game) {
  const stage = game.world.stage();
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GROUND_Y + 4);

  // Sun / oven glow.
  ctx.fillStyle = stage.sun;
  ctx.globalAlpha = 0.85;
  ellipse(ctx, 1080, 120, 58, 58);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Clouds drift with distance (parallax 0.2).
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const d of game.world.decor) {
    if (d.kind !== 'cloud') continue;
    const cx = ((d.worldM * 6 - game.world.distance * PX_PER_M * 0.2) % 1500 + 1500) % 1500 - 100;
    ellipse(ctx, cx, 90 + d.seed * 90, 46, 16);
    ctx.fill();
    ellipse(ctx, cx + 30, 96 + d.seed * 90, 34, 13);
    ctx.fill();
  }

  // Distant silhouettes per stage.
  if (stage.id === 'farmyard') {
    ctx.fillStyle = 'rgba(122,82,48,0.55)';
    // Barn silhouette.
    ctx.fillRect(820, 420, 220, 220);
    ctx.beginPath();
    ctx.moveTo(800, 420);
    ctx.lineTo(930, 340);
    ctx.lineTo(1060, 420);
    ctx.closePath();
    ctx.fill();
    // Trees.
    for (let i = 0; i < 4; i++) {
      const tx = 120 + i * 300 - ((game.world.distance * 8) % 300);
      ctx.fillStyle = 'rgba(90,122,60,0.7)';
      ellipse(ctx, tx, 480, 46, 70);
      ctx.fill();
      ctx.fillStyle = 'rgba(122,82,48,0.7)';
      ctx.fillRect(tx - 6, 520, 12, 120);
    }
  } else if (stage.id === 'barn') {
    ctx.fillStyle = 'rgba(20,14,26,0.6)';
    ctx.fillRect(0, 300, W, 340);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,200,110,0.5)';
      ctx.fillRect(140 + i * 200, 380, 60, 90);
    }
    ctx.fillStyle = 'rgba(20,14,26,0.8)';
    ctx.fillRect(0, 560, W, 80);
  } else {
    // Kitchen: giant oven glow + hanging pans in the distance.
    ctx.fillStyle = 'rgba(40,16,10,0.65)';
    ctx.fillRect(0, 240, W, 400);
    ctx.fillStyle = 'rgba(255,120,40,0.35)';
    ellipse(ctx, 640, 640, 420, 120);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,170,60,0.5)';
    for (let i = 0; i < 5; i++) {
      const px = 180 + i * 240;
      ellipse(ctx, px, 300, 34, 10);
      ctx.fill();
      ctx.fillRect(px - 2, 240, 4, 52);
    }
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, W, 10);
  // Scrolling ground texture.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const off = (game.world.distance * PX_PER_M) % 90;
  for (let x = -off; x < W; x += 90) {
    ctx.fillRect(x, GROUND_Y + 34, 44, 5);
    ctx.fillRect(x + 52, GROUND_Y + 96, 30, 5);
  }
  // Grass tufts / props.
  for (const d of game.world.decor) {
    const sx = TURKEY_X + (d.worldM - game.world.distance) * PX_PER_M;
    if (sx < -60 || sx > W + 60) continue;
    if (d.kind === 'tuft') {
      ctx.strokeStyle = stage.grass;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, GROUND_Y);
      ctx.lineTo(sx - 6, GROUND_Y - 16);
      ctx.moveTo(sx + 4, GROUND_Y);
      ctx.lineTo(sx + 8, GROUND_Y - 18);
      ctx.stroke();
    } else if (d.kind === 'post') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(sx, GROUND_Y - 58, 8, 58);
      ctx.fillRect(sx - 8, GROUND_Y - 58, 24, 7);
    } else if (d.kind === 'mushroom') {
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(sx, GROUND_Y - 16, 6, 16);
      ctx.fillStyle = '#d23b2e';
      ctx.beginPath();
      ctx.arc(sx + 3, GROUND_Y - 16, 12, Math.PI, 0);
      ctx.fill();
    }
  }

  // The forest gate, visible as Gus closes in on 1000 m.
  const gateDist = GOAL_M - game.world.distance;
  if (gateDist < 58) {
    const gx = TURKEY_X + gateDist * PX_PER_M;
    ctx.fillStyle = '#2d5a2b';
    ctx.fillRect(gx - 90, 300, 26, 340);
    ctx.fillRect(gx + 64, 300, 26, 340);
    ctx.fillStyle = '#3d7a35';
    ctx.beginPath();
    ctx.moveTo(gx - 110, 310);
    ctx.quadraticCurveTo(gx, 180, gx + 110, 310);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    text(ctx, 'FOREST', gx, 250, 26, '#ffd23e');
    text(ctx, '1000 m', gx, 282, 16, '#ffffff');
    // Trees beyond the gate.
    ctx.fillStyle = '#2d5a2b';
    for (let i = 0; i < 5; i++) {
      ellipse(ctx, gx - 160 + i * 80, 560, 34, 60);
      ctx.fill();
    }
  }
}

function drawPickups(ctx, game) {
  const w = game.world;
  for (const c of w.corns) {
    if (c.taken) continue;
    const bob = Math.sin(game.time * 4 + c.bob) * 3;
    ctx.fillStyle = '#ffd23e';
    ellipse(ctx, c.x, c.y - 10 + bob, 12, 20);
    ctx.fill();
    ctx.fillStyle = '#e8a91c';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(c.x - 8, c.y - 24 + bob + i * 10, 16, 2);
    }
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 30 + bob);
    ctx.lineTo(c.x - 8, c.y - 42 + bob);
    ctx.lineTo(c.x + 8, c.y - 42 + bob);
    ctx.closePath();
    ctx.fill();
  }
  if (w.pie && !w.pie.slipped) {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, w.pie.x, w.pie.y - 4, 22, 9);
    ctx.fill();
    ctx.fillStyle = '#b8322a';
    ellipse(ctx, w.pie.x, w.pie.y - 8, 16, 6);
    ctx.fill();
  }
  if (w.hat && !w.hat.taken) {
    const bob = Math.sin(game.time * 3) * 4;
    ctx.fillStyle = '#ffffff';
    rr(ctx, w.hat.x - 16, w.hat.y - 26 + bob, 32, 14, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w.hat.x - 8, w.hat.y - 26 + bob, 8, Math.PI, 0);
    ctx.arc(w.hat.x + 8, w.hat.y - 26 + bob, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    text(ctx, 'CHEF HAT', w.hat.x, w.hat.y - 48 + bob, 13, '#ffd23e');
  }
}

// ---------------------------------------------------------------- screens
function drawTitle(ctx, game) {
  drawBackground(ctx, game);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, W, H);
  // Big Gus, front and centre-left, drawn bright over the dimmed scene.
  game.turkey.x = 330;
  game.turkey.y = GROUND_Y;
  ctx.save();
  ctx.translate(330, GROUND_Y);
  ctx.scale(2.1, 2.1);
  ctx.translate(-330, -GROUND_Y);
  drawTurkey(ctx, game);
  ctx.restore();
  // Farmer silhouette on the right, pitchfork raised.
  game.farmer.x = 1020;
  game.farmer.y = GROUND_Y;
  ctx.save();
  ctx.translate(1020, GROUND_Y);
  ctx.scale(1.4, 1.4);
  ctx.translate(-1020, -GROUND_Y);
  drawFarmer(ctx, game);
  ctx.restore();
  text(ctx, 'DINNER AT SIX', 640, 130, 84, '#ffd23e');
  text(ctx, "A Turkey's Great Escape", 640, 196, 34, '#ffffff', 'center', 'normal', 'Georgia, serif');
  text(ctx, 'Gus has 1000 metres to the forest gate. Dinner is at 6:00 PM.', 640, 250, 22, '#ffe9a8', 'center', 'normal', 'Georgia, serif');
  text(ctx, 'The farmer is already chasing. Run, dash, hide, and do not get caught.', 640, 282, 22, '#ffe9a8', 'center', 'normal', 'Georgia, serif');

  text(ctx, 'PRESS ENTER TO RUN', 640, 470, 30, '#ffffff');
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
  ctx.strokeStyle = `rgba(255,210,62,${pulse})`;
  ctx.lineWidth = 3;
  rr(ctx, 440, 442, 400, 56, 10);
  ctx.stroke();

  text(ctx, 'SPACE / W / click: jump      SHIFT / X: dash (1 feather)', 640, 560, 19, '#ffffff', 'center', 'normal', 'Georgia, serif');
  text(ctx, 'DOWN / S near hay, barrel or table: hide      P: pause      M: mute', 640, 590, 19, '#ffffff', 'center', 'normal', 'Georgia, serif');
  text(ctx, 'Peck corn for +50 and a feather. Dodge close for a +25 near miss.', 640, 620, 19, '#ffffff', 'center', 'normal', 'Georgia, serif');
  const best = game.best;
  if (best.distance > 0) {
    text(ctx, `Best escape: ${Math.floor(best.distance)} m${best.time ? ` in ${best.time.toFixed(1)}s` : ''}`, 640, 680, 20, '#ffd23e');
  }
}

function drawCaught(ctx, game) {
  ctx.fillStyle = 'rgba(20,8,4,0.88)';
  ctx.fillRect(0, 0, W, H);
  // Carved wooden board.
  ctx.fillStyle = '#7a5230';
  rr(ctx, 290, 180, 700, 380, 18);
  ctx.fill();
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 6;
  rr(ctx, 290, 180, 700, 380, 18);
  ctx.stroke();
  text(ctx, 'CAUGHT!', 640, 260, 72, '#ffd23e');
  text(ctx, "Tomorrow's menu: you.", 640, 330, 30, '#ffffff', 'center', 'normal', 'Georgia, serif');
  text(ctx, `Distance: ${Math.floor(game.world.distance)} m   Score: ${game.score}   Corn: ${game.cornCount}`, 640, 400, 22, '#ffe9a8', 'center', 'normal', 'Georgia, serif');
  text(ctx, `Best: ${Math.floor(game.best.distance)} m`, 640, 440, 22, '#ffe9a8', 'center', 'normal', 'Georgia, serif');
  text(ctx, 'PRESS ENTER TO RUN AGAIN', 640, 510, 26, '#ffffff');
}

function drawEscaped(ctx, game) {
  // Forest: deep green, light breaking through.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d4a22');
  grad.addColorStop(1, '#0d2a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,240,180,0.25)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(200 + i * 160, 0);
    ctx.lineTo(280 + i * 160, 0);
    ctx.lineTo(180 + i * 160, H);
    ctx.lineTo(120 + i * 160, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2d5a2b';
  for (let i = 0; i < 9; i++) {
    const tx = 60 + i * 150;
    ctx.fillRect(tx - 8, 420, 16, 220);
    ctx.beginPath();
    ctx.moveTo(tx - 70, 460);
    ctx.lineTo(tx, 280);
    ctx.lineTo(tx + 70, 460);
    ctx.closePath();
    ctx.fill();
  }
  // Gus, safe at last, wearing his chef hat if he found it.
  ctx.save();
  ctx.translate(640, 640);
  ctx.scale(1.4, 1.4);
  ctx.translate(-300, -640);
  drawTurkey(ctx, game);
  ctx.restore();

  text(ctx, 'ESCAPED!', 640, 110, 84, '#ffd23e');
  text(ctx, 'Gus reached the forest gate. Dinner is served... without him.', 640, 176, 24, '#ffffff', 'center', 'normal', 'Georgia, serif');
  const s = game.stats;
  const rows = [
    ['Time', `${s.time.toFixed(1)}s`],
    ['Score', `${s.score}`],
    ['Corn pecked', `${s.corn}`],
    ['Near misses', `${s.nearMiss}`],
    ['Best time', game.best.time ? `${game.best.time.toFixed(1)}s` : '-'],
  ];
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, 440, 210, 400, 210, 14);
  ctx.fill();
  rows.forEach(([k, v], i) => {
    text(ctx, k, 470, 240 + i * 36, 20, '#ffe9a8', 'left', 'normal', 'Georgia, serif');
    text(ctx, v, 810, 240 + i * 36, 20, '#ffffff', 'right');
  });
  text(ctx, 'PRESS ENTER TO RUN AGAIN, BEAT YOUR TIME', 640, 500, 24, '#ffffff');
}

export function drawScene(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  if (game.state === 'title') {
    drawTitle(ctx, game);
    return;
  }
  if (game.state === 'caught') {
    drawScenePlaying(ctx, game, true);
    drawCaught(ctx, game);
    return;
  }
  if (game.state === 'escaped') {
    drawEscaped(ctx, game);
    return;
  }
  drawScenePlaying(ctx, game, false);
  if (game.state === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', 640, 360, 64, '#ffffff');
    text(ctx, 'Press P to keep running', 640, 430, 24, '#ffe9a8', 'center', 'normal', 'Georgia, serif');
  }
}

function drawScenePlaying(ctx, game, dim) {
  drawBackground(ctx, game);
  drawPickups(ctx, game);
  // Turkey first, so a hide spot drawn after him covers him.
  drawTurkey(ctx, game);
  for (const o of game.world.obstacles) drawObstacle(ctx, o, game);
  drawFarmer(ctx, game);
  if (dim) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, W, H);
  }

  // CORNER slow-mo warning.
  if (game.cornerT > 0) {
    ctx.fillStyle = 'rgba(210,59,46,0.18)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'CORNERED!', 640, 200, 54, '#ff6b5e');
    text(ctx, 'Jump or dash — now!', 640, 250, 22, '#ffffff', 'center', 'normal', 'Georgia, serif');
  }
  // Bell banner.
  if (game.bellBannerT > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, 390, 300, 500, 76, 12);
    ctx.fill();
    text(ctx, "Dinner's almost ready!", 640, 326, 30, '#ffd23e');
    text(ctx, 'The farmer just got faster.', 640, 358, 18, '#ffffff', 'center', 'normal', 'Georgia, serif');
  }
  // Toasts.
  let ty = 150;
  for (const toast of game.toasts) {
    ctx.globalAlpha = Math.min(1, toast.t * 2);
    text(ctx, toast.text, 640, ty, 24, toast.color);
    ty += 34;
  }
  ctx.globalAlpha = 1;
}
