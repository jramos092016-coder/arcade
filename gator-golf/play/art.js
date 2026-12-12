/* Gator Golf drawing. All art is canvas code. Coordinates match sim.js (360x560). */
(function (root) {
  const TAU = Math.PI * 2;
  let motionReduced = false;
  let palette = "swamp";
  function setReduced(v) { motionReduced = !!v; }
  function setPalette(name) { palette = name === "cove" ? "cove" : "swamp"; }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function paintCourseStatic(ctx, level, index, mode) {
    const W = 360, H = 560;
    const fine = mode !== "mini";
    const rng = mulberry32(1000 + index * 17);

    const cove = palette === "cove";
    ctx.fillStyle = cove ? "#3f8f86" : "#5aaa48";
    ctx.fillRect(0, 0, W, H);

    const stripe = 22;
    for (let x = 0; x < W; x += stripe) {
      const even = Math.round(x / stripe) % 2 === 0;
      const g = ctx.createLinearGradient(x, 0, x + stripe, 0);
      if (cove && even) {
        g.addColorStop(0, "#3a8f7a");
        g.addColorStop(0.5, "#4ea890");
        g.addColorStop(1, "#357e6c");
      } else if (cove) {
        g.addColorStop(0, "#2f6f62");
        g.addColorStop(0.5, "#3d8878");
        g.addColorStop(1, "#2a655a");
      } else if (even) {
        g.addColorStop(0, "#63b552");
        g.addColorStop(0.5, "#78c866");
        g.addColorStop(1, "#62b350");
      } else {
        g.addColorStop(0, "#4f9e40");
        g.addColorStop(0.5, "#58a848");
        g.addColorStop(1, "#4a963c");
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, stripe + 0.6, H);
    }

    const sheen = ctx.createLinearGradient(0, 0, 0, H);
    sheen.addColorStop(0, "rgba(255,255,255,0.07)");
    sheen.addColorStop(0.45, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(0,30,0,0.08)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);

    const specks = fine ? 5200 : 700;
    for (let i = 0; i < specks; i++) {
      const x = rng() * W;
      const y = rng() * H;
      ctx.fillStyle = rng() > 0.55 ? "rgba(255,255,255,0.16)" : "rgba(20,55,16,0.16)";
      ctx.fillRect(x, y, fine ? 1.1 : 1.4, rng() > 0.5 ? 2.2 : 1.1);
    }

    fringe(ctx, W, H);
    const decor = buildDecor(level, index);
    for (const item of decor) {
      if (item.type === "tuft") tuft(ctx, item.x, item.y, item.s);
      else if (item.type === "flower") flower(ctx, item.x, item.y, item.s, item.hue);
    }

    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(16,40,10,0.16)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    return decor;
  }

  function fringe(ctx, W, H) {
    const edge = (gradFactory, x, y, w, h) => {
      ctx.fillStyle = gradFactory();
      ctx.fillRect(x, y, w, h);
    };
    edge(() => {
      const g = ctx.createLinearGradient(0, 0, 32, 0);
      g.addColorStop(0, "rgba(24,72,22,0.55)");
      g.addColorStop(1, "rgba(24,72,22,0)");
      return g;
    }, 0, 0, 32, H);
    edge(() => {
      const g = ctx.createLinearGradient(W, 0, W - 32, 0);
      g.addColorStop(0, "rgba(24,72,22,0.55)");
      g.addColorStop(1, "rgba(24,72,22,0)");
      return g;
    }, W - 32, 0, 32, H);
    edge(() => {
      const g = ctx.createLinearGradient(0, 0, 0, 28);
      g.addColorStop(0, "rgba(24,72,22,0.5)");
      g.addColorStop(1, "rgba(24,72,22,0)");
      return g;
    }, 0, 0, W, 28);
    edge(() => {
      const g = ctx.createLinearGradient(0, H, 0, H - 28);
      g.addColorStop(0, "rgba(24,72,22,0.5)");
      g.addColorStop(1, "rgba(24,72,22,0)");
      return g;
    }, 0, H - 28, W, 28);

    const rng = mulberry32(77);
    for (let i = 0; i < 160; i++) {
      const side = i % 4;
      let x, y, dx, dy;
      if (side === 0) { x = rng() * W; y = rng() * 16; dx = (rng() - 0.5) * 6; dy = -1; }
      else if (side === 1) { x = rng() * W; y = H - rng() * 16; dx = (rng() - 0.5) * 6; dy = 1; }
      else if (side === 2) { x = rng() * 14; y = rng() * H; dx = -1; dy = (rng() - 0.5) * 6; }
      else { x = W - rng() * 14; y = rng() * H; dx = 1; dy = (rng() - 0.5) * 6; }
      const h = 7 + rng() * 11;
      ctx.strokeStyle = rng() > 0.4 ? "#347a30" : "#1f5524";
      ctx.lineWidth = 1.15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dx * 3, y + dy * h * 0.45, x + dx * 5, y + dy * h);
      ctx.stroke();
    }
  }

  function blocked(x, y, level) {
    if (Math.hypot(x - level.h[0], y - level.h[1]) < 34) return true;
    if (Math.hypot(x - level.s[0], y - level.s[1]) < 26) return true;
    for (const w of level.w) {
      if (x > w[0] - 10 && x < w[0] + w[2] + 10 && y > w[1] - 10 && y < w[1] + w[3] + 10) return true;
    }
    for (const s of level.sd) {
      if (x > s[0] - 8 && x < s[0] + s[2] + 8 && y > s[1] - 8 && y < s[1] + s[3] + 8) return true;
    }
    for (const g of level.g) {
      const range = g[5] || 0;
      const rx = g[3] && range ? range + g[2] : g[2] + 18;
      const ry = g[4] && range ? range + g[2] : g[2] + 18;
      const nx = (x - g[0]) / rx;
      const ny = (y - g[1]) / ry;
      if (nx * nx + ny * ny < 1) return true;
    }
    return false;
  }

  function buildDecor(level, index) {
    const rng = mulberry32(400 + index * 91);
    const items = [];
    const hues = ["#ff8fa3", "#ffe27a", "#fff6ea", "#ffb15a"];
    let guard = 0;
    while (items.filter((d) => d.type === "flower").length < 14 && guard++ < 80) {
      const side = (guard + index) % 4;
      let x, y;
      if (side === 0) { x = 10 + rng() * 340; y = 6 + rng() * 16; }
      else if (side === 1) { x = 10 + rng() * 340; y = 538 - rng() * 16; }
      else if (side === 2) { x = 6 + rng() * 14; y = 16 + rng() * 528; }
      else { x = 340 - rng() * 14; y = 16 + rng() * 528; }
      if (blocked(x, y, level)) continue;
      items.push({ type: "flower", x, y, s: 2.2 + rng() * 1.6, hue: hues[(guard + index) % hues.length] });
    }
    guard = 0;
    while (items.filter((d) => d.type === "tuft").length < 18 && guard++ < 60) {
      const side = guard % 4;
      let x, y;
      if (side === 0) { x = rng() * 360; y = 8 + rng() * 14; }
      else if (side === 1) { x = rng() * 360; y = 540 - rng() * 14; }
      else if (side === 2) { x = 6 + rng() * 12; y = rng() * 560; }
      else { x = 344 - rng() * 12; y = rng() * 560; }
      if (blocked(x, y, level)) continue;
      items.push({ type: "tuft", x, y, s: 6 + rng() * 7 });
    }
    const corners = [[26, 30], [334, 30], [26, 528], [334, 528]];
    for (const [x, y] of corners) {
      if (!blocked(x, y, level)) {
        items.push({ type: "butterfly", x, y, phase: rng() * TAU });
        break;
      }
    }
    return items;
  }

  function tuft(ctx, x, y, s) {
    ctx.strokeStyle = "#215c28";
    ctx.lineWidth = 1.15;
    ctx.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 1.3, y);
      ctx.quadraticCurveTo(x + i * 2.1, y - s * 0.55, x + i * 2.6, y - s);
      ctx.stroke();
    }
  }

  function flower(ctx, x, y, s, hue) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = hue;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s, Math.sin(a) * s, s * 0.72, s * 0.42, a, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawButterflies(ctx, items, t) {
    for (const item of items) {
      if (item.type !== "butterfly") continue;
      const x = item.x + Math.sin(t * 0.05 + item.phase) * 7;
      const y = item.y + Math.cos(t * 0.04 + item.phase) * 4;
      const flap = Math.sin(t * 0.25 + item.phase) * 0.7;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#ffd56a";
      ctx.beginPath();
      ctx.ellipse(-3.2, flap, 3.4, 2.2, -0.5, 0, TAU);
      ctx.ellipse(3.2, -flap, 3.4, 2.2, 0.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#5b4632";
      ctx.fillRect(-0.6, -2.2, 1.2, 4.4);
      ctx.restore();
    }
  }

  function drawSand(ctx, s) {
    const x = s[0], y = s[1], w = s[2], h = s[3];
    const rng = mulberry32((x * 13 + y * 7 + w * 3) | 0);
    const rad = Math.min(18, h / 2, w / 2);
    ctx.save();
    roundRect(ctx, x, y, w, h, rad);
    ctx.clip();
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "#fff0b8");
    g.addColorStop(0.25, "#f6d56a");
    g.addColorStop(0.7, "#f0c14e");
    g.addColorStop(1, "#e2a63a");
    ctx.fillStyle = g;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "rgba(176,110,28,0.16)";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.58, w * 0.36, h * 0.28, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(190,130,40,0.35)";
    ctx.lineWidth = 1;
    for (let row = 7; row < h - 4; row += 6) {
      ctx.beginPath();
      for (let px = 0; px <= w; px += 5) {
        const yy = y + row + Math.sin((px + x) * 0.22 + y) * 1.1;
        if (px === 0) ctx.moveTo(x + px, yy);
        else ctx.lineTo(x + px, yy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = rng() > 0.6 ? "rgba(255,255,255,0.55)" : "rgba(140,80,16,0.35)";
      ctx.beginPath();
      ctx.arc(x + rng() * w, y + rng() * h, rng() > 0.5 ? 0.7 : 1.15, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    roundRect(ctx, x, y, w, h, rad);
    ctx.strokeStyle = "#c9842e";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,248,210,0.85)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawWall(ctx, w) {
    const x = w[0], y = w[1], bw = w[2], bh = w[3];
    const horiz = bw >= bh;
    ctx.fillStyle = "rgba(40,24,8,0.28)";
    roundRect(ctx, x + 2, y + 3, bw, bh, 4);
    ctx.fill();
    const g = horiz
      ? ctx.createLinearGradient(x, y, x, y + bh)
      : ctx.createLinearGradient(x, y, x + bw, y);
    g.addColorStop(0, "#c98448");
    g.addColorStop(0.35, "#a5642e");
    g.addColorStop(0.75, "#7a431c");
    g.addColorStop(1, "#4e2812");
    ctx.fillStyle = g;
    roundRect(ctx, x, y, bw, bh, 4);
    ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, bw, bh, 4);
    ctx.clip();
    ctx.strokeStyle = "rgba(90,42,16,0.28)";
    ctx.lineWidth = 1;
    if (horiz) {
      for (let i = 4; i < bh - 1; i += 3.5) {
        ctx.beginPath();
        ctx.moveTo(x + 3, y + i);
        ctx.lineTo(x + bw - 3, y + i + Math.sin(x + i) * 0.4);
        ctx.stroke();
      }
    } else {
      for (let i = 4; i < bw - 1; i += 3.5) {
        ctx.beginPath();
        ctx.moveTo(x + i, y + 3);
        ctx.lineTo(x + i, y + bh - 3);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    if (horiz) ctx.fillRect(x + 3, y + 1.4, bw - 6, 2);
    else ctx.fillRect(x + 1.4, y + 3, 2, bh - 6);
    ctx.restore();
    const pr = Math.min(bw, bh) * 0.42;
    function post(px, py) {
      ctx.fillStyle = "#5c3218";
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,220,170,0.35)";
      ctx.beginPath();
      ctx.arc(px - pr * 0.25, py - pr * 0.25, pr * 0.35, 0, TAU);
      ctx.fill();
    }
    if (horiz) {
      post(x + pr, y + bh / 2);
      post(x + bw - pr, y + bh / 2);
    } else {
      post(x + bw / 2, y + pr);
      post(x + bw / 2, y + bh - pr);
    }
  }

  function pondGeom(gator) {
    const r = gator[2];
    const range = gator[5] || 0;
    let rx = r * 2.25;
    let ry = r * 1.65;
    if (gator[3] && range) { rx = range + r * 1.65; ry = r * 1.75; }
    if (gator[4] && range) { ry = range + r * 1.65; rx = r * 1.75; }
    return { cx: gator[0], cy: gator[1], rx, ry };
  }

  function pondPath(ctx, cx, cy, rx, ry, seed) {
    const rng = mulberry32(seed);
    const n = 20;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const wob = 1 + (rng() - 0.5) * 0.1;
      const x = cx + Math.cos(a) * rx * wob;
      const y = cy + Math.sin(a) * ry * wob;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawPond(ctx, gator, t, seed) {
    const { cx, cy, rx, ry } = pondGeom(gator);
    ctx.save();
    pondPath(ctx, cx, cy, rx + 7, ry + 6, seed);
    ctx.fillStyle = "rgba(36,58,28,0.45)";
    ctx.fill();
    pondPath(ctx, cx, cy, rx, ry, seed);
    ctx.save();
    ctx.clip();
    const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.3, 4, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, "#8fdfec");
    g.addColorStop(0.35, "#2f9bb4");
    g.addColorStop(1, "#0e5568");
    ctx.fillStyle = g;
    ctx.fillRect(cx - rx - 8, cy - ry - 8, rx * 2 + 16, ry * 2 + 16);
    const rt = motionReduced ? 0 : t;
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const shift = ((rt * 0.55 + i * 18) % (ry * 2));
      ctx.beginPath();
      ctx.ellipse(cx, cy - ry + shift, rx * 0.72, 4.2, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    const sy = cy + (motionReduced ? 0 : Math.sin(rt * 0.04) * ry * 0.25);
    ctx.fillRect(cx - rx, sy, rx * 2, 7);
    ctx.restore();
    pondPath(ctx, cx, cy, rx, ry, seed);
    ctx.strokeStyle = "rgba(186,236,214,0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    cattails(ctx, cx, cy, rx, ry, seed);
    lilies(ctx, cx, cy, rx, ry, seed, motionReduced ? 0 : t);
  }

  function cattails(ctx, cx, cy, rx, ry, seed) {
    const rng = mulberry32(seed + 3);
    const n = rx > 80 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU;
      const x = cx + Math.cos(a) * rx * 0.94;
      const y = cy + Math.sin(a) * ry * 0.94;
      ctx.strokeStyle = "#2f6e34";
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y + 2);
      ctx.quadraticCurveTo(x + 2, y - 8, x + 1, y - 16);
      ctx.stroke();
      ctx.fillStyle = "#8d5a30";
      ctx.beginPath();
      ctx.ellipse(x + 1, y - 18, 2.3, 5.2, 0.25, 0, TAU);
      ctx.fill();
    }
  }

  function lily(ctx, x, y, r, rot, bloom) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "#217848";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.45, TAU - 0.15);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.fillStyle = "#3aaa62";
    ctx.beginPath();
    ctx.arc(-r * 0.15, -r * 0.1, r * 0.55, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(12,50,30,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.85, -r * 0.15);
    ctx.stroke();
    if (bloom) {
      ctx.fillStyle = "#ff8fa8";
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 2.1, 1.2, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, 1.3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function lilies(ctx, cx, cy, rx, ry, seed, t) {
    const rng = mulberry32(seed + 11);
    const n = rx > 70 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const x = cx + (rng() - 0.5) * rx * 1.15;
      const y = cy + (rng() - 0.5) * ry * 1.05;
      const bob = Math.sin(t * 0.045 + i) * 1.1;
      lily(ctx, x, y + bob, 6.5 + rng() * 3.5, rng() * 3, rng() > 0.45);
    }
  }

  function leg(ctx, x, y, r, step) {
    ctx.save();
    ctx.translate(x, y + step * r * 0.1);
    ctx.fillStyle = "#2a7334";
    ctx.beginPath();
    ctx.ellipse(r * 0.12, 0, r * 0.32, r * 0.15, 0.35, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#1c4e24";
    ctx.lineWidth = 1;
    ctx.lineCap = "round";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(r * 0.28, i * r * 0.06);
      ctx.lineTo(r * 0.48, i * r * 0.12);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGator(ctx, gator, t, chomp) {
    const p = root.GG.gatorPos(gator, t);
    const r = gator[2];
    ctx.save();
    ctx.translate(p[0], p[1]);
    const spd = Math.max(Math.abs(gator[3]), Math.abs(gator[4]));
    const mv = gator[5] ? Math.cos(t * 0.02 * spd) * (gator[3] || gator[4]) : 1;
    if (gator[4]) ctx.rotate(Math.PI / 2);
    if (mv < 0) ctx.scale(-1, 1);
    const wag = Math.sin(t * 0.09) * (gator[5] ? 0.22 : 0.08);
    const breatheA = motionReduced ? 0.008 : 0.02;
    const breathe = Math.sin(t * 0.04);
    ctx.scale(1 - breatheA * 0.5 * breathe, 1 + breatheA * breathe);

    ctx.fillStyle = "rgba(8,30,20,0.22)";
    ctx.beginPath();
    ctx.ellipse(1, r * 0.55, r * 1.35, r * 0.36, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.rotate(wag);
    ctx.fillStyle = "#2d7a36";
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.26);
    ctx.quadraticCurveTo(-r * 1.45, -r * 0.35, -r * 2.15, -r * 0.02);
    ctx.quadraticCurveTo(-r * 1.45, r * 0.28, -r * 0.35, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1b5224";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#1e5c28";
    for (let i = 0; i < 4; i++) {
      const tx = -r * (0.65 + i * 0.36);
      ctx.beginPath();
      ctx.moveTo(tx - r * 0.08, -r * 0.08);
      ctx.lineTo(tx, -r * 0.32);
      ctx.lineTo(tx + r * 0.1, -r * 0.06);
      ctx.fill();
    }
    ctx.restore();

    const step = gator[5] ? Math.sin(t * 0.04 * (spd || 1)) : 0;
    leg(ctx, -r * 0.5, -r * 0.42, r, step);
    leg(ctx, -r * 0.5, r * 0.42, r, -step);
    leg(ctx, r * 0.28, -r * 0.4, r, -step);
    leg(ctx, r * 0.28, r * 0.4, r, step);

    const body = ctx.createLinearGradient(0, -r, 0, r);
    body.addColorStop(0, "#245e2e");
    body.addColorStop(0.42, "#3d9846");
    body.addColorStop(0.72, "#4eae56");
    body.addColorStop(1, "#c6d98a");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.12, r * 0.64, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#184e22";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#1f5e2a";
    for (let i = -1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.28 - r * 0.07, -r * 0.18);
      ctx.lineTo(i * r * 0.28, -r * 0.4);
      ctx.lineTo(i * r * 0.28 + r * 0.08, -r * 0.16);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(20,60,24,0.35)";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * r * 0.26, -r * 0.02, r * 0.11, Math.PI, 0);
      ctx.fill();
    }

    ctx.fillStyle = "#49a84e";
    ctx.beginPath();
    ctx.ellipse(r * 1.05, 0, r * 0.58, r * 0.4, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#5cba60";
    ctx.beginPath();
    ctx.ellipse(r * 1.62, 0, r * 0.5, r * 0.25, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#184e22";
    ctx.stroke();

    ctx.fillStyle = "#17361c";
    ctx.beginPath();
    ctx.arc(r * 2.0, -r * 0.08, r * 0.045, 0, TAU);
    ctx.arc(r * 2.0, r * 0.08, r * 0.045, 0, TAU);
    ctx.fill();

    const mouth = Math.max(0, Math.min(1, chomp || 0));
    const open = mouth * r * 0.28;
    ctx.strokeStyle = "#163418";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(r * 1.25, open * 0.3);
    ctx.quadraticCurveTo(r * 1.65, r * 0.12 + open, r * 2.02, r * 0.02);
    ctx.stroke();
    if (open > 0.5) {
      ctx.fillStyle = "#fffaf0";
      for (let k = 0; k < 3; k++) {
        const tx = r * (1.5 + k * 0.16);
        ctx.beginPath();
        ctx.moveTo(tx, r * 0.06);
        ctx.lineTo(tx + r * 0.05, r * 0.18 + open);
        ctx.lineTo(tx + r * 0.1, r * 0.05);
        ctx.fill();
      }
    }

    const blink = (Math.floor(t * 16.67) % 3800) < 120 ? 0.12 : 1;
    const eye = (1 + mouth * 0.45) * blink;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(r * 0.95, -r * 0.28, r * 0.16 * (1 + mouth * 0.2), r * 0.14 * eye, 0, 0, TAU);
    ctx.ellipse(r * 0.95, r * 0.28, r * 0.16 * (1 + mouth * 0.2), r * 0.14 * eye, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#1a1a1a";
    ctx.beginPath();
    ctx.ellipse(r * 1.02, -r * 0.28, r * 0.07, r * 0.08 * blink, 0, 0, TAU);
    ctx.ellipse(r * 1.02, r * 0.28, r * 0.07, r * 0.08 * blink, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(r * 0.9, -r * 0.32, r * 0.04, 0, TAU);
    ctx.arc(r * 0.9, r * 0.24, r * 0.04, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawCup(ctx, hx, hy, t, wave) {
    ctx.fillStyle = "rgba(20,50,24,0.28)";
    ctx.beginPath();
    ctx.ellipse(hx, hy + 3, 16, 10, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#3d6b40";
    ctx.beginPath();
    ctx.ellipse(hx, hy + 1, 13.5, 9.2, 0, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(hx - 2, hy - 2, 1, hx, hy, 11);
    g.addColorStop(0, "#07140c");
    g.addColorStop(0.7, "#143222");
    g.addColorStop(1, "#1c4030");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 11, 7.4, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 11, 7.4, 0, Math.PI * 1.15, Math.PI * 1.9);
    ctx.stroke();

    ctx.strokeStyle = "#f7f4ee";
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx + 1, hy);
    ctx.lineTo(hx + 1, hy - 48);
    ctx.stroke();
    ctx.fillStyle = "#ffd56a";
    ctx.beginPath();
    ctx.arc(hx + 1, hy - 50, 2.6, 0, TAU);
    ctx.fill();

    const amp = motionReduced ? 0 : 1 + (wave || 0);
    ctx.fillStyle = "#ff5a42";
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 48);
    for (let i = 1; i <= 7; i++) {
      const u = i / 7;
      const yy = hy - 48 + Math.sin(t * 0.16 + u * 4) * (1.2 + u * 2.4) * amp;
      ctx.lineTo(hx + 2 + u * 22, yy);
    }
    ctx.lineTo(hx + 2, hy - 32 + Math.sin(t * 0.16 + 2) * 1.4 * amp);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 42);
    ctx.lineTo(hx + 16, hy - 40 + Math.sin(t * 0.16) * 1.5);
    ctx.lineTo(hx + 2, hy - 38);
    ctx.fill();
  }

  const BALLS = [
    ["#ffffff", "#f3f3f3", "#b9b9b9"],
    ["#ffe0c2", "#ff9a3c", "#e07020"],
    ["#ffe4ec", "#ff8aa6", "#e06080"],
    ["#e7f6d4", "#5cba60", "#2d7a36"],
    ["#fff6c8", "#ffe38a", "#f0b429"],
    ["#d8ecff", "#7eb6e8", "#3d78b0"],
    ["#f3e4ff", "#c49be0", "#7a4ea8"],
    ["#ffe8d2", "#e0a060", "#a86830"],
    ["#e8fff4", "#7ddec0", "#1f8f78"],
    ["#fff0f0", "#f0a0a0", "#c05050"],
    ["#f7f0e4", "#d8c4a0", "#8a7048"],
    ["#e8e8ff", "#a0a0e0", "#5050a8"],
    ["#f4ffe0", "#c6e070", "#6a8a20"]
  ];
  function drawBall(ctx, x, y, rot, lift, opt) {
    opt = opt || {};
    const pal = BALLS[opt.skin | 0] || BALLS[0];
    const k = opt.k || 0;
    const ang = opt.ang || 0;
    const sc = opt.scale == null ? 1 : opt.scale;
    const alpha = opt.alpha == null ? 1 : opt.alpha;
    const r = 7;
    const by = y - (lift || 0) + (opt.jy || 0);
    const bx = x + (opt.jx || 0);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(bx, by);
    ctx.rotate(ang);
    ctx.scale((1 + k) * sc, sc / (1 + k || 1));
    ctx.rotate(-ang);
    ctx.fillStyle = "rgba(20,40,16,0.3)";
    ctx.beginPath();
    ctx.ellipse(1.8, 3.1 + (lift || 0), r * 0.9, r * 0.42, 0, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.15, r * 0.2, r * 0.2, r * 1.15);
    g.addColorStop(0, pal[0]);
    g.addColorStop(0.55, pal[1]);
    g.addColorStop(1, pal[2]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 0.4, 0, TAU);
    ctx.clip();
    ctx.rotate(rot || 0);
    ctx.fillStyle = "rgba(70,80,90,0.38)";
    const spots = [[-2.2, -0.4], [2.1, 1.6], [-0.4, 3.1], [-2.4, 2.2], [2.6, -2.2], [0.2, -3.2], [3.2, 3.1]];
    for (const spot of spots) {
      ctx.beginPath();
      ctx.arc(spot[0], spot[1], 0.85, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.ellipse(-2.1, -2.4, 2.1, 1.25, -0.7, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawReady(ctx, x, y, t) {
    const pulse = 0.35 + Math.sin(t * 0.09) * 0.2;
    ctx.strokeStyle = "rgba(255,255,255," + pulse + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, TAU);
    ctx.stroke();
  }

  function drawAim(ctx, bx, by, dx, dy, maxDrag) {
    const m = Math.min(Math.hypot(dx, dy), maxDrag);
    if (m < 4) return;
    const a = Math.atan2(dy, dx);
    const power = m / maxDrag;
    const len = 22 + power * 86;
    const col = power > 0.66 ? "#ff5d42" : power > 0.33 ? "#ffd15c" : "#7ad14f";
    const pulse = 1 + Math.sin((arguments[6] || 0) * 0.35) * power * 0.35;
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.2)";
    ctx.lineWidth = 4 * pulse;
    ctx.lineCap = "round";
    ctx.setLineDash([0.1, 8]);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4 * pulse;
    ctx.stroke();
    ctx.setLineDash([]);
    const ax = bx + Math.cos(a) * len;
    const ay = by + Math.sin(a) * len;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(ax + Math.cos(a) * 7, ay + Math.sin(a) * 7);
    ctx.lineTo(ax + Math.cos(a + 2.5) * 7, ay + Math.sin(a + 2.5) * 7);
    ctx.lineTo(ax + Math.cos(a - 2.5) * 7, ay + Math.sin(a - 2.5) * 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    let px = bx + 20;
    if (px > 360 - 22) px = bx - 28;
    const py = Math.max(40, Math.min(520, by));
    const h = 52;
    const w = 9;
    const top = py - h / 2;
    roundRect(ctx, px, top, w, h, 4);
    ctx.fillStyle = "rgba(16,24,16,0.35)";
    ctx.fill();
    ctx.save();
    roundRect(ctx, px + 1.2, top + 1.2, w - 2.4, h - 2.4, 3);
    ctx.clip();
    const fillH = (h - 2.4) * power;
    const grd = ctx.createLinearGradient(0, top + h, 0, top);
    grd.addColorStop(0, "#7ad14f");
    grd.addColorStop(0.55, "#ffd15c");
    grd.addColorStop(1, "#ff5d42");
    ctx.fillStyle = grd;
    ctx.fillRect(px, top + h - fillH, w, fillH);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1;
    roundRect(ctx, px, top, w, h, 4);
    ctx.stroke();
  }

  function drawTrail(ctx, trail, style) {
    if (!trail || !trail.length || style === "off") return;
    if (style === "ribbon" && trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,214,120,0.55)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
      ctx.restore();
      return;
    }
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const a = (i + 1) / trail.length;
      ctx.globalAlpha = a * 0.45;
      ctx.fillStyle = style === "spark" ? "#ffe08a" : style === "dots" ? "#9fd4ff" : "#fff";
      ctx.beginPath();
      if (style === "spark") {
        ctx.moveTo(p.x, p.y - 3);
        ctx.lineTo(p.x + 1.2, p.y);
        ctx.lineTo(p.x, p.y + 3);
        ctx.lineTo(p.x - 1.2, p.y);
      } else {
        ctx.arc(p.x, p.y, 1.6 + a * 2.4, 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function starPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      const b = a + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(b) * r * 0.42, Math.sin(b) * r * 0.42);
    }
    ctx.closePath();
  }

  function drawParticles(ctx, parts) {
    for (const p of parts) {
      const life = p.max || 40;
      ctx.globalAlpha = Math.max(0, p.l / life);
      if (p.kind === "ring") {
        ctx.strokeStyle = p.c || "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.stroke();
      } else if (p.kind === "star") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.c;
        starPath(ctx, p.rad || 4);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === "confetti") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.c;
        ctx.fillRect(-(p.w || 4) / 2, -(p.h || 6) / 2, p.w || 4, p.h || 6);
        ctx.restore();
      } else {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.rad || 2.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function scenePlan(w, h) {
    const wide = w / h > 1.05;
    if (wide) {
      return {
        wide: true,
        sun: [w * 0.8, h * 0.13, Math.min(w, h) * 0.075],
        treelineY: h * 0.4,
        waterY: h * 0.47,
        waterH: h * 0.12,
        flamingos: [
          [w * 0.2, h * 0.73, Math.min(w, h) * 0.11, 1],
          [w * 0.78, h * 0.77, Math.min(w, h) * 0.085, -1]
        ],
        palms: [
          [w * 0.07, h * 0.9, h * 0.48],
          [w * 0.95, h * 0.92, h * 0.4],
          [w * 0.17, h * 0.98, h * 0.24]
        ],
        cypress: [
          [w * 0.015, h * 0.64, h * 0.28],
          [w * 0.9, h * 0.6, h * 0.32]
        ],
        grass: [
          [w * 0.12, h * 0.8, 16, h * 0.08],
          [w * 0.3, h * 0.96, 12, h * 0.05],
          [w * 0.7, h * 0.95, 12, h * 0.05],
          [w * 0.88, h * 0.82, 14, h * 0.07]
        ]
      };
    }
    return {
      wide: false,
      sun: [w * 0.84, h * 0.055, Math.min(w, h) * 0.09],
      treelineY: h * 0.145,
      waterY: h * 0.8,
      waterH: h * 0.045,
      flamingos: [
        [w * 0.14, h * 0.9, Math.min(w, h) * 0.1, 1],
        [w * 0.88, h * 0.915, Math.min(w, h) * 0.075, -1]
      ],
      palms: [
        [w * 0.04, h * 0.99, h * 0.2],
        [w * 0.98, h * 0.99, h * 0.18]
      ],
      cypress: [
        [w * 0.08, h * 0.2, h * 0.11],
        [w * 0.93, h * 0.19, h * 0.12]
      ],
      grass: [
        [w * 0.3, h * 0.9, 10, h * 0.045],
        [w * 0.55, h * 0.95, 12, h * 0.05],
        [w * 0.78, h * 0.9, 9, h * 0.04]
      ]
    };
  }

  function paintWorld(w, h) {
    const scene = scenePlan(w, h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#67c0f2");
    sky.addColorStop(0.42, "#c5ecfb");
    sky.addColorStop(0.7, "#e7f6c8");
    sky.addColorStop(1, "#7eaf55");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const [sx, sy, sr] = scene.sun;
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 5.5);
    glow.addColorStop(0, "rgba(255,236,170,0.95)");
    glow.addColorStop(0.35, "rgba(255,210,90,0.28)");
    glow.addColorStop(1, "rgba(255,210,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 5.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffe38a";
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "#8eb9c8";
    const count = scene.wide ? 10 : 7;
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.4) / count) * w;
      const th = h * (scene.wide ? 0.07 + (i % 3) * 0.018 : 0.035 + (i % 3) * 0.008);
      ctx.beginPath();
      ctx.moveTo(x, scene.treelineY - th);
      ctx.quadraticCurveTo(x + w * 0.012, scene.treelineY - th * 0.2, x + w * 0.02, scene.treelineY);
      ctx.lineTo(x - w * 0.02, scene.treelineY);
      ctx.quadraticCurveTo(x - w * 0.012, scene.treelineY - th * 0.2, x, scene.treelineY - th);
      ctx.fill();
    }

    ctx.fillStyle = "#1e7f96";
    ctx.fillRect(0, scene.waterY, w, scene.waterH);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, scene.waterY + scene.waterH * 0.35, w, 3);

    const bankY = scene.waterY + scene.waterH * 0.72;
    ctx.fillStyle = "#79b256";
    ctx.beginPath();
    ctx.moveTo(0, bankY);
    ctx.quadraticCurveTo(w * 0.5, bankY - h * 0.03, w, bankY);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
    ctx.fillStyle = "#5f9844";
    ctx.fillRect(0, scene.wide ? h * 0.78 : h * 0.88, w, h);

    for (const [x, y, ht] of scene.cypress) cypress(ctx, x, y, ht);
    for (const [x, y, ht] of scene.palms) palm(ctx, x, y, ht);
    for (const [x, y, n, sc] of scene.grass) sawgrass(ctx, x, y, n, sc);

    if (scene.wide) {
      const pond = [w * 0.2, h * 0.74, w * 0.06, h * 0.035];
      ctx.fillStyle = "#1a7590";
      ctx.beginPath();
      ctx.ellipse(pond[0], pond[1], pond[2], pond[3], 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(pond[0] - pond[2] * 0.5, pond[1] - 2, pond[2], 3);
    }
    return { canvas: c, scene: scene };
  }

  function palm(ctx, x, y, height) {
    const h = height;
    ctx.save();
    ctx.translate(x, y);
    const segs = 7;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const curve = (t) => Math.sin(t * 1.15) * h * 0.07;
      const y0 = -t0 * h * 0.62;
      const y1 = -t1 * h * 0.62;
      const half0 = h * 0.045 * (1 - t0 * 0.4);
      const half1 = h * 0.045 * (1 - t1 * 0.4);
      ctx.fillStyle = i % 2 ? "#7a4e28" : "#c48a4c";
      ctx.beginPath();
      ctx.moveTo(curve(t0) - half0, y0);
      ctx.lineTo(curve(t0) + half0, y0);
      ctx.lineTo(curve(t1) + half1, y1);
      ctx.lineTo(curve(t1) - half1, y1);
      ctx.fill();
    }
    const crownX = Math.sin(1.15) * h * 0.07;
    const crownY = -h * 0.62;
    ctx.fillStyle = "#6a3e1c";
    for (const [dx, dy] of [[-0.04, 0.06], [0.045, 0.07], [0, 0.09]]) {
      ctx.beginPath();
      ctx.ellipse(crownX + dx * h, crownY + dy * h, h * 0.022, h * 0.028, 0, 0, TAU);
      ctx.fill();
    }
    const fronds = 8;
    for (let i = 0; i < fronds; i++) {
      const ang = -Math.PI * 0.15 + (i / (fronds - 1)) * Math.PI * 1.3 - Math.PI;
      ctx.save();
      ctx.translate(crownX, crownY);
      ctx.rotate(ang);
      const len = h * 0.42;
      const grd = ctx.createLinearGradient(0, 0, len, 0);
      grd.addColorStop(0, "#1f6b30");
      grd.addColorStop(1, "#b6e06a");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -h * 0.05, len, h * 0.06);
      ctx.quadraticCurveTo(len * 0.55, h * 0.015, 0, h * 0.012);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function cypress(ctx, x, y, height) {
    const h = height;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#6b4630";
    ctx.beginPath();
    ctx.moveTo(-h * 0.06, 0);
    ctx.lineTo(h * 0.06, 0);
    ctx.lineTo(h * 0.03, -h * 0.45);
    ctx.lineTo(-h * 0.03, -h * 0.45);
    ctx.fill();
    const blobs = [
      [0, -h * 0.42, h * 0.22, h * 0.16],
      [0, -h * 0.62, h * 0.18, h * 0.16],
      [0, -h * 0.8, h * 0.12, h * 0.14]
    ];
    for (const [bx, by, rx, ry] of blobs) {
      const g = ctx.createRadialGradient(bx - rx * 0.3, by - ry * 0.3, 2, bx, by, rx);
      g.addColorStop(0, "#6eaa58");
      g.addColorStop(1, "#2c6a34");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, 0, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(90,110,70,0.55)";
    ctx.lineWidth = Math.max(1, h * 0.012);
    for (let i = 0; i < 8; i++) {
      const mx = (i - 3.5) * h * 0.035;
      ctx.beginPath();
      ctx.moveTo(mx, -h * 0.5);
      ctx.quadraticCurveTo(mx + h * 0.01, -h * 0.32, mx * 0.6, -h * 0.18);
      ctx.stroke();
    }
    ctx.restore();
  }

  function sawgrass(ctx, x, y, n, scale) {
    const rng = mulberry32((x * 3 + y) | 0);
    for (let i = 0; i < n; i++) {
      const bx = x + (rng() - 0.5) * scale * 1.6;
      const bh = scale * (0.55 + rng());
      ctx.strokeStyle = rng() > 0.35 ? "#d2b06a" : "#5e9a40";
      ctx.lineWidth = Math.max(1.2, scale * 0.035);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, y);
      ctx.quadraticCurveTo(bx + (rng() - 0.5) * scale * 0.35, y - bh * 0.55, bx + (rng() - 0.5) * scale * 0.45, y - bh);
      ctx.stroke();
    }
  }

  function paintLife(ctx, scene, t) {
    if (!scene) return;
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const drift = (t * 0.45) % (w + 240);
    const clouds = [
      [0.15, scene.wide ? 0.1 : 0.04, 90],
      [0.4, scene.wide ? 0.16 : 0.07, 60],
      [0.68, scene.wide ? 0.08 : 0.035, 100],
      [0.9, scene.wide ? 0.18 : 0.09, 54]
    ];
    const unit = Math.min(w, h) / 800;
    for (const [fx, fy, rw] of clouds) {
      let x = fx * w - drift * 0.25;
      const width = rw * unit * 1.6;
      if (x < -width) x += w + width * 2;
      cloud(ctx, x, fy * h, width);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    const shift = motionReduced ? 0 : (t * 1.2) % 80;
    ctx.beginPath();
    ctx.moveTo(0, scene.waterY + 8 + (motionReduced ? 0 : Math.sin(t * 0.05) * 2));
    for (let x = 0; x <= w; x += 20) {
      ctx.lineTo(x, scene.waterY + 8 + Math.sin((x + shift) * 0.05) * 2.2);
    }
    ctx.stroke();

    const by = h * (scene.wide ? 0.2 : 0.045);
    for (let i = 0; i < 3; i++) {
      const x = ((t * 1.1 + i * w / 3) % (w + 60)) - 30;
      bird(ctx, x, by + Math.sin(t * 0.05 + i) * h * 0.008, 8 * unit + 4);
    }
    for (const [x, y, s, flip] of scene.flamingos) flamingo(ctx, x, y, s, flip, t);
  }

  function cloud(ctx, x, y, r) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, 0, 0, TAU);
    ctx.ellipse(x + r * 0.45, y + r * 0.06, r * 0.62, r * 0.34, 0, 0, TAU);
    ctx.ellipse(x - r * 0.42, y + r * 0.08, r * 0.5, r * 0.28, 0, 0, TAU);
    ctx.fill();
  }

  function bird(ctx, x, y, s) {
    ctx.strokeStyle = "rgba(50,70,80,0.6)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.quadraticCurveTo(x - s / 2, y - s * 0.7, x, y);
    ctx.quadraticCurveTo(x + s / 2, y - s * 0.7, x + s, y);
    ctx.stroke();
  }

  function flamingo(ctx, x, y, s, flip, t) {
    const bob = Math.sin(t * 0.06) * s * 0.04;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(flip, 1);
    ctx.strokeStyle = "#f08aa4";
    ctx.lineWidth = Math.max(1.5, s * 0.035);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, 0);
    ctx.lineTo(-s * 0.12, s * 0.42);
    ctx.moveTo(s * 0.08, 0);
    ctx.lineTo(s * 0.02, s * 0.42);
    ctx.stroke();
    ctx.fillStyle = "#ff8aa6";
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.12, s * 0.28, s * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#ff8aa6";
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath();
    ctx.moveTo(s * 0.12, -s * 0.16);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.05 + bob, s * 0.28, -s * 0.48);
    ctx.quadraticCurveTo(s * 0.18, -s * 0.7, s * 0.4, -s * 0.78);
    ctx.stroke();
    ctx.fillStyle = "#ff9aaf";
    ctx.beginPath();
    ctx.ellipse(s * 0.42, -s * 0.8, s * 0.11, s * 0.08, 0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#2b2b2b";
    ctx.beginPath();
    ctx.moveTo(s * 0.5, -s * 0.8);
    ctx.lineTo(s * 0.72, -s * 0.76);
    ctx.lineTo(s * 0.5, -s * 0.74);
    ctx.fill();
    ctx.fillStyle = "#1b1b1b";
    ctx.beginPath();
    ctx.arc(s * 0.4, -s * 0.84, Math.max(1, s * 0.018), 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMascot(ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    const s = h / 230;
    const ms = t * (1000 / 60);
    const amp = motionReduced ? 0.008 : 0.025;
    const br = Math.sin((2 * Math.PI * ms) / 2600);
    ctx.save();
    ctx.translate(w * 0.46, h * 0.8);
    ctx.scale(s * (1 - amp * 0.5 * br), s * (1 + amp * br));
    ctx.fillStyle = "rgba(90,60,30,0.12)";
    ctx.beginPath();
    ctx.ellipse(10, 10, 150, 16, 0, 0, TAU);
    ctx.fill();
    mascotFlag(ctx, 128, -8, t);
    mascotGator(ctx, t);
    mascotBall(ctx, 86, -6, t);
    ctx.restore();
  }

  function mascotGator(ctx, t) {
    const blink = (Math.floor(t * 16.67) % 4200) < 120 ? 0.15 : 1;
    ctx.fillStyle = "#2f7d38";
    ctx.beginPath();
    ctx.moveTo(-40, -28);
    ctx.quadraticCurveTo(-130, -50, -168, -18);
    ctx.quadraticCurveTo(-120, -8, -40, -8);
    ctx.fill();
    ctx.fillStyle = "#1d5a28";
    for (let i = 0; i < 3; i++) {
      const tx = -70 - i * 28;
      ctx.beginPath();
      ctx.moveTo(tx, -30);
      ctx.lineTo(tx + 8, -48);
      ctx.lineTo(tx + 16, -28);
      ctx.fill();
    }
    ctx.fillStyle = "#3e9846";
    ctx.beginPath();
    ctx.ellipse(-8, -36, 62, 32, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#d5e2a4";
    ctx.beginPath();
    ctx.ellipse(-4, -22, 46, 16, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#2c7434";
    ctx.beginPath();
    ctx.ellipse(-36, -8, 16, 8, 0, 0, TAU);
    ctx.ellipse(22, -6, 16, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#4eae56";
    ctx.beginPath();
    ctx.ellipse(58, -40, 28, 22, 0.1, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(92, -36, 26, 12, 0.05, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#1d5224";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(70, -30);
    ctx.quadraticCurveTo(96, -24, 116, -34);
    ctx.stroke();
    ctx.fillStyle = "#17361c";
    ctx.beginPath();
    ctx.arc(112, -40, 1.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(62, -52, 10, 9 * blink, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#1b1b1b";
    ctx.beginPath();
    ctx.arc(65, -52, 4.2 * blink, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(63, -54, 1.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff5d45";
    ctx.beginPath();
    ctx.ellipse(58, -64, 18, 6, -0.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(40, -66, 22, 3);
    ctx.fillStyle = "#1e5c28";
    ctx.beginPath();
    ctx.moveTo(-10, -64);
    ctx.lineTo(-4, -80);
    ctx.lineTo(2, -62);
    ctx.moveTo(12, -66);
    ctx.lineTo(18, -82);
    ctx.lineTo(24, -62);
    ctx.fill();
  }

  function mascotBall(ctx, x, y) {
    const g = ctx.createRadialGradient(x - 6, y - 8, 2, x, y, 16);
    g.addColorStop(0, "#fff");
    g.addColorStop(1, "#cfcfcf");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(80,90,100,0.35)";
    ctx.beginPath();
    ctx.arc(x - 3, y + 2, 1.4, 0, TAU);
    ctx.arc(x + 4, y - 1, 1.4, 0, TAU);
    ctx.arc(x + 1, y + 6, 1.4, 0, TAU);
    ctx.fill();
  }

  function mascotFlag(ctx, x, y, t) {
    ctx.strokeStyle = "#f4f1ea";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 78);
    ctx.stroke();
    ctx.fillStyle = "#ffd56a";
    ctx.beginPath();
    ctx.arc(x, y - 80, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff5a42";
    ctx.beginPath();
    ctx.moveTo(x, y - 78);
    ctx.quadraticCurveTo(x + 18, y - 70 + Math.sin(t * 0.15) * 3, x + 32, y - 66);
    ctx.lineTo(x + 28, y - 54);
    ctx.quadraticCurveTo(x + 14, y - 58, x, y - 60);
    ctx.fill();
  }

  root.Art = {
    paintCourseStatic: paintCourseStatic,
    buildDecor: buildDecor,
    drawButterflies: drawButterflies,
    drawSand: drawSand,
    drawWall: drawWall,
    drawPond: drawPond,
    drawGator: drawGator,
    drawCup: drawCup,
    drawBall: drawBall,
    drawReady: drawReady,
    drawAim: drawAim,
    drawTrail: drawTrail,
    drawParticles: drawParticles,
    paintWorld: paintWorld,
    paintLife: paintLife,
    drawMascot: drawMascot,
    setReduced: setReduced,
    setPalette: setPalette,
    BALLS: BALLS
  };
})(window);
