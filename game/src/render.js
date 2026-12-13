// All drawing: sky, water, pier, angler, line, fish, HUD, catch log,
// gear bar, and every screen. The renderer never changes the world — it
// reads it and paints it. Every label is plain ASCII text and every icon
// is a drawn shape, so nothing can render as a tofu box.

import { GAME, THEME, SPOTS, FISH, GEAR, TACKLE, ROUNDS } from './config.js';
import { titleLayout, betweenLayout, SCREEN_TITLE, SCREEN_BETWEEN, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_WIN, SCREEN_LOSE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.globalAlpha = alpha ?? 0.88;
  ctx.fillStyle = THEME.panel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = THEME.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

function drawStar(ctx, x, y, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? THEME.gold : '#3a5a6b';
  ctx.fill();
  ctx.strokeStyle = THEME.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function timeColors(world) {
  const t = ROUNDS[world.round - 1].time;
  if (t === 'dawn') return { top: THEME.skyDawnTop, bottom: THEME.skyDawnBottom, sun: THEME.sunDawn };
  if (t === 'noon') return { top: THEME.skyNoonTop, bottom: THEME.skyNoonBottom, sun: THEME.sunNoon };
  return { top: THEME.skyDuskTop, bottom: THEME.skyDuskBottom, sun: THEME.sunDusk };
}

function drawSky(ctx, world, time) {
  const c = timeColors(world);
  const g = ctx.createLinearGradient(0, 0, 0, GAME.waterTop);
  g.addColorStop(0, c.top);
  g.addColorStop(1, c.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, GAME.width, GAME.waterTop);
  // The sun crosses the sky as the day goes on: low left at dawn, high at
  // noon, low right at dusk.
  const frac = (world.round - 1) / (GAME.rounds - 1);
  const sunX = 140 + frac * 1000;
  const sunY = 190 - Math.sin(frac * Math.PI) * 110;
  ctx.fillStyle = c.sun;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 12) % 1400) - 60;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant tree line on the far shore.
  ctx.fillStyle = '#12283a';
  ctx.beginPath();
  ctx.moveTo(0, GAME.waterTop);
  for (let x = 0; x <= GAME.width; x += 40) {
    ctx.lineTo(x, GAME.waterTop - 12 - Math.abs(Math.sin(x * 0.05)) * 14);
  }
  ctx.lineTo(GAME.width, GAME.waterTop);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, world, time) {
  const g = ctx.createLinearGradient(0, GAME.waterTop, 0, GAME.height);
  g.addColorStop(0, THEME.waterShallow);
  g.addColorStop(0.35, THEME.waterMid);
  g.addColorStop(1, THEME.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, GAME.waterTop, GAME.width, GAME.height - GAME.waterTop);
  // Moving wave lines.
  ctx.strokeStyle = THEME.waterLine;
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = GAME.waterTop + 26 + row * 78;
    ctx.globalAlpha = 0.55 - row * 0.08;
    ctx.beginPath();
    for (let x = 0; x <= GAME.width; x += 16) {
      const wy = y + Math.sin(x * 0.02 + time * 1.3 + row * 1.7) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Sun glitter on the water.
  const c = timeColors(world);
  ctx.fillStyle = c.sun;
  const frac = (world.round - 1) / (GAME.rounds - 1);
  const gx = 140 + frac * 1000;
  for (let i = 0; i < 26; i++) {
    const rx = gx + (Math.random() - 0.5) * 260;
    const ry = GAME.waterTop + 14 + i * 16 + Math.sin(time * 2 + i) * 4;
    ctx.globalAlpha = 0.10 + (i % 3) * 0.05;
    ctx.fillRect(rx, ry, 26 - i * 0.6, 2.5);
  }
  ctx.globalAlpha = 1;
  // Reeds at the left edge, lily pads at the right.
  ctx.strokeStyle = THEME.reed;
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 12;
    const h = 34 + (i % 3) * 18;
    const sway = Math.sin(time * 0.9 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, GAME.height);
    ctx.quadraticCurveTo(x + sway, GAME.height - h * 0.6, x + sway * 1.6, GAME.height - h);
    ctx.stroke();
  }
  ctx.fillStyle = THEME.lily;
  for (let i = 0; i < 5; i++) {
    const x = 1080 + i * 38;
    const y = GAME.height - 42 - (i % 2) * 26;
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 9, 0, 0.3, Math.PI * 2 - 0.6);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = THEME.lilyFlower;
      ctx.beginPath();
      ctx.arc(x, y - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.lily;
    }
  }
}

