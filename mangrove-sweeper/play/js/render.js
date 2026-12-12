/**
 * Hand-drawn estuary art. Everything is painted in canvas — no image files.
 */

import { BIT, FACE, TERRAIN, neigh8, rayIndices } from './board.js';
import { themeById } from './themes.js';

let paint = themeById('estuary');

const FONT = '"Mangrove Sans", Inter, "Trebuchet MS", Verdana, sans-serif';

export function layoutBoard(cssW, cssH, cols, rows) {
  const margin = cssW < 520 ? 10 : 26;
  const maxCell = cssW >= 1100 ? 84 : 76;
  const cell = Math.max(
    28,
    Math.min(maxCell, Math.floor((cssW - margin * 2) / cols), Math.floor((cssH - margin * 2) / rows)),
  );
  const gap = Math.max(3, Math.round(cell * 0.075));
  const bw = cell * cols;
  const bh = cell * rows;
  return {
    x: Math.floor((cssW - bw) / 2),
    y: Math.floor((cssH - bh) / 2),
    cell,
    gap,
    cols,
    rows,
    bw,
    bh,
  };
}

export function cellBox(layout, i) {
  const r = Math.floor(i / layout.cols);
  const c = i % layout.cols;
  const g = layout.gap;
  return {
    x: layout.x + c * layout.cell + g / 2,
    y: layout.y + r * layout.cell + g / 2,
    s: layout.cell - g,
    r,
    c,
  };
}

export function hitTest(layout, px, py) {
  if (!layout) return -1;
  const c = Math.floor((px - layout.x) / layout.cell);
  const r = Math.floor((py - layout.y) / layout.cell);
  if (c < 0 || r < 0 || c >= layout.cols || r >= layout.rows) return -1;
  return r * layout.cols + c;
}

export function burst(particles, x, y, kind) {
  const count = kind === 'leaf' ? 18 : 11;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = kind === 'leaf' ? 28 + Math.random() * 50 : 40 + Math.random() * 90;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (kind === 'leaf' ? 20 : 30),
      life: 0,
      max: kind === 'leaf' ? 2.6 : 0.75,
      kind,
      size: 2 + Math.random() * (kind === 'leaf' ? 5 : 3),
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 5,
      tint: i % 3,
    });
  }
}

export function stepParticles(particles, dt) {
  for (const p of particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'leaf' ? 28 : 90) * dt;
    p.rot += p.vr * dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].life >= particles[i].max) particles.splice(i, 1);
  }
}

