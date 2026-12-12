/**
 * Hand-drawn Florida backyard. All shapes are original canvas drawing.
 * Sunny Side Studios · MOA RAMOS INC.
 */

import { PLANTS_BY_ID } from "./data.js";
import { formatCoins, nightAmount, phaseFromGameTime } from "./economy.js";

const SHOWCASE = [
  ["hibiscus", 1], ["sunflower", 0.82], ["mango", 1], ["marigold", 0.62], ["orchid", 1],
  ["basil", 0.45], ["bird", 1], ["keylime", 0.92], ["plumeria", 1], ["pentas", 0.7],
  ["bromeliad", 1], ["gardenia", 0.78], ["bougainvillea", 1], ["mint", 0.5], ["aloe", 0.8],
  ["orange", 1], ["firebush", 0.66], ["jasmine", 1], ["croton", 0.88], ["coconut", 1],
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex, amt) {
  const n = parseInt(String(hex).replace("#", ""), 16);
  if (!Number.isFinite(n)) return hex;
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgb(c) {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function pal(plant) {
  return {
    leaf: plant.leaf || "#2f8a45",
    leaf2: plant.leaf2 || plant.leaf || "#9ed36a",
    bloom: plant.bloom || "#fff6ea",
    bloom2: plant.bloom2 || plant.bloom || "#ffe0ea",
    center: plant.center || "#ffd15c",
    fruit: plant.fruit || "#f2b705",
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  let layout = null;
  let dpr = 1;
  let lastScene = null;

  function computeLayout(w, h) {
    const portrait = h > w * 1.02;
    const desktop = w >= 980 && h >= 560;
    const short = h <= 520;
    const top = short ? 46 : 60;
    const bottom = desktop ? 12 : short ? 82 : 288;
    const left = portrait ? 6 : 12;
    const right = desktop ? 328 : 8;
    const view = {
      x: left,
      y: top,
      w: Math.max(90, w - left - right),
      h: Math.max(90, h - top - bottom),
    };
    const skyH = portrait ? Math.min(168, h * 0.22) : Math.min(250, h * 0.34);
    const canalH = portrait ? 50 : short ? 42 : 70;
    const canalTop = Math.max(6, skyH - canalH * 0.42);
    const house = portrait
      ? { x: view.x + 8, y: canalTop + 6, w: 96, h: 62 }
      : {
          x: view.x + 8,
          y: canalTop + canalH * 0.15,
          w: Math.min(200, view.w * 0.24),
          h: short ? 86 : 124,
        };
    const plotY = portrait ? canalTop + canalH + 10 : house.y + house.h * 0.48;
    const plotArea = {
      x: view.x + 6,
      y: Math.min(plotY, view.y + view.h - 80),
      w: Math.max(70, view.w - 12),
      h: 0,
    };
    plotArea.h = Math.max(80, view.y + view.h - plotArea.y);
    const cols = portrait ? 4 : 5;
    const rows = Math.ceil(20 / cols);
    const plots = [];
    for (let i = 0; i < 20; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const cw = plotArea.w / cols;
      const ch = plotArea.h / rows;
      plots.push({
        index: i,
        x: plotArea.x + cw * (c + 0.5),
        y: plotArea.y + ch * (r + 0.8),
        w: Math.max(26, Math.min(cw * 0.78, 128)),
        h: Math.max(12, Math.min(ch * 0.3, 32)),
        cellW: cw,
        cellH: ch,
      });
    }
    const rand = mulberry32(7);
    const tufts = Array.from({ length: portrait ? 18 : 28 }, () => ({
      x: view.x + rand() * view.w,
      y: canalTop + canalH + 8 + rand() * (h - canalTop - canalH - 10),
      s: 0.6 + rand() * 0.9,
    }));
    const clouds = Array.from({ length: 5 }, (_, i) => ({
      x: (i + 0.3) * (w / 4),
      y: 18 + (i % 3) * 22,
      s: 0.75 + (i % 3) * 0.25,
      v: 7 + i * 2,
    }));
    return {
      w, h, portrait, desktop, short, view, skyH, canalTop, canalH, house, plotArea, plots, cols, tufts, clouds,
      anchors: {
        flamingo: { x: view.x + view.w - 30, y: canalTop + canalH + (portrait ? 6 : 30) },
        hammock: { x: view.x + view.w * (portrait ? 0.58 : 0.72), y: canalTop + canalH - 2 },
        bath: { x: Math.min(view.x + view.w - 50, house.x + house.w + (portrait ? 8 : 34)), y: house.y + house.h - 2 },
        torchL: { x: plotArea.x + 18, y: plotArea.y + 4 },
        torchR: { x: plotArea.x + plotArea.w - 18, y: plotArea.y + 4 },
        pier: { x: view.x + view.w * 0.56, y: canalTop + canalH },
        iguana: { x: house.x + house.w * 0.45, y: house.y + house.h + 6 },
      },
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.max(2, rect.width);
    const h = Math.max(2, rect.height);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    layout = computeLayout(w, h);
    return layout;
  }

  function prepare(scene) {
    if (!layout) resize();
    lastScene = scene;
    const plots = scenePlots(scene);
    const visible = Math.max(1, plots.filter((plot) => plot && !plot.hidden).length);
    placePlots(layout, visible);
    return plots;
  }

  function render(scene) {
    const plots = prepare(scene);
    const { w, h } = layout;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const phase = phaseFromGameTime(scene.gameTime || 0);
    const night = nightAmount(phase);
    const dusk = Math.exp(-((phase - 0.54) ** 2) / 0.004) + Math.exp(-((phase - 0.9) ** 2) / 0.003);
    drawSky(ctx, layout, scene, phase, night, Math.min(1, dusk));
    drawFarShore(ctx, layout, night);
    drawCanal(ctx, layout, scene, night);
    drawSeawall(ctx, layout);
    drawLawn(ctx, layout, night, dusk);
    drawHouse(ctx, layout.house, night);
    if (scene.showcase || scene.decor?.hammock) drawHammock(ctx, layout, scene.time);
    if (scene.showcase || scene.decor?.birdbath) drawBath(ctx, layout, scene.time);
    for (let i = 0; i < plots.length; i++) drawBed(ctx, layout, plots[i], scene, i);
    if (scene.showcase || scene.decor?.torches) {
      drawTorch(ctx, layout.anchors.torchL.x, layout.anchors.torchL.y, scene.time, night);
      drawTorch(ctx, layout.anchors.torchR.x, layout.anchors.torchR.y, scene.time, night);
    }
    if (scene.showcase || scene.decor?.flamingo) drawFlamingo(ctx, layout.anchors.flamingo.x, layout.anchors.flamingo.y, scene.time);
    if (scene.lanai) drawLanai(ctx, layout, scene.time, night);
    drawWildlife(ctx, layout, scene, night);
    if (scene.helpers?.gecko > 0 && scene.gecko?.visible) drawGecko(ctx, scene.gecko.x, scene.gecko.y, scene.time);
    if (scene.showcase || scene.helpers?.butterfly > 0) {
      drawButterfly(ctx, layout.plotArea.x + layout.plotArea.w * 0.45, layout.plotArea.y + 16 + Math.sin(scene.time) * 10, 1.35, scene.time, 0);
    }
    if (scene.showcase || scene.helpers?.hummingbird > 0) drawHummingbird(ctx, layout, scene.time);
    drawAmbientButterflies(ctx, layout, scene.time, night);
    if (night > 0.25) drawFireflies(ctx, layout, scene.time, night);
    if (scene.rainbow > 0.02 && night < 0.45) drawRainbow(ctx, layout, scene.rainbow);
    if (scene.rainAmount > 0.02) drawRain(ctx, layout, scene.time, scene.rainAmount);
    drawParticles(ctx, scene.particles || []);
  }

  function hit(x, y) {
    if (!layout || !lastScene) return null;
    const plots = scenePlots(lastScene);
    for (let i = plots.length - 1; i >= 0; i--) {
      const info = plots[i];
      if (!info || info.hidden) continue;
      const p = layout.plots[i];
      const top = p.y - p.cellH * 0.86;
      const bot = p.y + Math.max(16, p.h);
      if (x >= p.x - p.w * 0.55 && x <= p.x + p.w * 0.55 && y >= top && y <= bot) return i;
    }
    return null;
  }

  return { resize, render, prepare, hit, layout: () => layout };
}

function placePlots(layout, count) {
  const n = Math.max(1, Math.min(20, count));
  let cols = 4;
  if (layout.short) cols = Math.min(6, Math.max(4, n));
  else if (layout.portrait) cols = 4;
  else if (n <= 12) cols = 4;
  else cols = 5;
  const rows = Math.ceil(n / cols);
  const maxH = layout.portrait ? 128 : layout.short ? 86 : 148;
  const cellW = layout.plotArea.w / cols;
  const cellH = Math.min(maxH, Math.max(36, layout.plotArea.h / rows));
  const gridH = cellH * rows;
  const top = layout.plotArea.y + Math.max(0, (layout.plotArea.h - gridH) * 0.22);
  const plots = [];
  for (let i = 0; i < 20; i++) {
    if (i >= n) {
      plots.push({ index: i, x: -1200, y: -1200, w: 24, h: 14, cellW: 24, cellH: 24 });
      continue;
    }
    const c = i % cols;
    const r = Math.floor(i / cols);
    plots.push({
      index: i,
      x: layout.plotArea.x + cellW * (c + 0.5),
      y: top + cellH * (r + 0.74),
      w: Math.max(30, Math.min(cellW * 0.82, 150)),
      h: Math.max(16, Math.min(cellH * 0.3, 40)),
      cellW,
      cellH,
    });
  }
  layout.plots = plots;
  const right = plots[Math.min(cols, n) - 1];
  layout.anchors.torchL = { x: plots[0].x - plots[0].w * 0.15, y: plots[0].y - plots[0].cellH * 0.72 };
  layout.anchors.torchR = { x: right.x + right.w * 0.15, y: right.y - right.cellH * 0.72 };
}

function scenePlots(scene) {
  if (scene.showcase) {
    return SHOWCASE.map(([id, growth], index) => ({
      index,
      plant: PLANTS_BY_ID[id],
      growth,
      water: 8,
      forSale: false,
      hidden: false,
    }));
  }
  return scene.plots || [];
}

function drawSky(ctx, layout, scene, phase, night, dusk) {
  const { w, skyH } = layout;
  const dayTop = [112, 196, 242];
  const dayHor = [255, 236, 198];
  const nightTop = [14, 20, 48];
  const nightHor = [68, 78, 128];
  const duskTop = [242, 132, 104];
  const duskHor = [255, 206, 156];
  let top = mix(dayTop, nightTop, night);
  let hor = mix(dayHor, nightHor, night);
  top = mix(top, duskTop, dusk * (1 - night * 0.35));
  hor = mix(hor, duskHor, dusk * 0.85);
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(skyH + 40, layout.canalTop + layout.canalH));
  g.addColorStop(0, rgb(top));
  g.addColorStop(1, rgb(hor));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, layout.h);

  if (night > 0.15) {
    ctx.globalAlpha = night;
    const rand = mulberry32(99);
    for (let i = 0; i < 28; i++) {
      const x = rand() * w;
      const y = rand() * skyH * 0.78;
      ctx.fillStyle = "#fff8e8";
      ctx.fillRect(x, y, rand() > 0.8 ? 2 : 1.2, rand() > 0.8 ? 2 : 1.2);
    }
    ctx.globalAlpha = 1;
  }

  const dayT = (phase - 0.08) / 0.5;
  if (night < 0.85) {
    const sx = layout.w * (0.16 + 0.68 * Math.max(0, Math.min(1, dayT)));
    const sy = skyH * (0.55 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) * 0.38);
    ctx.globalAlpha = 1 - night;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 70);
    glow.addColorStop(0, "rgba(255,244,210,0.95)");
    glow.addColorStop(1, "rgba(255,220,140,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6d2";
    ctx.beginPath();
    ctx.arc(sx, sy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    const mx = layout.w * 0.72;
    const my = skyH * 0.28;
    ctx.fillStyle = "#f4f0dd";
    ctx.beginPath();
    ctx.arc(mx, my, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(top);
    ctx.beginPath();
    ctx.arc(mx + 6, my - 3, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 0.9 - night * 0.55;
  for (const cloud of layout.clouds) {
    const x = ((cloud.x + scene.time * cloud.v) % (layout.w + 160)) - 80;
    drawCloud(ctx, x, cloud.y, cloud.s);
  }
  ctx.globalAlpha = 1;
  if (scene.sunsetLanai && night < 0.35) {
    ctx.fillStyle = "rgba(255, 168, 96, 0.18)";
    ctx.fillRect(0, 0, layout.w, Math.max(skyH, layout.canalTop + 20));
  }
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.ellipse(x, y, 28 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 22 * s, y + 4 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 20 * s, y + 6 * s, 18 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFarShore(ctx, layout, night) {
  const y = layout.canalTop + 8;
  ctx.fillStyle = night > 0.5 ? "#1c3a32" : "#2f6a45";
  ctx.beginPath();
  ctx.moveTo(0, y + 18);
  for (let x = 0; x <= layout.w; x += 28) {
    ctx.lineTo(x, y + Math.sin(x * 0.04) * 6);
  }
  ctx.lineTo(layout.w, y + 36);
  ctx.lineTo(0, y + 36);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const x = 30 + i * (layout.w / 7.2);
    drawDistantPalm(ctx, x, y + 16, 0.55 + (i % 3) * 0.12, night);
  }
}

function drawDistantPalm(ctx, x, y, s, night) {
  ctx.strokeStyle = night > 0.5 ? "#16352c" : "#21563a";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 6 * s, y - 16 * s, x - 2, y - 28 * s);
  ctx.stroke();
  ctx.strokeStyle = night > 0.5 ? "#1d4638" : "#2d7a4a";
  for (let i = 0; i < 5; i++) {
    const a = -2.4 + i * 0.55;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 28 * s);
    ctx.quadraticCurveTo(x + Math.cos(a) * 10 * s, y - 34 * s, x + Math.cos(a) * 18 * s, y - 26 * s + Math.sin(a) * 6);
    ctx.stroke();
  }
}

function drawCanal(ctx, layout, scene, night) {
  const { canalTop, canalH, w } = layout;
  const g = ctx.createLinearGradient(0, canalTop, 0, canalTop + canalH);
  if (night > 0.5) {
    g.addColorStop(0, "#243e58");
    g.addColorStop(1, "#1a3148");
  } else {
    g.addColorStop(0, "#7ed0d6");
    g.addColorStop(1, "#3aa0b0");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, canalTop, w, canalH);
  ctx.strokeStyle = night > 0.5 ? "rgba(180,210,230,0.25)" : "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const y = canalTop + 10 + i * (canalH / 4.5);
    ctx.beginPath();
    const shift = Math.sin(scene.time * 0.8 + i) * 10;
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 24) {
      ctx.lineTo(x, y + Math.sin(x * 0.05 + scene.time * 1.4 + i) * 2 + shift * 0.05);
    }
    ctx.stroke();
  }
  const showManatee = scene.showcase || (scene.visitors || []).some((v) => v.kind === "manatee");
  if (showManatee) {
    const bob = Math.sin(scene.time * 0.8) * 2;
    drawManatee(ctx, layout.anchors.pier.x - 70, canalTop + canalH * 0.62 + bob);
  }
}

function drawManatee(ctx, x, y) {
  ctx.fillStyle = "#8d9aa6";
  ctx.beginPath();
  ctx.ellipse(x, y, 28, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 24, y - 2, 12, 9, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#b7c2cb";
  ctx.beginPath();
  ctx.ellipse(x - 2, y + 2, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5e6b76";
  ctx.beginPath();
  ctx.ellipse(x - 22, y + 2, 8, 6, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#243038";
  ctx.beginPath();
  ctx.arc(x + 30, y - 4, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6d7b86";
  ctx.beginPath();
  ctx.arc(x + 34, y - 1, 1.1, 0, Math.PI * 2);
  ctx.arc(x + 37, y - 1, 1.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeawall(ctx, layout) {
  const y = layout.canalTop + layout.canalH - 4;
  ctx.fillStyle = "#d9d3c8";
  ctx.fillRect(0, y, layout.w, 12);
  ctx.fillStyle = "#c3bbae";
  for (let x = 0; x < layout.w; x += 28) {
    ctx.fillRect(x, y, 2, 12);
  }
  ctx.fillStyle = "#b7c7bf";
  const pier = layout.anchors.pier;
  ctx.fillRect(pier.x, y - 2, 46, 8);
  ctx.fillStyle = "#8d6a45";
  ctx.fillRect(pier.x + 4, y - 10, 4, 14);
  ctx.fillRect(pier.x + 38, y - 10, 4, 14);
}

function drawLawn(ctx, layout, night, dusk) {
  const y = layout.canalTop + layout.canalH + 6;
  const g = ctx.createLinearGradient(0, y, 0, layout.h);
  g.addColorStop(0, "#8fce67");
  g.addColorStop(1, "#67a84a");
  ctx.fillStyle = g;
  ctx.fillRect(0, y, layout.w, layout.h - y);
  ctx.fillStyle = "rgba(255, 214, 140, " + (0.16 * Math.min(1, dusk)) + ")";
  ctx.fillRect(0, y, layout.w, layout.h - y);
  ctx.fillStyle = "rgba(18, 28, 60, " + (0.28 * night) + ")";
  ctx.fillRect(0, y, layout.w, layout.h - y);
  for (const tuft of layout.tufts) {
    if (tuft.y < y + 4 || tuft.y > layout.h - 6) continue;
    ctx.strokeStyle = night > 0.6 ? "#2f6a3e" : "#3e8a45";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.quadraticCurveTo(tuft.x - 4 * tuft.s, tuft.y - 8 * tuft.s, tuft.x - 2, tuft.y - 12 * tuft.s);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.quadraticCurveTo(tuft.x + 5 * tuft.s, tuft.y - 9 * tuft.s, tuft.x + 3, tuft.y - 13 * tuft.s);
    ctx.stroke();
  }
}

function drawHouse(ctx, house, night) {
  const { x, y, w, h } = house;
  ctx.fillStyle = "#f2c3a2";
  roundRect(ctx, x, y + h * 0.32, w, h * 0.68, 5);
  ctx.fill();
  ctx.fillStyle = "#e7b08a";
  ctx.fillRect(x, y + h * 0.78, w, h * 0.22);
  ctx.fillStyle = "#f6f3ee";
  ctx.beginPath();
  ctx.moveTo(x - 8, y + h * 0.36);
  ctx.lineTo(x + w * 0.5, y + 2);
  ctx.lineTo(x + w + 8, y + h * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e3d5c8";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#1f8a86";
  roundRect(ctx, x + w * 0.4, y + h * 0.55, Math.max(10, w * 0.2), h * 0.42, 3);
  ctx.fill();
  const glow = night > 0.35;
  paintWindow(ctx, x + w * 0.12, y + h * 0.46, w * 0.16, h * 0.18, glow);
  paintWindow(ctx, x + w * 0.68, y + h * 0.46, w * 0.16, h * 0.18, glow);
  ctx.fillStyle = "#6aaa58";
  ctx.beginPath();
  ctx.ellipse(x - 4, y + h * 0.92, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintWindow(ctx, x, y, w, h, glow) {
  ctx.fillStyle = glow ? "#ffd27a" : "#e7f7ff";
  roundRect(ctx, x, y, Math.max(8, w), Math.max(8, h), 2);
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (glow) {
    ctx.fillStyle = "rgba(255, 196, 110, 0.28)";
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.max(w, h), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBed(ctx, layout, info, scene, index) {
  if (!info || info.hidden) return;
  const bed = layout.plots[index];
  if (!bed) return;
  const selected = scene.selected === index;
  ctx.fillStyle = "rgba(90, 58, 32, 0.18)";
  roundRect(ctx, bed.x - bed.w / 2 + 2, bed.y - bed.h / 2 + 3, bed.w, bed.h, 7);
  ctx.fill();
  ctx.fillStyle = info.forSale ? "#c4a27a" : "#b5835a";
  roundRect(ctx, bed.x - bed.w / 2, bed.y - bed.h / 2, bed.w, bed.h, 7);
  ctx.fill();
  ctx.fillStyle = info.forSale ? "#9bbb72" : info.water > 0 ? "#5c3b2c" : "#7a4e34";
  roundRect(ctx, bed.x - bed.w / 2 + 3, bed.y - bed.h / 2 + 3, bed.w - 6, bed.h - 6, 5);
  ctx.fill();
  if (info.water > 0 && !info.forSale) {
    ctx.fillStyle = "rgba(150, 198, 214, 0.28)";
    roundRect(ctx, bed.x - bed.w / 2 + 5, bed.y - bed.h / 2 + 4, bed.w - 10, bed.h * 0.45, 4);
    ctx.fill();
  }
  if (selected) {
    ctx.strokeStyle = "#fff7e8";
    ctx.lineWidth = 2;
    roundRect(ctx, bed.x - bed.w / 2 - 2, bed.y - bed.h / 2 - 2, bed.w + 4, bed.h + 4, 8);
    ctx.stroke();
  }
  if (info.forSale) {
    drawSign(ctx, bed.x, bed.y - bed.h, info.cost);
    return;
  }
  if (info.plant) {
    const unit = Math.max(16, Math.min(bed.w * 0.78, bed.cellH * 0.7));
    drawPlant(ctx, info.plant, info.growth, bed.x, bed.y - 2, unit, scene.time || 0, index, info.water > 0, scene.reduceMotion, info.heirloom);
  }
}

function drawSign(ctx, x, y, cost) {
  ctx.fillStyle = "#8d5a34";
  ctx.fillRect(x - 1.5, y - 8, 3, 16);
  ctx.fillStyle = "#f3e2c4";
  roundRect(ctx, x - 18, y - 28, 36, 18, 3);
  ctx.fill();
  ctx.fillStyle = "#6a3e22";
  ctx.font = "700 10px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(formatCoins(cost || 0), x, y - 19);
}

function drawPlant(ctx, plant, growth, x, y, unit, time, index, watered, reduce, heirloom) {
  const g = Math.max(0, Math.min(1, growth));
  const ripe = growth >= 1;
  const amp = (reduce ? 0.012 : 0.05) * (0.35 + g);
  const sway = Math.sin(time * 1.45 + index * 0.9) * amp;
  const colors = pal(plant);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(40, 70, 30, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, 3, unit * 0.55, unit * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(sway);
  if (!watered && g > 0.05 && g < 1) ctx.translate(0, unit * 0.04);
  if (g < 0.16) drawSprout(ctx, unit, colors.leaf);
  else if (plant.kind === "herb") drawHerb(ctx, plant, colors, g, unit, time, index);
  else if (plant.kind === "flower") drawFlower(ctx, plant, colors, g, unit);
  else if (plant.kind === "shrub") drawShrub(ctx, plant, colors, g, unit);
  else if (plant.kind === "rosette") drawRosette(ctx, plant, colors, g, unit);
  else if (plant.kind === "orchid") drawOrchid(ctx, colors, g, unit);
  else if (plant.kind === "vine") drawVine(ctx, plant, colors, g, unit);
  else if (plant.kind === "palm") drawPalm(ctx, plant, colors, g, unit);
  else drawTree(ctx, plant, colors, g, unit);
  ctx.restore();
  if (heirloom && g > 0.2) {
    ctx.strokeStyle = "rgba(212, 160, 48, 0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y - unit * 0.7, unit * 0.62, unit * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ripe) drawReadyMark(ctx, x, y - unit * 1.7 - 8, time + index);
  else if (!watered && g >= 0.16 && g < 1) drawThirst(ctx, x, y - unit * 1.15, time);
}

function drawSprout(ctx, unit, color) {
  ctx.strokeStyle = "#2f6b38";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -unit * 0.45);
  ctx.stroke();
  leaf(ctx, 0, -unit * 0.4, unit * 0.28, unit * 0.12, -0.8, color);
  leaf(ctx, 0, -unit * 0.4, unit * 0.28, unit * 0.12, 0.8, color);
}

function leaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len * 0.45, 0, len * 0.5, wid, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(len * 0.8, 0);
  ctx.stroke();
  ctx.restore();
}

function stem(ctx, h, bend = 0) {
  ctx.strokeStyle = "#2c6a38";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(bend, -h * 0.55, bend * 0.4, -h);
  ctx.stroke();
}

function drawHerb(ctx, plant, colors, g, unit) {
  const h = unit * (0.7 + g * 0.8);
  const sprigs = plant.id === "rosemary" ? 4 : 3;
  for (let i = 0; i < sprigs; i++) {
    const x = (i - (sprigs - 1) / 2) * unit * 0.28;
    stem(ctx, h * (0.75 + (i % 2) * 0.2), x);
    if (plant.id === "rosemary") {
      ctx.strokeStyle = colors.leaf;
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) {
        const yy = -h * (0.25 + k * 0.12);
        ctx.beginPath();
        ctx.moveTo(x * 0.4, yy);
        ctx.lineTo(x * 0.4 + unit * 0.18, yy - 3);
        ctx.moveTo(x * 0.4, yy);
        ctx.lineTo(x * 0.4 - unit * 0.18, yy - 2);
        ctx.stroke();
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const yy = -h * (0.35 + k * 0.18);
        const wide = plant.id === "mint" ? unit * 0.16 : unit * 0.13;
        leaf(ctx, x * 0.35, yy, unit * 0.32, wide, k % 2 ? 0.7 : -0.7, k % 2 ? colors.leaf : colors.leaf2);
      }
    }
  }
}

function bloomHead(ctx, x, y, r, colors, petals) {
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? colors.bloom2 : colors.bloom;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.32, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colors.center;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, plant, colors, g, unit) {
  const h = unit * (0.9 + g);
  stem(ctx, h, unit * 0.05);
  leaf(ctx, 0, -h * 0.35, unit * 0.4, unit * 0.14, -1.1, colors.leaf);
  leaf(ctx, 2, -h * 0.5, unit * 0.34, unit * 0.12, 1, colors.leaf);
  if (g < 0.45) return;
  const y = -h;
  if (plant.id === "sunflower") {
    const r = unit * (0.28 + g * 0.28);
    bloomHead(ctx, 0, y, r, colors, 14);
    ctx.fillStyle = colors.center;
    ctx.beginPath();
    ctx.arc(0, y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (plant.id === "marigold") {
    for (let i = 3; i >= 0; i--) {
      ctx.fillStyle = i % 2 ? colors.bloom2 : colors.bloom;
      ctx.beginPath();
      ctx.arc(0, y, unit * (0.12 + i * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (plant.id === "bird") {
    ctx.fillStyle = colors.bloom;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.1, y);
    ctx.lineTo(unit * 0.55, y - unit * 0.12);
    ctx.lineTo(-unit * 0.05, y + unit * 0.05);
    ctx.fill();
    ctx.fillStyle = colors.bloom2;
    ctx.beginPath();
    ctx.moveTo(-unit * 0.05, y);
    ctx.lineTo(unit * 0.35, y + unit * 0.16);
    ctx.lineTo(-unit * 0.05, y + unit * 0.05);
    ctx.fill();
  } else {
    bloomHead(ctx, 0, y, unit * 0.28, colors, plant.id === "pentas" ? 5 : 6);
  }
}

function drawShrub(ctx, plant, colors, g, unit) {
  if (plant.id === "croton") {
    const cycle = [colors.leaf, colors.leaf2, "#2f8a45", "#f2d15a"];
    for (let i = 0; i < 7; i++) {
      leaf(ctx, 0, -unit * 0.2, unit * (0.4 + g * 0.35), unit * 0.16, -2.4 + i * 0.55, cycle[i % cycle.length]);
    }
    return;
  }
  const blobs = 4 + Math.floor(g * 2);
  for (let i = 0; i < blobs; i++) {
    const ang = -Math.PI + (i / (blobs - 1 || 1)) * Math.PI;
    const rad = unit * (0.25 + g * 0.35);
    ctx.fillStyle = i % 2 ? colors.leaf2 : colors.leaf;
    ctx.beginPath();
    ctx.ellipse(Math.cos(ang) * rad * 0.7, -unit * 0.35 + Math.sin(ang) * rad * 0.25, unit * 0.28, unit * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (g < 0.58) return;
  const count = g >= 1 ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const x = (i - 1) * unit * 0.32;
    const y = -unit * (0.55 + (i % 2) * 0.12);
    if (plant.id === "hibiscus" || plant.id === "gardenia") bloomHead(ctx, x, y, unit * 0.22, colors, 5);
    else if (plant.id === "croton") {
      /* leaves are the show */
    } else {
      ctx.fillStyle = colors.bloom;
      ctx.beginPath();
      ctx.arc(x, y, unit * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors.bloom2;
      ctx.beginPath();
      ctx.arc(x + 2, y - 2, unit * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRosette(ctx, plant, colors, g, unit) {
  const n = plant.id === "aloe" ? 8 : 10;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 0.95 + (i / (n - 1)) * Math.PI * 0.95;
    const len = unit * (0.45 + g * 0.55);
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? colors.leaf2 : colors.leaf;
    ctx.beginPath();
    ctx.ellipse(len * 0.45, 0, len * 0.48, unit * (plant.id === "aloe" ? 0.1 : 0.14), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (plant.id === "bromeliad" && g > 0.6) {
    ctx.fillStyle = colors.bloom;
    ctx.beginPath();
    ctx.ellipse(0, -unit * 0.05, unit * 0.16, unit * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrchid(ctx, colors, g, unit) {
  leaf(ctx, -2, -2, unit * 0.7, unit * 0.16, 0.4, colors.leaf);
  leaf(ctx, 2, -2, unit * 0.7, unit * 0.16, 2.6, colors.leaf);
  const h = unit * (0.8 + g);
  stem(ctx, h, 0);
  if (g < 0.5) return;
  const flowers = g >= 1 ? 3 : 2;
  for (let i = 0; i < flowers; i++) {
    const y = -h * (0.45 + i * 0.22);
    bloomHead(ctx, i % 2 ? 6 : -4, y, unit * 0.16, colors, 5);
    ctx.fillStyle = colors.bloom2;
    ctx.beginPath();
    ctx.ellipse(i % 2 ? 6 : -4, y + unit * 0.08, unit * 0.07, unit * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVine(ctx, plant, colors, g, unit) {
  const h = unit * (0.9 + g * 0.7);
  ctx.strokeStyle = "#c4a27a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-unit * 0.35, 0);
  ctx.lineTo(-unit * 0.35, -h);
  ctx.moveTo(unit * 0.35, 0);
  ctx.lineTo(unit * 0.35, -h);
  ctx.moveTo(-unit * 0.35, -h * 0.45);
  ctx.lineTo(unit * 0.35, -h * 0.45);
  ctx.stroke();
  ctx.strokeStyle = colors.leaf;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-unit * 0.3, 0);
  ctx.bezierCurveTo(-unit * 0.1, -h * 0.3, unit * 0.2, -h * 0.5, 0, -h * 0.85);
  ctx.stroke();
  if (g > 0.4) {
    leaf(ctx, -unit * 0.1, -h * 0.35, unit * 0.28, unit * 0.12, -0.6, colors.leaf);
    leaf(ctx, unit * 0.12, -h * 0.6, unit * 0.28, unit * 0.12, 0.8, colors.leaf);
  }
  if (g > 0.62) {
    const n = g >= 1 ? 3 : 2;
    for (let i = 0; i < n; i++) bloomHead(ctx, (i - 1) * unit * 0.22, -h * (0.4 + i * 0.18), unit * 0.14, colors, plant.id === "passion" ? 5 : 4);
  }
  if (plant.id === "passion" && g >= 1) {
    ctx.fillStyle = colors.fruit;
    ctx.beginPath();
    ctx.arc(unit * 0.2, -h * 0.25, unit * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, plant, colors, g, unit) {
  const h = unit * (0.7 + g * 1.15);
  ctx.fillStyle = "#8a5a3c";
  roundRect(ctx, -unit * 0.08, -h * 0.55, unit * 0.16, h * 0.55, 3);
  ctx.fill();
  const canopy = unit * (0.35 + g * 0.45);
  ctx.fillStyle = colors.leaf;
  ctx.beginPath();
  ctx.arc(0, -h * 0.62, canopy, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(colors.leaf, 0.12);
  ctx.beginPath();
  ctx.arc(-canopy * 0.35, -h * 0.75, canopy * 0.72, 0, Math.PI * 2);
  ctx.fill();
  if (plant.id === "seagrape") {
    ctx.fillStyle = colors.leaf2;
    ctx.beginPath();
    ctx.arc(canopy * 0.4, -h * 0.5, canopy * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const floral = plant.id === "plumeria" || plant.id === "poinciana";
  if (g > 0.72 && floral) {
    for (let i = 0; i < 4; i++) {
      bloomHead(ctx, Math.cos(i) * canopy * 0.4, -h * 0.62 + Math.sin(i * 2) * canopy * 0.3, unit * 0.12, colors, 5);
    }
  } else if (g > 0.8 && plant.fruit) {
    ctx.fillStyle = colors.fruit;
    for (let i = 0; i < (g >= 1 ? 4 : 2); i++) {
      ctx.beginPath();
      ctx.arc(-canopy * 0.3 + i * canopy * 0.28, -h * 0.5 + (i % 2) * 6, unit * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPalm(ctx, plant, colors, g, unit) {
  const h = unit * (0.9 + g * 1.5);
  ctx.strokeStyle = "#b88858";
  ctx.lineWidth = Math.max(3, unit * 0.12);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(unit * 0.2, -h * 0.45, 0, -h);
  ctx.stroke();
  const fronds = 6;
  for (let i = 0; i < fronds; i++) {
    const a = -2.6 + (i / (fronds - 1)) * 2.4;
    ctx.strokeStyle = i % 2 ? colors.leaf2 : colors.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(Math.cos(a) * unit * 0.4, -h - unit * 0.15, Math.cos(a) * unit * 0.85, -h + Math.sin(a) * unit * 0.15);
    ctx.stroke();
  }
  if (g >= 0.85) {
    ctx.fillStyle = colors.fruit;
    const n = plant.id === "banana" ? 4 : 3;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      if (plant.id === "banana") {
        ctx.ellipse(unit * 0.08, -h + 8 + i * 3, unit * 0.16, unit * 0.06, 0.5, 0, Math.PI * 2);
      } else {
        ctx.arc(-4 + i * 6, -h + unit * 0.18, unit * 0.09, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }
}

function drawReadyMark(ctx, x, y, time) {
  const bob = Math.sin(time * 4) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c48a16";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#fff6d0";
  ctx.beginPath();
  ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawThirst(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 2;
  ctx.strokeStyle = "#3d8eb5";
  ctx.fillStyle = "rgba(126, 200, 227, 0.85)";
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 3.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawFlamingo(ctx, x, y, time) {
  const bob = Math.sin(time * 1.6) * 1.2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = "#d7d2cc";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, 28);
  ctx.stroke();
  ctx.fillStyle = "#ff8eaf";
  ctx.beginPath();
  ctx.ellipse(-2, 0, 12, 7, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd0de";
  ctx.beginPath();
  ctx.ellipse(-4, -1, 6, 3, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff8eaf";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, -2);
  ctx.quadraticCurveTo(14, -16, 8, -20);
  ctx.stroke();
  ctx.fillStyle = "#ff8eaf";
  ctx.beginPath();
  ctx.arc(8, -21, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#243028";
  ctx.beginPath();
  ctx.arc(9, -22, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.moveTo(11, -21);
  ctx.lineTo(17, -20);
  ctx.lineTo(11, -19);
  ctx.fill();
  ctx.strokeStyle = "#f08aa8";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2, 6);
  ctx.lineTo(-2, 16);
  ctx.moveTo(2, 6);
  ctx.lineTo(4, 16);
  ctx.stroke();
  ctx.restore();
}

function drawLanai(ctx, layout, time, night) {
  const house = layout.house;
  ctx.fillStyle = "#e7d3b0";
  roundRect(ctx, house.x + 4, house.y + house.h - 6, 28, 8, 2);
  ctx.fill();
  ctx.fillStyle = "#f0a202";
  roundRect(ctx, house.x + house.w - 36, house.y + house.h - 18, 22, 14, 3);
  ctx.fill();
  ctx.strokeStyle = "#c48a16";
  ctx.lineWidth = 1;
  ctx.stroke();
  const chimeX = layout.anchors.bath.x + 24;
  const chimeY = layout.anchors.bath.y - 28;
  ctx.strokeStyle = "#d7c4a3";
  ctx.beginPath();
  ctx.moveTo(chimeX - 8, chimeY);
  ctx.lineTo(chimeX + 8, chimeY);
  ctx.moveTo(chimeX - 5, chimeY);
  ctx.lineTo(chimeX - 6, chimeY + 10 + Math.sin(time * 2) * 1.5);
  ctx.moveTo(chimeX + 4, chimeY);
  ctx.lineTo(chimeX + 6, chimeY + 12);
  ctx.stroke();
  ctx.fillStyle = "#f4efe6";
  roundRect(ctx, layout.anchors.pier.x - 18, layout.anchors.pier.y - 16, 16, 18, 3);
  ctx.fill();
  const glow = night > 0.4 ? 0.9 : 0.35;
  ctx.fillStyle = `rgba(255, 214, 120, ${glow})`;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(layout.view.x + 30 + i * 28, layout.canalTop + layout.canalH + 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHammock(ctx, layout, time) {
  const a = layout.anchors.hammock;
  const sag = 10 + Math.sin(time * 0.8) * 1.5;
  ctx.strokeStyle = "#8d6a45";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(a.x - 34, a.y + 26);
  ctx.lineTo(a.x - 34, a.y);
  ctx.moveTo(a.x + 34, a.y + 26);
  ctx.lineTo(a.x + 34, a.y);
  ctx.stroke();
  ctx.strokeStyle = "#f2d3b4";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(a.x - 32, a.y);
  ctx.quadraticCurveTo(a.x, a.y + sag, a.x + 32, a.y);
  ctx.stroke();
  ctx.strokeStyle = "#e07a5f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x - 28, a.y + 2);
  ctx.quadraticCurveTo(a.x, a.y + sag - 2, a.x + 28, a.y + 2);
  ctx.stroke();
}

function drawBath(ctx, layout, time) {
  const b = layout.anchors.bath;
  ctx.fillStyle = "#d9d3c8";
  ctx.fillRect(b.x - 4, b.y - 16, 8, 22);
  ctx.fillStyle = "#e7e2d8";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y - 18, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8fd0e0";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y - 19, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath();
  ctx.arc(b.x - 3 + Math.sin(time) * 2, b.y - 20, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawTorch(ctx, x, y, time, night) {
  ctx.fillStyle = "#c4a15b";
  ctx.fillRect(x - 2, y - 6, 4, 28);
  const flick = 1 + Math.sin(time * 14 + x) * 0.12;
  const h = 12 * flick;
  ctx.fillStyle = night > 0.3 ? "#ffb703" : "#ff8a2a";
  ctx.beginPath();
  ctx.ellipse(x, y - 10, 5 * flick, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.ellipse(x, y - 8, 2.4, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  if (night > 0.3) {
    ctx.fillStyle = "rgba(255, 170, 60, 0.18)";
    ctx.beginPath();
    ctx.arc(x, y - 8, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWildlife(ctx, layout, scene, night) {
  const visitors = scene.visitors || [];
  const heron = scene.showcase || visitors.some((v) => v.kind === "heron");
  const iguana = scene.showcase || visitors.some((v) => v.kind === "iguana");
  if (heron && night < 0.85) drawHeron(ctx, layout.anchors.pier.x + 18, layout.anchors.pier.y - 2, scene.time);
  if (iguana) drawIguana(ctx, layout.anchors.iguana.x, layout.anchors.iguana.y, scene.time);
}

function drawHeron(ctx, x, y, time) {
  const step = Math.sin(time * 0.7) * 1;
  ctx.strokeStyle = "#e7d7b8";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 3, y);
  ctx.lineTo(x - 3, y + 18);
  ctx.moveTo(x + 3, y);
  ctx.lineTo(x + 3 + step, y + 18);
  ctx.stroke();
  ctx.fillStyle = "#8aa4b5";
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 7, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8aa4b5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 16);
  ctx.quadraticCurveTo(x + 10, y - 26, x + 8, y - 32);
  ctx.stroke();
  ctx.fillStyle = "#dfe7ee";
  ctx.beginPath();
  ctx.arc(x + 8, y - 33, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 33);
  ctx.lineTo(x + 18, y - 32);
  ctx.lineTo(x + 10, y - 31);
  ctx.fill();
  ctx.fillStyle = "#243038";
  ctx.beginPath();
  ctx.arc(x + 9, y - 34, 0.7, 0, Math.PI * 2);
  ctx.fill();
}

function drawIguana(ctx, x, y, time) {
  const bob = Math.sin(time * 1.2) * 0.6;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "#9aa892";
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7f9474";
  ctx.beginPath();
  ctx.ellipse(12, -2, 6, 4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6f8a62";
  ctx.beginPath();
  ctx.moveTo(-2, -5);
  for (let i = 0; i < 5; i++) ctx.lineTo(-6 + i * 3, -9 - (i % 2));
  ctx.lineTo(8, -4);
  ctx.fill();
  ctx.strokeStyle = "#6f8a62";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, 1);
  ctx.quadraticCurveTo(-18, 4, -22, 8);
  ctx.stroke();
  ctx.fillStyle = "#243028";
  ctx.beginPath();
  ctx.arc(15, -3, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGecko(ctx, x, y, time) {
  const wiggle = Math.sin(time * 6) * 2;
  ctx.save();
  ctx.translate(x + wiggle, y);
  ctx.fillStyle = "#8dce72";
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d7f5c4";
  ctx.beginPath();
  ctx.ellipse(1, 1, 6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8dce72";
  ctx.beginPath();
  ctx.arc(9, -1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#243028";
  ctx.beginPath();
  ctx.arc(9.2, -2, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#67a456";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.quadraticCurveTo(-12, 6, -14, 2);
  ctx.stroke();
  ctx.restore();
}

function drawButterfly(ctx, x, y, scale, time, tint) {
  const flap = Math.sin(time * 8 + tint) * 0.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = tint % 2 ? "#ffd0e4" : "#c9b6ff";
  ctx.beginPath();
  ctx.ellipse(-6, flap * 4, 7, 5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(6, flap * 4, 7, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f7f3ea";
  ctx.fillRect(-1, -4, 2, 10);
  ctx.restore();
}

function drawAmbientButterflies(ctx, layout, time, night) {
  if (night > 0.65) return;
  for (let i = 0; i < 3; i++) {
    const span = Math.max(40, layout.view.w);
    const x = layout.view.x + ((time * 22 + i * span * 0.37) % span);
    const y = layout.canalTop + layout.canalH + 24 + Math.sin(time * 1.3 + i * 2) * 18 + i * 10;
    drawButterfly(ctx, x, y, 0.85, time, i);
  }
}

function drawHummingbird(ctx, layout, time) {
  const area = layout.plotArea;
  const x = area.x + area.w * (0.35 + 0.3 * Math.sin(time * 0.9));
  const y = area.y + 18 + Math.sin(time * 2.6) * 14;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(120, 190, 170, 0.35)";
  ctx.beginPath();
  ctx.ellipse(-6, Math.sin(time * 30) * 2, 8, 3, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3d8f78";
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 3.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e25b78";
  ctx.beginPath();
  ctx.arc(4, -2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#243028";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(6, -1);
  ctx.lineTo(14, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFireflies(ctx, layout, time, night) {
  ctx.globalAlpha = Math.min(1, night);
  for (let i = 0; i < 10; i++) {
    const x = layout.view.x + ((i * 97 + Math.sin(time * 0.4 + i) * 30) % layout.view.w);
    const y = layout.canalTop + layout.canalH + 20 + ((i * 53 + time * 12) % Math.max(30, layout.view.h - 40));
    const tw = 0.35 + Math.sin(time * 3 + i) * 0.35;
    ctx.fillStyle = `rgba(214, 240, 170, ${0.3 + tw})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRainbow(ctx, layout, amount) {
  const colors = ["#f0a0b4", "#f2c14e", "#d6e27a", "#8fd0b4", "#9ec9f0"];
  ctx.globalAlpha = 0.28 * amount;
  colors.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(layout.w * 0.68, layout.skyH * 0.95, 46 + i * 7, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

function drawRain(ctx, layout, time, amount) {
  ctx.strokeStyle = `rgba(220, 236, 246, ${0.35 + amount * 0.3})`;
  ctx.lineWidth = 1.3;
  const count = Math.floor(28 + amount * 40);
  for (let i = 0; i < count; i++) {
    const x = (i * 83 + time * 260) % (layout.w + 30) - 15;
    const y = (i * 47 + time * 460) % (layout.h + 20) - 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 2, y + 11);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, Math.min(1, p.life / (p.max || 1)));
    ctx.globalAlpha = a;
    if (p.type === "coin") {
      ctx.fillStyle = "#f2c14e";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff3c4";
      ctx.beginPath();
      ctx.arc(p.x - 1.5, p.y - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "text") {
      ctx.font = "700 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#1d4a32";
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = "#fffaf0";
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.type === "spark") {
      ctx.fillStyle = p.color || "#fff6c8";
      ctx.fillRect(p.x, p.y, 3, 3);
    } else if (p.type === "drop") {
      ctx.fillStyle = "#8fd0e8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "petal") {
      ctx.fillStyle = p.color || "#f3b7c8";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 4, 2.2, p.rot || 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