function drawPierAndAngler(ctx, world, time) {
  // Pier planks jutting from the left edge.
  ctx.fillStyle = THEME.pierWood;
  ctx.fillRect(0, 232, 300, 14);
  ctx.fillStyle = THEME.pierDark;
  for (let x = 0; x < 300; x += 34) ctx.fillRect(x, 232, 3, 14);
  ctx.fillStyle = THEME.pierDark;
  ctx.fillRect(56, 246, 10, 60);
  ctx.fillRect(220, 246, 10, 60);
  // Lanterns on the pier posts, glowing warm.
  for (const lx of [40, 268]) {
    ctx.fillStyle = THEME.lanternGlow;
    ctx.globalAlpha = 0.22 + Math.sin(time * 2.2 + lx) * 0.05;
    ctx.beginPath();
    ctx.arc(lx, 196, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = THEME.lanternFrame;
    ctx.fillRect(lx - 8, 184, 16, 24);
    ctx.fillStyle = THEME.lanternGlow;
    ctx.fillRect(lx - 5, 187, 10, 18);
  }
  // The angler: a still silhouette in a wide hat, rod raised.
  const ax = GAME.anglerX;
  const ay = GAME.anglerY;
  ctx.strokeStyle = '#1c2b33';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); // legs
  ctx.moveTo(ax - 4, ay + 2);
  ctx.lineTo(ax - 10, ay + 44);
  ctx.moveTo(ax + 4, ay + 2);
  ctx.lineTo(ax + 12, ay + 44);
  ctx.stroke();
  ctx.beginPath(); // body leaning slightly forward
  ctx.moveTo(ax, ay + 4);
  ctx.lineTo(ax + 8, ay - 34);
  ctx.stroke();
  ctx.beginPath(); // arms reaching to the rod
  ctx.moveTo(ax + 6, ay - 28);
  ctx.lineTo(ax + 34, ay - 52);
  ctx.stroke();
  ctx.fillStyle = '#1c2b33';
  ctx.beginPath(); // head
  ctx.arc(ax + 8, ay - 44, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); // hat brim
  ctx.ellipse(ax + 8, ay - 52, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The rod: a long tapered line from the hands to the tip.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax + 34, ay - 52);
  ctx.lineTo(GAME.rodTipX, GAME.rodTipY);
  ctx.stroke();
}

function drawFishShape(ctx, x, y, length, color, belly, dir, jumping, jumpH, legend) {
  ctx.save();
  ctx.translate(x, y - (jumping ? jumpH : 0));
  ctx.scale(dir, 1);
  if (legend) {
    ctx.fillStyle = THEME.legendGlow;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, length * 0.75, length * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Tail.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-length * 0.42, 0);
  ctx.lineTo(-length * 0.68, -length * 0.22);
  ctx.lineTo(-length * 0.68, length * 0.22);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, length * 0.46, length * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(length * 0.04, length * 0.08, length * 0.34, length * 0.1, 0, 0, Math.PI);
  ctx.fill();
  // Back fin.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-length * 0.05, -length * 0.18);
  ctx.lineTo(length * 0.12, -length * 0.34);
  ctx.lineTo(length * 0.2, -length * 0.16);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#10222e';
  ctx.beginPath();
  ctx.arc(length * 0.3, -length * 0.05, Math.max(2, length * 0.035), 0, Math.PI * 2);
  ctx.fill();
  // Gill line.
  ctx.strokeStyle = 'rgba(16,34,46,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(length * 0.18, -length * 0.14);
  ctx.lineTo(length * 0.18, length * 0.14);
  ctx.stroke();
  ctx.restore();
}