function hash(a, b) {
  let x = Math.imul((a + 19) ^ Math.imul(b + 3, 17), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 13), 0x45d9f3b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function clipRound(ctx, x, y, s, rad) {
  roundRect(ctx, x, y, s, s, rad);
  ctx.clip();
}

export function drawTitle(ctx, w, h, time) {
  if (w < 2 || h < 2) return;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#ffe6b0');
  sky.addColorStop(0.38, '#f7d7a4');
  sky.addColorStop(0.62, '#8fd0c6');
  sky.addColorStop(1, '#0c5c62');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const sunX = w * 0.72;
  const sunY = h * 0.22;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, Math.min(w, h) * 0.28);
  glow.addColorStop(0, 'rgba(255, 214, 110, 0.95)');
  glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(w, h) * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0a202';
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(48, w * 0.045), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  blob(ctx, w * 0.18, h * 0.16, 70, 22);
  blob(ctx, w * 0.28, h * 0.14, 46, 16);
  blob(ctx, w * 0.84, h * 0.12, 54, 16);

  const horizon = h * 0.58;
  const water = ctx.createLinearGradient(0, horizon - 20, 0, h);
  water.addColorStop(0, '#7ec8c0');
  water.addColorStop(0.35, '#1a8f8a');
  water.addColorStop(1, '#06464c');
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, w, h - horizon);

  for (let i = 0; i < 7; i++) {
    const y = horizon + 18 + i * ((h - horizon) / 8);
    const phase = time * 0.6 + i;
    ctx.strokeStyle = `rgba(255,255,255,${0.08 + (i % 2) * 0.05})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y + Math.sin(x * 0.02 + phase) * (3 + i * 0.3);
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  drawBird(ctx, w * 0.4 + Math.sin(time * 0.4) * 20, h * 0.18, 1);
  drawBird(ctx, w * 0.48 + Math.sin(time * 0.5) * 12, h * 0.24, 0.7);

  drawCanopy(ctx, w * 0.08, horizon - 10, Math.min(220, w * 0.28), 1);
  drawCanopy(ctx, w * 0.92, horizon + 10, Math.min(260, w * 0.34), 2);
  drawRoots(ctx, w * 0.08, horizon, 90, 3);
  drawRoots(ctx, w * 0.9, horizon + 16, 110, 5);

  const kayakX = w * 0.8 + Math.sin(time * 0.7) * 12;
  const kayakY = horizon + (h - horizon) * 0.46;
  const kayakSize = Math.max(72, Math.min(128, w * 0.1));
  drawKayak(ctx, kayakX, kayakY, -0.35 + Math.sin(time) * 0.08, kayakSize, time);
}

function blob(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBird(ctx, x, y, scale) {
  ctx.strokeStyle = 'rgba(20, 48, 44, 0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 10 * scale, y);
  ctx.quadraticCurveTo(x - 4 * scale, y - 6 * scale, x, y);
  ctx.quadraticCurveTo(x + 4 * scale, y - 6 * scale, x + 10 * scale, y);
  ctx.stroke();
}

function drawCanopy(ctx, x, y, size, seed) {
  const greens = ['#145c38', '#1e7a45', '#0f4a30'];
  for (let i = 0; i < 5; i++) {
    const h = hash(seed, i);
    ctx.fillStyle = greens[i % 3];
    ctx.beginPath();
    ctx.ellipse(
      x + (h - 0.5) * size * 0.8,
      y - size * (0.15 + h * 0.35),
      size * (0.22 + h * 0.16),
      size * (0.16 + h * 0.1),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawRoots(ctx, x, y, size, seed) {
  ctx.strokeStyle = '#5c3a2a';
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const h = hash(seed, i + 2);
    ctx.lineWidth = 3 + h * 3;
    ctx.beginPath();
    ctx.moveTo(x + (h - 0.5) * 20, y);
    ctx.bezierCurveTo(
      x - 20 + i * 10,
      y + size * 0.3,
      x + 16,
      y + size * 0.55,
      x - 10 + h * 30,
      y + size * 0.85,
    );
    ctx.stroke();
  }
}

export function drawBoard(ctx, w, h, view, time) {
  if (!view?.board || w < 2 || h < 2) return;
  const board = view.board;
  const layout = layoutBoard(w, h, board.w, board.h);
  view.layout = layout;

  paint = view.palette || themeById('estuary');
  const lagoon = ctx.createLinearGradient(0, 0, 0, h);
  lagoon.addColorStop(0, paint.lagoon0);
  lagoon.addColorStop(1, paint.lagoon1);
  ctx.fillStyle = lagoon;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, layout.x - 8, layout.y - 8, layout.bw + 16, layout.bh + 16, 18);
  ctx.fillStyle = paint.pool;
  ctx.fill();
  ctx.restore();

  const reduced = view.reduced;
  const motion = reduced ? 0 : time;
  const n = board.w * board.h;

  for (let i = 0; i < n; i++) {
    if (board.terrain[i] === TERRAIN.MANGROVE) continue;
    drawWaterCell(ctx, board, view, layout, i, motion);
  }
  for (let i = 0; i < n; i++) {
    if (board.terrain[i] === TERRAIN.MANGROVE) drawMangroveCell(ctx, layout, i, motion);
  }

  drawWake(ctx, board, view, layout);
  drawInspection(ctx, board, view, layout, motion);

  for (let i = 0; i < n; i++) {
    const box = cellBox(layout, i);
    const terrain = board.terrain[i];
    if (terrain === TERRAIN.DOCK) drawDock(ctx, box, motion, !!view.player?.won);
    else if (terrain === TERRAIN.START) drawPutIn(ctx, box);
    else if (terrain === TERRAIN.MANGROVE) continue;
    else drawContents(ctx, board, view, i, box, motion);
  }

  for (let i = 0; i < n; i++) {
    if (board.face[i] === FACE.TIDE || board.face[i] === FACE.FISH) {
      drawClue(ctx, board, layout, i);
    }
  }

  drawChain(ctx, board, layout);
  drawGuideTarget(ctx, layout, view.guideCell, motion);
  drawKayakOnPath(ctx, board, view, layout, motion);
  drawParticleLayer(ctx, view.particles || []);
  drawPress(ctx, view, layout, time);
}

function drawWaterCell(ctx, board, view, layout, i, time) {
  const box = cellBox(layout, i);
  const { x, y, s, r, c } = box;
  const shown = visibleFace(board, view, i);
  const hidden = shown === FACE.HIDDEN;
  const h = hash(r, c);
  ctx.save();
  clipRound(ctx, x, y, s, Math.min(12, s * 0.18));
  if (hidden) {
    const g = ctx.createLinearGradient(x, y, x, y + s);
    g.addColorStop(0, paint.hidden0);
    g.addColorStop(1, paint.hidden1);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let k = -2; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.28, y);
      ctx.lineTo(x + k * s * 0.28 + s * 0.55, y + s);
      ctx.stroke();
    }
  } else if (shown === FACE.GATOR && board.face[i] !== FACE.GATOR) {
    ctx.fillStyle = paint.hidden1;
    ctx.fillRect(x, y, s, s);
  } else {
    const g = ctx.createLinearGradient(x, y, x + s, y + s);
    g.addColorStop(0, paint.sand0);
    g.addColorStop(1, paint.sand1);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = 'rgba(120, 78, 40, 0.35)';
    for (let k = 0; k < 5; k++) {
      const px = x + hash(r + k, c) * s;
      const py = y + hash(c + k, r) * s;
      ctx.beginPath();
      ctx.arc(px, py, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (h > 0.62 && shown === FACE.SAND) {
      ctx.strokeStyle = '#2f7a45';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.2, y + s * 0.82);
      ctx.quadraticCurveTo(x + s * 0.28, y + s * 0.62, x + s * 0.22, y + s * 0.5);
      ctx.moveTo(x + s * 0.2, y + s * 0.82);
      ctx.quadraticCurveTo(x + s * 0.34, y + s * 0.66, x + s * 0.4, y + s * 0.52);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = `rgba(255,255,255,${hidden ? 0.28 : 0.35})`;
  ctx.lineWidth = 1.4;
  const phase = time * 1.3 + r * 0.8 + c * 0.55;
  for (let k = 0; k < 2; k++) {
    const yy = y + s * (0.38 + k * 0.22) + Math.sin(phase + k) * (hidden ? 1.5 : 0.6);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.12, yy);
    ctx.quadraticCurveTo(x + s * 0.5, yy - 3.5 * Math.sin(phase + k), x + s * 0.88, yy);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, Math.min(12, s * 0.18));
  ctx.stroke();
}

function visibleFace(board, view, i) {
  const terrain = board.terrain[i];
  if (terrain === TERRAIN.START || terrain === TERRAIN.DOCK || terrain === TERRAIN.MANGROVE) return -1;
  if (board.face[i] !== FACE.HIDDEN) return board.face[i];
  const player = view.player;
  if (player?.open[i]) {
    if (board.solution[i] === BIT.OYSTER) return FACE.OYSTER;
    return FACE.SAND;
  }
  if (view.startle && view.startle.i === i && view.now - view.startle.t0 < 1.15) return FACE.GATOR;
  if (player?.won && board.solution[i] === BIT.GATOR) return FACE.GATOR;
  return FACE.HIDDEN;
}

function drawMangroveCell(ctx, layout, i, time) {
  const { x, y, s, r, c } = cellBox(layout, i);
  const h = hash(r, c);
  ctx.save();
  clipRound(ctx, x - 2, y - 2, s + 4, Math.min(14, s * 0.2));
  ctx.fillStyle = '#3a261c';
  roundRect(ctx, x, y, s, s, Math.min(12, s * 0.18));
  ctx.fill();
  ctx.strokeStyle = '#6b4632';
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const x0 = x + s * (0.18 + k * 0.2);
    ctx.lineWidth = Math.max(1.5, s * 0.055);
    ctx.beginPath();
    ctx.moveTo(x0, y + s * 0.2);
    ctx.bezierCurveTo(
      x0 - s * 0.12,
      y + s * 0.45,
      x0 + s * 0.14,
      y + s * (0.55 + h * 0.1),
      x0 - s * 0.04 + (k - 1.5) * 3,
      y + s * 0.92,
    );
    ctx.stroke();
  }
  ctx.fillStyle = paint.leaf;
  ctx.beginPath();
  ctx.ellipse(x + s * 0.5, y + s * 0.32, s * 0.46, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f7a42';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.36, y + s * 0.24, s * 0.2, s * 0.14, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e9450';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.62, y + s * 0.28 + Math.sin(time + r) * 0.4, s * 0.16, s * 0.11, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawContents(ctx, board, view, i, box, time) {
  const shown = visibleFace(board, view, i);
  const player = view.player;
  if (shown === FACE.HIDDEN && player?.flags[i]) {
    drawFlag(ctx, box);
    return;
  }
  if (shown === FACE.OYSTER || (board.face[i] === FACE.OYSTER)) {
    drawOyster(ctx, box, time, player?.won);
    return;
  }
  if (shown === FACE.GATOR) {
    const startling = view.startle && view.startle.i === i && view.now - view.startle.t0 < 1.15;
    const alpha = startling || board.face[i] === FACE.GATOR ? 1 : gatorFade(view);
    drawGator(ctx, box, time, startling, alpha);
  }
}

function gatorFade(view) {
  if (!view.player?.won) return 0;
  if (!view.winAnim) return 1;
  const u = (view.now - view.winAnim.t0) / view.winAnim.dur;
  return Math.max(0, Math.min(1, (u - 0.25) / 0.45));
}

function drawFlag(ctx, box) {
  const { x, y, s } = box;
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.fillStyle = '#f0a202';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.32);
  ctx.lineTo(s * 0.16, -s * 0.14);
  ctx.lineTo(-s * 0.16, -s * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, s * 0.06, s * 0.2, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  for (let k = 0; k < 6; k++) {
    ctx.fillStyle = k % 2 ? '#1c1c1c' : '#f0a202';
    ctx.fillRect(-s * 0.22, -s * 0.16 + k * s * 0.07, s * 0.44, s * 0.07);
  }
  ctx.restore();
  ctx.lineWidth = Math.max(1.2, s * 0.035);
  ctx.strokeStyle = '#1c1c1c';
  ctx.stroke();
  ctx.restore();
}

function drawOyster(ctx, box, time, won) {
  const { x, y, s } = box;
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.fillStyle = '#cbbba4';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.08, s * 0.24, s * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a89078';
  ctx.beginPath();
  ctx.ellipse(-s * 0.02, -s * 0.02, s * 0.2, s * 0.11, -0.6, 0, Math.PI * 2);
  ctx.fill();
  const pearl = ctx.createRadialGradient(-s * 0.03, -s * 0.02, 1, s * 0.02, s * 0.04, s * 0.09);
  pearl.addColorStop(0, '#ffffff');
  pearl.addColorStop(1, '#f4e2bc');
  ctx.fillStyle = pearl;
  ctx.beginPath();
  ctx.arc(s * 0.02, s * 0.05, s * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.3;
  const spark = won ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(time * 3));
  ctx.globalAlpha = spark;
  ctx.beginPath();
  ctx.moveTo(s * 0.16, -s * 0.16);
  ctx.lineTo(s * 0.16, -s * 0.02);
  ctx.moveTo(s * 0.09, -s * 0.09);
  ctx.lineTo(s * 0.23, -s * 0.09);
  ctx.stroke();
  ctx.restore();
}

function drawGator(ctx, box, time, startling, alpha) {
  if (alpha <= 0.02) return;
  const { x, y, s } = box;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + s / 2, y + s / 2);
  if (startling) ctx.translate(0, -s * 0.08 + Math.sin(time * 18) * s * 0.03);
  ctx.fillStyle = '#3d7a38';
  ctx.beginPath();
  ctx.ellipse(-s * 0.22, s * 0.02, s * 0.22, s * 0.09, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#234820';
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.02);
  ctx.lineTo(-s * 0.24, s * 0.04);
  ctx.moveTo(-s * 0.22, -s * 0.04);
  ctx.lineTo(-s * 0.14, s * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#4f9444';
  ctx.beginPath();
  ctx.ellipse(s * 0.02, 0, s * 0.24, s * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e7e2ae';
  ctx.beginPath();
  ctx.ellipse(s * 0.04, s * 0.04, s * 0.12, s * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d7a38';
  ctx.beginPath();
  ctx.ellipse(s * 0.24, -s * 0.01, s * 0.12, s * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d3318';
  ctx.beginPath();
  ctx.arc(s * 0.3, -s * 0.025, Math.max(0.8, s * 0.015), 0, Math.PI * 2);
  ctx.arc(s * 0.3, s * 0.02, Math.max(0.8, s * 0.015), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d3318';
  ctx.lineWidth = Math.max(1.2, s * 0.03);
  ctx.lineCap = 'round';
  if (startling) {
    ctx.fillStyle = '#fbf6ec';
    ctx.beginPath();
    ctx.arc(-s * 0.02, -s * 0.06, s * 0.035, 0, Math.PI * 2);
    ctx.arc(s * 0.08, -s * 0.06, s * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d3318';
    ctx.beginPath();
    ctx.arc(-s * 0.02, -s * 0.06, s * 0.016, 0, Math.PI * 2);
    ctx.arc(s * 0.08, -s * 0.06, s * 0.016, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-s * 0.02, -s * 0.045, s * 0.04, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.08, -s * 0.045, s * 0.04, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#1d3318';
    ctx.font = `700 ${Math.max(10, s * 0.18)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('z', s * 0.28, -s * 0.18 - Math.sin(time * 2) * 2);
  }
  ctx.restore();
}

function drawPutIn(ctx, box) {
  const { x, y, s } = box;
  ctx.save();
  ctx.fillStyle = '#e7d2a6';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.5, y + s * 0.78, s * 0.3, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b442c';
  ctx.fillRect(x + s * 0.47, y + s * 0.42, Math.max(2, s * 0.06), s * 0.28);
  ctx.fillStyle = '#128f88';
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.36, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbf6ec';
  ctx.fillRect(x + s * 0.34, y + s * 0.32, s * 0.32, Math.max(3, s * 0.08));
  ctx.restore();
}

function drawDock(ctx, box, time, won) {
  const { x, y, s } = box;
  ctx.save();
  ctx.fillStyle = '#6b442c';
  ctx.fillRect(x + s * 0.14, y + s * 0.12, s * 0.08, s * 0.76);
  ctx.fillRect(x + s * 0.78, y + s * 0.12, s * 0.08, s * 0.76);
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k % 2 ? '#e0c089' : '#c49658';
    ctx.fillRect(x + s * 0.2, y + s * (0.18 + k * 0.16), s * 0.6, s * 0.12);
  }
  const glow = won ? 0.75 : 0.35 + Math.sin(time * 2) * 0.08;
  ctx.fillStyle = `rgba(255, 196, 70, ${glow})`;
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.2, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0a202';
  ctx.beginPath();
  ctx.arc(x + s * 0.5, y + s * 0.2, s * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawClue(ctx, board, layout, i) {
  const { x, y, s } = cellBox(layout, i);
  const tide = board.face[i] === FACE.TIDE;
  const n = board.clueN[i];
  ctx.save();
  ctx.fillStyle = paint.badge;
  ctx.strokeStyle = tide ? '#1a6f8c' : '#c65a24';
  ctx.lineWidth = Math.max(1.5, s * 0.035);
  if (tide) {
    roundRect(ctx, x + s * 0.12, y + s * 0.26, s * 0.76, s * 0.48, s * 0.1);
  } else {
    ctx.beginPath();
    ctx.ellipse(x + s * 0.5, y + s * 0.5, s * 0.36, s * 0.26, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  if (tide) {
    ctx.strokeStyle = '#1a6f8c';
    ctx.lineWidth = Math.max(1, s * 0.03);
    for (let k = 0; k < 3; k++) {
      const yy = y + s * (0.38 + k * 0.1);
      ctx.beginPath();
      ctx.moveTo(x + s * 0.18, yy);
      ctx.quadraticCurveTo(x + s * 0.28, yy - s * 0.04, x + s * 0.38, yy);
      ctx.stroke();
    }
  } else {
    drawMiniFish(ctx, x + s * 0.28, y + s * 0.5, s * 0.16);
  }
  ctx.fillStyle = paint.ink;
  ctx.font = `700 ${Math.max(12, s * 0.34)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x + s * (tide ? 0.62 : 0.6), y + s * 0.51);
  ctx.restore();
}

function drawMiniFish(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e36a2e';
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.7, s * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, 0);
  ctx.lineTo(-s, -s * 0.32);
  ctx.lineTo(-s, s * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14302c';
  ctx.beginPath();
  ctx.arc(s * 0.28, -s * 0.05, Math.max(0.8, s * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWake(ctx, board, view, layout) {
  const path = view.player?.path || [];
  if (path.length === 0) return;
  const pts = path.map((i) => {
    const b = cellBox(layout, i);
    return { x: b.x + b.s / 2, y: b.y + b.s / 2 };
  });
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(8, layout.cell * 0.22);
  strokePath(ctx, pts);
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = Math.max(3, layout.cell * 0.07);
  strokePath(ctx, pts);
  ctx.restore();
}

function strokePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function drawInspection(ctx, board, view, layout, time) {
  let focus = view.inspected;
  if (!(focus >= 0) && view.hover >= 0) {
    const face = board.face[view.hover];
    if (face === FACE.TIDE || face === FACE.FISH) focus = view.hover;
  }
  if (!(focus >= 0)) return;
  const face = board.face[focus];
  if (face !== FACE.TIDE && face !== FACE.FISH) return;
  ctx.save();
  ctx.lineWidth = Math.max(2, layout.cell * 0.045);
  if (face === FACE.TIDE) {
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#f0a202';
    ctx.lineDashOffset = -time * 18;
    for (const j of rayIndices(board, focus)) outlineCell(ctx, layout, j);
    markRayStops(ctx, board, layout, focus);
  } else {
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = '#ffd27a';
    for (const j of neigh8(board.w, board.h, focus)) outlineCell(ctx, layout, j);
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = '#fff8ec';
  ctx.lineWidth = Math.max(2.5, layout.cell * 0.06);
  outlineCell(ctx, layout, focus);
  ctx.restore();
}

function outlineCell(ctx, layout, i) {
  const { x, y, s } = cellBox(layout, i);
  roundRect(ctx, x + 2, y + 2, s - 4, s - 4, Math.min(10, s * 0.16));
  ctx.stroke();
}

function markRayStops(ctx, board, layout, origin) {
  const { w, h, terrain } = board;
  const r = Math.floor(origin / w);
  const c = origin % w;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  ctx.setLineDash([]);
  for (const [dr, dc] of dirs) {
    let rr = r + dr;
    let cc = c + dc;
    while (rr >= 0 && cc >= 0 && rr < h && cc < w) {
      const j = rr * w + cc;
      if (terrain[j] === TERRAIN.MANGROVE) {
        const box = cellBox(layout, j);
        ctx.fillStyle = '#f0a202';
        ctx.beginPath();
        ctx.arc(box.x + box.s / 2, box.y + box.s / 2, Math.max(4, box.s * 0.1), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      rr += dr;
      cc += dc;
    }
  }
}

function drawKayakOnPath(ctx, board, view, layout, time) {
  const path = view.player?.path || [];
  const pts = [];
  if (path.length === 0) {
    for (let i = 0; i < board.terrain.length; i++) {
      if (board.terrain[i] === TERRAIN.START) {
        const b = cellBox(layout, i);
        drawKayak(ctx, b.x + b.s / 2, b.y + b.s * 0.62, 0.2, b.s * 0.7, time);
        return;
      }
    }
    return;
  }
  for (const i of path) {
    const b = cellBox(layout, i);
    pts.push({ x: b.x + b.s / 2, y: b.y + b.s / 2 });
  }
  let t = 1;
  if (view.winAnim && !view.reduced) {
    const u = (view.now - view.winAnim.t0) / view.winAnim.dur;
    t = Math.max(0, Math.min(1, u));
    t = t * t * (3 - 2 * t);
  }
  const spot = walk(pts, t);
  const size = cellBox(layout, path[0]).s * 0.72;
  drawKayak(ctx, spot.x, spot.y + Math.sin(time * 2) * 1.2, spot.angle, size, time);
}

function walk(points, t) {
  if (points.length === 1) return { ...points[0], angle: 0.2 };
  let total = 0;
  const seg = [];
  for (let i = 1; i < points.length; i++) {
    const len = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y) || 1;
    seg.push(len);
    total += len;
  }
  let dist = Math.min(1, Math.max(0, t)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (dist <= seg[i]) {
      const u = dist / seg[i];
      const a = points[i];
      const b = points[i + 1];
      return {
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }
    dist -= seg[i];
  }
  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  return { x: last.x, y: last.y, angle: Math.atan2(last.y - prev.y, last.x - prev.x) };
}

export function drawKayak(ctx, x, y, angle, size, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(8, 40, 44, 0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 4, size * 0.42, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e36a2e';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.42, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a3d12';
  ctx.lineWidth = Math.max(1, size * 0.04);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, 0);
  ctx.lineTo(size * 0.18, 0);
  ctx.stroke();
  ctx.fillStyle = '#f3d7a8';
  ctx.beginPath();
  ctx.arc(-size * 0.02, 0, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0a202';
  ctx.fillRect(-size * 0.09, -size * 0.1, size * 0.14, size * 0.045);
  const swing = Math.sin(time * 6) * 0.7;
  ctx.strokeStyle = '#6b442c';
  ctx.lineWidth = Math.max(1.4, size * 0.045);
  ctx.beginPath();
  ctx.moveTo(-size * 0.22, -size * 0.18 * Math.cos(swing));
  ctx.lineTo(size * 0.22, size * 0.18 * Math.cos(swing));
  ctx.stroke();
  ctx.restore();
}

function drawParticleLayer(ctx, particles) {
  for (const p of particles) {
    const fade = 1 - p.life / p.max;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'leaf') {
      ctx.fillStyle = p.tint === 0 ? '#1f7a42' : p.tint === 1 ? '#f0a202' : '#fbf6ec';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'splash') {
      ctx.fillStyle = 'rgba(190, 236, 236, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * fade, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#fff8ec';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-p.size, 0);
      ctx.lineTo(p.size, 0);
      ctx.moveTo(0, -p.size);
      ctx.lineTo(0, p.size);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawChain(ctx, board, layout) {
  if (!board.chain || !board.chain.length) return;
  ctx.save();
  ctx.font = `700 ${Math.max(11, layout.cell * 0.22)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  board.chain.forEach((i, n) => {
    const box = cellBox(layout, i);
    ctx.fillStyle = '#f0a202';
    ctx.beginPath();
    ctx.arc(box.x + 12, box.y + 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14302c';
    ctx.fillText(String(n + 1), box.x + 12, box.y + 13);
  });
  ctx.restore();
}

function drawGuideTarget(ctx, layout, index, time) {
  if (!layout || !Number.isInteger(index) || index < 0) return;
  const box = cellBox(layout, index);
  const pulse = 0.55 + 0.45 * Math.sin((time || 0) * 5);
  ctx.save();
  ctx.strokeStyle = `rgba(240, 162, 2, ${0.55 + pulse * 0.45})`;
  ctx.lineWidth = 4;
  roundRect(ctx, box.x - 3, box.y - 3, box.s + 6, box.s + 6, Math.min(16, box.s * 0.22));
  ctx.stroke();
  ctx.restore();
}

function drawPress(ctx, view, layout, time) {
  if (!view.press) return;
  const box = cellBox(layout, view.press.i);
  const u = Math.max(0, Math.min(1, (time - view.press.t0) / 0.46));
  ctx.save();
  ctx.strokeStyle = '#f0a202';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(box.x + box.s / 2, box.y + box.s / 2, box.s * 0.32, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