function drawLine(ctx, world) {
  const tipX = GAME.rodTipX;
  const tipY = GAME.rodTipY;
  let endX;
  let endY;
  if (world.castState === 'fighting' && world.fight) {
    endX = world.fight.x;
    endY = world.fight.y - (world.fight.jump > 0 ? 46 : 0);
  } else if (world.bobber) {
    endX = world.bobber.x;
    endY = world.bobber.y;
  } else {
    return;
  }
  // A taut line runs straight; a slack one sags. Tension sets the sag.
  const sag = world.castState === 'fighting'
    ? 26 * (1 - Math.min(1, world.tension)) + 4
    : 34;
  const midX = (tipX + endX) / 2;
  const midY = Math.max(tipY, (tipY + endY) / 2) + sag;
  ctx.strokeStyle = world.tension > 0.75 ? THEME.danger : '#eafcff';
  ctx.lineWidth = world.castState === 'fighting' ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
  // Bobber: red top, white bottom, ring when the bite is on.
  if (world.bobber && world.castState !== 'fighting') {
    const b = world.bobber;
    const dip = world.castState === 'bite' ? 6 : 0;
    ctx.fillStyle = '#ff3d5e';
    ctx.beginPath();
    ctx.arc(b.x, b.y + dip, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f4fbfc';
    ctx.beginPath();
    ctx.arc(b.x, b.y + dip, 8, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#10222e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y + dip, 8, 0, Math.PI * 2);
    ctx.stroke();
    if (world.castState === 'bite') {
      ctx.strokeStyle = THEME.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 16 + Math.sin(world.time * 12) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawHUD(ctx, world) {
  panel(ctx, 12, 10, 760, 46, 0.85);
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const info = ROUNDS[world.round - 1];
  ctx.fillText(`Round ${world.round}/10  ${info.label}`, 28, 34);
  ctx.fillStyle = THEME.textDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Time ${Math.ceil(world.roundTimeLeft)}s`, 300, 34);
  ctx.fillStyle = THEME.text;
  ctx.fillText(`Catches ${world.catches.length}`, 420, 34);
  ctx.fillText(`Weight ${world.totalWeight.toFixed(1)} kg`, 540, 34);
  ctx.fillStyle = THEME.coin;
  ctx.fillText(`Coins ${world.coins}`, 668, 34);
  // Lines left, drawn as little bobbers (one slot per line the day allows).
  const slots = Math.max(GAME.linesPerDay, world.linesLeft);
  for (let i = 0; i < slots; i++) {
    const x = 800 + i * 26;
    const y = 33;
    ctx.fillStyle = i < world.linesLeft ? '#ff3d5e' : '#3a5a6b';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < world.linesLeft ? '#f4fbfc' : '#3a5a6b';
    ctx.beginPath();
    ctx.arc(x, y + 3, 7, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = THEME.textDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('lines', 800 + slots * 26 + 6, 34);
}

function drawTensionMeter(ctx, world) {
  const x = 880;
  const y = 300;
  const h = 210;
  const w = 22;
  panel(ctx, x - 12, y - 34, w + 76, h + 66, 0.85);
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LINE', x + w / 2, y - 16);
  // Track with a red snap zone at the top.
  ctx.fillStyle = '#12303f';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,61,94,0.5)';
  ctx.fillRect(x, y, w, h * 0.22);
  const frac = Math.min(1, world.tension);
  const fillH = frac * h;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, THEME.good);
  grad.addColorStop(0.6, THEME.gold);
  grad.addColorStop(1, THEME.danger);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + h - fillH, w, fillH);
  ctx.strokeStyle = THEME.panelEdge;
  ctx.strokeRect(x, y, w, h);
  // Marker line at the snap point.
  ctx.strokeStyle = THEME.danger;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 2);
  ctx.lineTo(x + w + 4, y + 2);
  ctx.stroke();
  ctx.fillStyle = THEME.textDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(world.castState === 'fighting' ? 'REEL ON REST' : 'TENSION', x + w / 2, y + h + 18);
  if (world.fight) {
    const spec = FISH[world.fight.species];
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(spec.name, x + w / 2, y + h + 40);
    if (world.fight.species === 'legend') {
      ctx.fillStyle = THEME.legendGlow;
      ctx.fillText(`Stamina ${Math.ceil(world.fight.stamina)}`, x + w / 2, y + h + 58);
    } else {
      ctx.fillStyle = THEME.textDim;
      ctx.fillText(`${world.fight.kg.toFixed(1)} kg`, x + w / 2, y + h + 58);
    }
  }
}

function drawCatchLog(ctx, world) {
  const x = 1010;
  const y = 66;
  const w = 254;
  const h = 220;
  panel(ctx, x, y, w, h, 0.88);
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CATCH LOG', x + 14, y + 20);
  ctx.fillStyle = THEME.coin;
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Day value ${world.totalValue}`, x + w - 14, y + 20);
  ctx.textAlign = 'left';
  const entries = world.catches.slice(-7);
  if (entries.length === 0) {
    ctx.fillStyle = THEME.textDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('No fish yet.', x + 14, y + 56);
    ctx.fillText('Cast into the water', x + 14, y + 80);
    ctx.fillText('and watch the bobber.', x + 14, y + 104);
  } else {
    entries.forEach((c, i) => {
      const ey = y + 48 + i * 22;
      ctx.fillStyle = FISH[c.species].color;
      ctx.beginPath();
      ctx.arc(x + 20, ey, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.text;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(c.name, x + 32, ey);
      ctx.fillStyle = THEME.textDim;
      ctx.fillText(`${c.kg.toFixed(1)} kg`, x + 150, ey);
      ctx.fillStyle = THEME.coin;
      ctx.textAlign = 'right';
      ctx.fillText(`+${c.value}`, x + w - 14, ey);
      ctx.textAlign = 'left';
    });
  }
  ctx.fillStyle = THEME.textDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Round value ${world.roundValue}  (target ${ROUNDS[world.round - 1].quota})`, x + 14, y + h - 12);
}

function drawGearBar(ctx, world) {
  const y = 648;
  panel(ctx, 12, y, 1256, 60, 0.9);
  ctx.textBaseline = 'middle';
  GEAR.forEach((g, i) => {
    const x = 28 + i * 300;
    const level = world.gear[g.id];
    const next = g.levels[level + 1];
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${g.key}] ${g.name}`, x, y + 18);
    ctx.fillStyle = THEME.textDim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(g.levels[level].name, x, y + 42);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? THEME.gold : '#3a5a6b';
      ctx.beginPath();
      ctx.arc(x + 150 + p * 18, y + 18, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (next) {
      ctx.fillStyle = world.coins >= next.cost ? THEME.coin : THEME.textDim;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(`Next ${next.cost}c`, x + 150, y + 42);
    } else {
      ctx.fillStyle = THEME.good;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText('MAX', x + 150, y + 42);
    }
  });
}

function drawMessage(ctx, world) {
  if (world.messageT <= 0 || !world.message) return;
  ctx.globalAlpha = Math.min(1, world.messageT);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(world.message).width + 36;
  panel(ctx, (GAME.width - w) / 2, 76, w, 40, 0.9);
  ctx.fillStyle = THEME.text;
  ctx.fillText(world.message, GAME.width / 2, 97);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawPlay(ctx, world, time) {
  drawSky(ctx, world, time);
  drawWater(ctx, world, time);
  // Free fish under the water.
  for (const f of world.swimmers) {
    const spec = FISH[f.species];
    const jumpH = f.jump > 0 ? Math.sin((0.55 - f.jump) / 0.55 * Math.PI) * 34 : 0;
    drawFishShape(ctx, f.x, f.y, spec.length * 0.8, spec.color, spec.belly, f.dir, f.jump > 0, jumpH, false);
  }
  drawPierAndAngler(ctx, world, time);
  drawLine(ctx, world);
  // The hooked fish, thrashing where the line ends.
  if (world.castState === 'fighting' && world.fight) {
    const f = world.fight;
    const spec = FISH[f.species];
    const legend = f.species === 'legend';
    const jumpH = f.jump > 0 ? Math.sin((0.6 - f.jump) / 0.6 * Math.PI) * 60 : 0;
    const thrash = f.phase === 'run' ? Math.sin(time * 22) * 5 : 0;
    drawFishShape(ctx, f.x, f.y + thrash, spec.length, spec.color, spec.belly, f.x > 640 ? 1 : -1, f.jump > 0, jumpH, legend);
    if (legend) {
      ctx.fillStyle = THEME.legendGlow;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE OLD LANTERNFISH', f.x, f.y - spec.length * 0.42);
      ctx.textAlign = 'left';
    }
  }
  drawHUD(ctx, world);
  drawCatchLog(ctx, world);
  drawTensionMeter(ctx, world);
  drawGearBar(ctx, world);
  drawMessage(ctx, world);
  // Round timer bar under the HUD.
  const info = ROUNDS[world.round - 1];
  const total = (world.round === GAME.rounds ? GAME.legendSeconds : GAME.roundSeconds) * world.difficulty.roundTime;
  const frac = Math.max(0, world.roundTimeLeft / total);
  ctx.fillStyle = '#12303f';
  ctx.fillRect(12, 62, 760, 6);
  ctx.fillStyle = frac < 0.2 ? THEME.danger : THEME.gold;
  ctx.fillRect(12, 62, 760 * frac, 6);
}

function drawTitle(ctx, world, time) {
  drawSky(ctx, world, time);
  drawWater(ctx, world, time);
  // A couple of jumping fish silhouettes behind the overlay.
  for (let i = 0; i < 3; i++) {
    const fx = 320 + i * 300;
    const fy = GAME.waterTop + 90 + (i % 2) * 60;
    const jumpH = Math.abs(Math.sin(time * 0.8 + i * 2)) * 40;
    drawFishShape(ctx, fx, fy, 60, '#0e2f42', '#0e2f42', i % 2 === 0 ? 1 : -1, true, jumpH, false);
  }
  drawPierAndAngler(ctx, world, time);
  // Dim the bay behind the text.
  ctx.fillStyle = 'rgba(4,18,30,0.62)';
  ctx.fillRect(0, 0, GAME.width, GAME.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = THEME.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('LANTERN BAY', GAME.width / 2, 118);
  ctx.fillStyle = THEME.text;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('One day. Ten rounds. One legend.', GAME.width / 2, 162);
  ctx.fillStyle = THEME.textDim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Cast into the bay, read the fish, mind the line - land the Old Lanternfish before dusk.', GAME.width / 2, 196);
  ctx.fillText('Five species swim the bay. Gear and tackle change the day. Three snapped lines end it.', GAME.width / 2, 222);
  // Difficulty cards.
  const layout = titleLayout();
  layout.cards.forEach((card) => {
    const def = card.id === 'calm' ? { label: 'Calm', blurb: 'Gentle water, patient fish, a forgiving line.' }
      : card.id === 'steady' ? { label: 'Steady', blurb: 'The honest day: fair fights, fair water.' }
        : { label: 'Storm', blurb: 'Hard runs, fast dives, a line that forgives nothing.' };
    const selected = world.selectedDifficulty === card.id;
    ctx.fillStyle = selected ? '#14344a' : THEME.panel;
    ctx.globalAlpha = 0.95;
    roundRect(ctx, card.x, card.y, card.w, card.h, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = selected ? THEME.gold : THEME.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, card.x, card.y, card.w, card.h, 12);
    ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(def.label, card.x + card.w / 2, card.y + 46);
    ctx.fillStyle = THEME.textDim;
    ctx.font = '15px system-ui, sans-serif';
    const words = def.blurb.split(' ');
    let line = '';
    let ly = card.y + 82;
    for (const word of words) {
      if (ctx.measureText(line + word).width > card.w - 32) {
        ctx.fillText(line.trim(), card.x + card.w / 2, ly);
        line = '';
        ly += 22;
      }
      line += word + ' ';
    }
    ctx.fillText(line.trim(), card.x + card.w / 2, ly);
    ctx.fillStyle = THEME.textDim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`Press ${layout.cards.indexOf(card) + 1}`, card.x + card.w / 2, card.y + card.h - 14);
  });
  // Start button.
  const s = layout.start;
  ctx.fillStyle = THEME.gold;
  roundRect(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fill();
  ctx.fillStyle = '#1c2b33';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('START FISHING', GAME.width / 2, s.y + s.h / 2 + 1);
  ctx.fillStyle = THEME.textDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Click a difficulty, then START - or press ENTER.  Mouse: cast and reel.  M: mute.', GAME.width / 2, s.y + s.h + 26);
  if (world.bestDay > 0 || world.bestCatch) {
    ctx.fillStyle = THEME.coin;
    ctx.font = '16px system-ui, sans-serif';
    const best = world.bestCatch ? `Best catch: ${world.bestCatch.name} ${world.bestCatch.kg.toFixed(1)} kg` : '';
    ctx.fillText(`Best day value: ${world.bestDay} coins.  ${best}`, GAME.width / 2, 676);
  }
  ctx.textAlign = 'left';
}

function drawBetween(ctx, world, time) {
  drawSky(ctx, world, time);
  drawWater(ctx, world, time);
  drawPierAndAngler(ctx, world, time);
  ctx.fillStyle = 'rgba(4,18,30,0.55)';
  ctx.fillRect(0, 0, GAME.width, GAME.height);
  const layout = betweenLayout();
  ctx.textAlign = 'center';
  ctx.fillStyle = THEME.gold;
  ctx.font = 'bold 34px system-ui, sans-serif';
  const heading = world.round === 1
    ? 'A NEW DAY ON LANTERN BAY'
    : `ROUND ${world.round} - ${ROUNDS[world.round - 1].label.toUpperCase()}`;
  ctx.fillText(heading, GAME.width / 2, 62);
  ctx.fillStyle = THEME.text;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Coins ${world.coins}   -   Lines left ${world.linesLeft}   -   Day value so far ${world.totalValue}`, GAME.width / 2, 96);
  // Spots.
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('1. PICK A SPOT', 40, 122);
  layout.spots.forEach((r, i) => {
    const spot = SPOTS[i];
    const selected = world.spot.id === spot.id;
    ctx.fillStyle = selected ? '#14344a' : THEME.panel;
    ctx.globalAlpha = 0.95;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = selected ? THEME.gold : THEME.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(spot.name, r.x + 16, r.y + 30);
    ctx.fillStyle = THEME.textDim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(spot.blurb, r.x + 16, r.y + 58);
    ctx.fillText(`Depth ${spot.depth === 0.35 ? 'shallow' : spot.depth === 0.9 ? 'deep' : 'mid'}`, r.x + 16, r.y + 82);
  });
  // Gear shop.
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('2. TACKLE SHOP - click a row or press 1-3 to buy the next level', 40, 258);
  layout.gear.forEach((r, i) => {
    const g = GEAR[i];
    const level = world.gear[g.id];
    const next = g.levels[level + 1];
    ctx.fillStyle = THEME.panel;
    ctx.globalAlpha = 0.95;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = THEME.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.fillStyle = THEME.text;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`[${g.key}] ${g.name} - ${g.levels[level].name}`, r.x + 16, r.y + 24);
    ctx.fillStyle = THEME.textDim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(g.blurb, r.x + 16, r.y + 46);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? THEME.gold : '#3a5a6b';
      ctx.beginPath();
      ctx.arc(r.x + 760 + p * 22, r.y + 24, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'right';
    if (next) {
      ctx.fillStyle = world.coins >= next.cost ? THEME.coin : THEME.textDim;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`${next.name} - ${next.cost} coins`, r.x + r.w - 16, r.y + 32);
    } else {
      ctx.fillStyle = THEME.good;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText('MAX LEVEL', r.x + r.w - 16, r.y + 32);
    }
    ctx.textAlign = 'left';
  });
  // Tackle picks.
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('3. PICK ONE TACKLE FOR THE DAY', 40, 482);
  layout.tackle.forEach((r, i) => {
    const t = world.tackleOffer[i];
    const taken = world.tackleChosen;
    ctx.fillStyle = taken ? '#12283a' : THEME.panel;
    ctx.globalAlpha = 0.95;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = taken ? THEME.panelEdge : THEME.gold;
    ctx.lineWidth = taken ? 1.5 : 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    if (t) {
      ctx.fillStyle = taken ? THEME.textDim : THEME.text;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(t.name, r.x + 16, r.y + 32);
      ctx.fillStyle = THEME.textDim;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(t.blurb, r.x + 16, r.y + 60);
    }
  });
  if (world.tackleChosen) {
    ctx.fillStyle = THEME.good;
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tackle picked.', GAME.width / 2, 606);
  }
  // Continue.
  const c = layout.cont;
  ctx.fillStyle = THEME.gold;
  roundRect(ctx, c.x, c.y, c.w, c.h, 12);
  ctx.fill();
  ctx.fillStyle = '#1c2b33';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.round === GAME.rounds ? 'FACE THE LEGEND' : 'START ROUND ' + world.round, GAME.width / 2, c.y + c.h / 2 + 1);
  ctx.textAlign = 'left';
}

function drawPause(ctx, world) {
  drawPlay(ctx, world, world.time);
  ctx.fillStyle = 'rgba(4,18,30,0.72)';
  ctx.fillRect(0, 0, GAME.width, GAME.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', GAME.width / 2, 300);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = THEME.textDim;
  ctx.fillText('P or ENTER to keep fishing.  Click water to cast, hold to reel.', GAME.width / 2, 344);
  ctx.fillText('Watch the fish: reel while it rests, ease off while it runs.', GAME.width / 2, 374);
  ctx.textAlign = 'left';
}

function drawResults(ctx, world, won) {
  drawSky(ctx, world, world.time);
  drawWater(ctx, world, world.time);
  ctx.fillStyle = 'rgba(4,18,30,0.66)';
  ctx.fillRect(0, 0, GAME.width, GAME.height);
  const r = world.result;
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? THEME.gold : THEME.danger;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(won ? 'THE LEGEND LANDS' : 'THE DAY ENDS', GAME.width / 2, 96);
  ctx.fillStyle = THEME.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(r.reason, GAME.width / 2, 134);
  if (won) {
    for (let i = 0; i < 3; i++) {
      drawStar(ctx, GAME.width / 2 - 70 + i * 70, 182, 26, i < r.stars);
    }
    ctx.fillStyle = THEME.textDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('1 star for the legend, 1 for beating par value, 1 for keeping every line.', GAME.width / 2, 224);
  }
  // Stats table.
  panel(ctx, 90, 248, 500, 250, 0.92);
  ctx.textAlign = 'left';
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('THE DAY IN NUMBERS', 114, 280);
  const rows = [
    ['Total value', `${r.totalValue} coins  (par ${GAME.parValue})`],
    ['Total weight', `${r.totalWeight.toFixed(1)} kg`],
    ['Fish caught', `${r.catches}`],
    ['Biggest fish', r.biggestName ? `${r.biggestName} - ${r.biggestKg.toFixed(1)} kg` : '-'],
    ['Rounds fished', `${r.rounds}`],
    ['Lines snapped', `${r.snaps}`],
  ];
  ctx.font = '17px system-ui, sans-serif';
  rows.forEach((row, i) => {
    const y = 312 + i * 30;
    ctx.fillStyle = THEME.textDim;
    ctx.fillText(row[0], 114, y);
    ctx.fillStyle = THEME.text;
    ctx.fillText(row[1], 300, y);
  });
  // Full catch log.
  panel(ctx, 620, 248, 570, 250, 0.92);
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('FULL CATCH LOG', 644, 280);
  ctx.font = '15px system-ui, sans-serif';
  const entries = world.catches.slice(-8);
  if (entries.length === 0) {
    ctx.fillStyle = THEME.textDim;
    ctx.fillText('No fish today.', 644, 316);
  } else {
    entries.forEach((c, i) => {
      const y = 312 + i * 22;
      ctx.fillStyle = FISH[c.species].color;
      ctx.beginPath();
      ctx.arc(650, y - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.text;
      ctx.fillText(`R${c.round}  ${c.name}`, 664, y);
      ctx.fillStyle = THEME.textDim;
      ctx.fillText(`${c.kg.toFixed(1)} kg`, 900, y);
      ctx.fillStyle = THEME.coin;
      ctx.textAlign = 'right';
      ctx.fillText(`+${c.value}`, 1166, y);
      ctx.textAlign = 'left';
    });
  }
  ctx.fillStyle = THEME.gold;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press R or click to fish again', GAME.width / 2, 548);
  ctx.fillStyle = THEME.textDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Best day value: ' + world.bestDay + ' coins', GAME.width / 2, 580);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas, statusEl) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world) {
      const time = world.time;
      ctx.clearRect(0, 0, GAME.width, GAME.height);
      ctx.textBaseline = 'middle';
      if (world.screen === SCREEN_TITLE) drawTitle(ctx, world, time);
      else if (world.screen === SCREEN_BETWEEN) drawBetween(ctx, world, time);
      else if (world.screen === SCREEN_PLAY) drawPlay(ctx, world, time);
      else if (world.screen === SCREEN_PAUSE) drawPause(ctx, world);
      else if (world.screen === SCREEN_WIN) drawResults(ctx, world, true);
      else if (world.screen === SCREEN_LOSE) drawResults(ctx, world, false);
      if (statusEl) {
        const label = world.screen === SCREEN_PLAY
          ? `Round ${world.round} of 10, ${ROUNDS[world.round - 1].label}. ${world.catches.length} fish, ${world.coins} coins, ${world.linesLeft} lines left.`
          : world.screen;
        if (statusEl.textContent !== label) statusEl.textContent = label;
      }
    },
  };
}
