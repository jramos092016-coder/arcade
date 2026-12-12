/* Sunny Sort drawing. Puzzle pieces stay distinct by silhouette, not only by color. */
(function (root) {
  var PAL = ["#e23b4a", "#f0a202", "#2f7de1", "#3aaa4a", "#8e44ad", "#e85a9b", "#00a3b5", "#8d5a3c", "#2b2b2b", "#f4f1ea"];
  var THEMES = {
    terracotta: ["#8d3d24", "#d06a42", "#f3b08a", "#e48960", "#c25a34", "#7a341f"],
    sage: ["#3d5c45", "#6ea37a", "#c5e6c8", "#8fbf96", "#5e8f6a", "#2c4634"],
    ocean: ["#1d4e6e", "#3d8eb8", "#b7ddf0", "#5aa4c8", "#2f7596", "#16364c"],
    berry: ["#6b2d4a", "#b85b86", "#f3c1d4", "#d484a8", "#8e4568", "#4a2034"],
    dusk: ["#3a3560", "#6d66a3", "#d5d0f0", "#8b84c4", "#554e86", "#262244"],
    sand: ["#8a6232", "#c9924e", "#f3ddb0", "#dbb072", "#a8743c", "#5c3e1e"],
    moss: ["#3f4a28", "#7d8c48", "#dde6b4", "#a3b15e", "#667338", "#2c3518"]
  };
  var SHAPE = ["circle", "diamond", "square", "tri", "star", "heart", "ring", "drop", "x", "dot"];

  function rnd(i, k) {
    var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  }
  function pathX(y, W, H) {
    return W * 0.5 + Math.sin((y / Math.max(1, H)) * 6.2) * W * 0.055;
  }
  function geom(p, lift) {
    var y = p.y + (lift || 0), w = p.w, h = p.h, x = p.x;
    var rimH = Math.max(14, Math.min(32, w * 0.2));
    var topW = w * 0.46, botW = w * 0.42;
    var bodyTop = y + rimH * 0.78;
    var bodyBot = y + h * 0.95;
    var winTop = bodyTop + h * 0.04;
    var winBot = bodyBot - h * 0.05;
    var winTopW = w * 0.4, winBotW = w * 0.36;
    var slots = p.slots || 4;
    var gap = (winBot - winTop) / slots;
    var r = Math.max(14, Math.min(winTopW * 0.62, (winBot - winTop) * 0.34));
    return {
      x: x, y: y, w: w, h: h, rimH: rimH, topW: topW, botW: botW,
      bodyTop: bodyTop, bodyBot: bodyBot, winTop: winTop, winBot: winBot,
      winTopW: winTopW, winBotW: winBotW, r: r,
      slot: function (j) { return winBot - (j + 0.5) * gap; }
    };
  }
  function windowPath(g, m) {
    g.beginPath();
    g.moveTo(m.x - m.winTopW, m.winTop);
    g.lineTo(m.x - m.winBotW, m.winBot);
    g.quadraticCurveTo(m.x, m.winBot + 5, m.x + m.winBotW, m.winBot);
    g.lineTo(m.x + m.winTopW, m.winTop);
    g.closePath();
  }
  function stroke(g) {
    g.strokeStyle = "rgba(50, 30, 20, 0.38)";
    g.lineWidth = 1.6;
    g.stroke();
  }

  function piece(g, x, y, r, kind, bud) {
    if (bud) return budShape(g, x, y, r);
    var col = PAL[kind % PAL.length];
    g.fillStyle = "rgba(40,24,10,0.22)";
    g.beginPath(); g.ellipse(x + r * 0.06, y + r * 0.82, r * 0.66, r * 0.18, 0, 0, 7); g.fill();
    var gr = g.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.08, x, y + r * 0.15, r * 1.05);
    gr.addColorStop(0, "#fffef8");
    gr.addColorStop(0.2, col);
    gr.addColorStop(0.62, col);
    gr.addColorStop(1, "rgba(20,10,8,0.45)");
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r * 0.92, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.7)";
    g.lineWidth = Math.max(2, r * 0.1);
    g.beginPath(); g.arc(x, y, r * 0.78, -2.4, -0.7); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.beginPath(); g.ellipse(x - r * 0.28, y - r * 0.36, r * 0.24, r * 0.13, -0.7, 0, 7); g.fill();
    mark(g, x, y + r * 0.06, r * 0.34, kind);
  }
  function mark(g, x, y, r, kind) {
    g.fillStyle = "rgba(255,255,255,0.95)";
    g.strokeStyle = "rgba(40,20,10,0.28)";
    g.lineWidth = Math.max(1.4, r * 0.22);
    g.beginPath();
    var k = kind % 6;
    if (k === 1) { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
    else if (k === 2) g.rect(x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.44);
    else if (k === 3) { g.moveTo(x, y - r); g.lineTo(x + r * 0.95, y + r * 0.8); g.lineTo(x - r * 0.95, y + r * 0.8); g.closePath(); }
    else if (k === 4) { g.moveTo(x, y - r); g.lineTo(x + r * 0.35, y - r * 0.2); g.lineTo(x + r, y - r * 0.15); g.lineTo(x + r * 0.45, y + r * 0.25); g.lineTo(x + r * 0.6, y + r); g.lineTo(x, y + r * 0.5); g.lineTo(x - r * 0.6, y + r); g.lineTo(x - r * 0.45, y + r * 0.25); g.lineTo(x - r, y - r * 0.15); g.lineTo(x - r * 0.35, y - r * 0.2); g.closePath(); }
    else if (k === 5) { g.moveTo(x, y + r * 0.7); g.bezierCurveTo(x - r * 1.3, y - r * 0.2, x - r * 0.2, y - r * 1.1, x, y - r * 0.2); g.bezierCurveTo(x + r * 0.2, y - r * 1.1, x + r * 1.3, y - r * 0.2, x, y + r * 0.7); g.closePath(); }
    else g.arc(x, y, r * 0.62, 0, 7);
    g.fill(); g.stroke();
  }
  function budShape(g, x, y, r) {
    g.fillStyle = "rgba(70,50,20,0.13)";
    g.beginPath(); g.ellipse(x, y + r * 0.78, r * 0.46, r * 0.14, 0, 0, 7); g.fill();
    g.strokeStyle = "#2f6d32";
    g.lineWidth = Math.max(1.5, r * 0.1);
    g.beginPath(); g.moveTo(x, y + r * 0.55); g.lineTo(x, y + r * 0.9); g.stroke();
    g.fillStyle = "#3d7a32";
    g.beginPath(); g.ellipse(x - r * 0.28, y + r * 0.15, r * 0.22, r * 0.42, -0.5, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x + r * 0.28, y + r * 0.15, r * 0.22, r * 0.42, 0.5, 0, 7); g.fill();
    var gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
    gr.addColorStop(0, "#d5f09a"); gr.addColorStop(0.5, "#8bc34a"); gr.addColorStop(1, "#4c8c2b");
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y - r * 0.02, r * 0.48, r * 0.7, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(30,70,20,0.4)"; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, y - r * 0.55); g.lineTo(x, y + r * 0.45); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.beginPath(); g.ellipse(x - r * 0.16, y - r * 0.28, r * 0.12, r * 0.22, -0.5, 0, 7); g.fill();
  }
  function berry(g, x, y, r, col) {
    g.fillStyle = "#43a047";
    g.beginPath(); g.ellipse(x + r * 0.32, y - r * 0.72, r * 0.36, r * 0.16, -0.7, 0, 7); g.fill();
    g.strokeStyle = "#2e7d32"; g.lineWidth = Math.max(1.4, r * 0.09);
    g.beginPath(); g.moveTo(x, y - r * 0.62); g.quadraticCurveTo(x + r * 0.1, y - r * 0.9, x + r * 0.02, y - r * 0.98); g.stroke();
    var gr = g.createRadialGradient(x - r * 0.28, y - r * 0.3, r * 0.1, x, y, r * 0.85);
    gr.addColorStop(0, "#ff9aa2"); gr.addColorStop(0.55, col); gr.addColorStop(1, "#b42334");
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y + r * 0.06, r * 0.72, 0, 7); g.fill(); stroke(g);
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.beginPath(); g.ellipse(x - r * 0.24, y - r * 0.18, r * 0.14, r * 0.22, -0.6, 0, 7); g.fill();
  }
  function diamondBloom(g, x, y, r, col) {
    g.save(); g.translate(x, y);
    for (var i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = i % 2 ? col : "#ffe082";
      g.beginPath();
      g.moveTo(0, -r * 0.15); g.lineTo(r * 0.38, -r * 0.72); g.lineTo(0, -r * 0.98); g.lineTo(-r * 0.38, -r * 0.72);
      g.closePath(); g.fill(); stroke(g);
    }
    g.fillStyle = "#fff8e1";
    g.beginPath(); g.arc(0, 0, r * 0.26, 0, 7); g.fill(); stroke(g);
    g.restore();
  }
  function squareBloom(g, x, y, r, col) {
    g.save(); g.translate(x, y);
    var s = r * 0.52;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p, i) {
      var px = p[0] * s * 0.62, py = p[1] * s * 0.62, w = s * 0.95;
      g.fillStyle = i % 2 ? "#7eb6ff" : col;
      round(g, px - w / 2, py - w / 2, w, w, r * 0.12);
      g.fill(); stroke(g);
    });
    g.fillStyle = "#e3f2fd";
    g.beginPath(); g.arc(0, 0, r * 0.24, 0, 7); g.fill(); stroke(g);
    g.restore();
  }
  function sprout(g, x, y, r, col) {
    g.strokeStyle = "#2e7d32";
    g.lineWidth = Math.max(2, r * 0.13);
    g.beginPath(); g.moveTo(x, y + r * 0.9); g.lineTo(x, y + r * 0.15); g.stroke();
    var gr = g.createLinearGradient(x, y - r, x, y + r);
    gr.addColorStop(0, "#b7e38a"); gr.addColorStop(1, col);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x, y - r * 0.95); g.lineTo(x + r * 0.9, y + r * 0.38); g.lineTo(x - r * 0.9, y + r * 0.38);
    g.closePath(); g.fill(); stroke(g);
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x, y - r * 0.62); g.lineTo(x, y + r * 0.22); g.stroke();
  }
  function starFlower(g, x, y, r, col) {
    g.beginPath();
    for (var k = 0; k < 10; k++) {
      var a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.4 : r * 0.95;
      var px = x + Math.cos(a) * q, py = y + Math.sin(a) * q;
      if (k) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.closePath();
    g.fillStyle = col; g.fill(); stroke(g);
    g.fillStyle = "#ffe082";
    g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fill(); stroke(g);
  }
  function heartBloom(g, x, y, r, col) {
    g.beginPath();
    g.moveTo(x, y + r * 0.78);
    g.bezierCurveTo(x - r * 1.25, y - r * 0.05, x - r * 0.5, y - r * 1.1, x, y - r * 0.32);
    g.bezierCurveTo(x + r * 0.5, y - r * 1.1, x + r * 1.25, y - r * 0.05, x, y + r * 0.78);
    g.closePath();
    g.fillStyle = col; g.fill(); stroke(g);
    g.fillStyle = "rgba(255,255,255,0.4)";
    g.beginPath(); g.ellipse(x - r * 0.26, y - r * 0.22, r * 0.14, r * 0.2, -0.6, 0, 7); g.fill();
  }
  function ringBloom(g, x, y, r, col) {
    g.beginPath();
    g.arc(x, y, r * 0.86, 0, 7);
    g.arc(x, y, r * 0.4, 0, 7, true);
    g.fillStyle = col; g.fill("evenodd");
    g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); stroke(g);
    g.beginPath(); g.arc(x, y, r * 0.4, 0, 7); stroke(g);
    g.strokeStyle = "rgba(255,255,255,0.65)"; g.lineWidth = Math.max(1.5, r * 0.1);
    g.beginPath(); g.arc(x, y, r * 0.64, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
  }
  function seedDrop(g, x, y, r, col) {
    g.beginPath();
    g.moveTo(x, y - r * 0.95);
    g.bezierCurveTo(x + r * 0.9, y - r * 0.1, x + r * 0.62, y + r * 0.85, x, y + r * 0.85);
    g.bezierCurveTo(x - r * 0.62, y + r * 0.85, x - r * 0.9, y - r * 0.1, x, y - r * 0.95);
    g.closePath();
    var gr = g.createLinearGradient(x - r, y, x + r, y);
    gr.addColorStop(0, "#c48a62"); gr.addColorStop(0.5, col); gr.addColorStop(1, "#5d3a28");
    g.fillStyle = gr; g.fill(); stroke(g);
    g.fillStyle = "#6d4c41";
    g.beginPath(); g.ellipse(x, y - r * 0.42, r * 0.32, r * 0.16, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.beginPath(); g.ellipse(x - r * 0.18, y - r * 0.05, r * 0.1, r * 0.24, -0.4, 0, 7); g.fill();
  }
  function dragonfly(g, x, y, r, col) {
    g.save(); g.translate(x, y);
    var wings = [[-0.55, -0.42, -0.45], [0.55, -0.42, 0.45], [-0.48, 0.38, -0.35], [0.48, 0.38, 0.35]];
    wings.forEach(function (w) {
      g.fillStyle = "rgba(220, 236, 240, 0.95)";
      g.beginPath(); g.ellipse(w[0] * r, w[1] * r, r * 0.5, r * 0.24, w[2], 0, 7); g.fill();
      g.strokeStyle = col; g.lineWidth = 1.4; g.stroke();
    });
    g.fillStyle = col;
    g.beginPath(); g.ellipse(0, r * 0.05, r * 0.14, r * 0.62, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(0, -r * 0.55, r * 0.18, 0, 7); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(-r * 0.07, -r * 0.58, r * 0.06, 0, 7); g.fill();
    g.beginPath(); g.arc(r * 0.07, -r * 0.58, r * 0.06, 0, 7); g.fill();
    g.restore();
  }
  function mushroom(g, x, y, r) {
    round(g, x - r * 0.2, y - r * 0.02, r * 0.4, r * 0.7, r * 0.16);
    g.fillStyle = "#fffdf8"; g.fill(); stroke(g);
    g.beginPath();
    g.arc(x, y - r * 0.02, r * 0.72, Math.PI, 0);
    g.closePath();
    var gr = g.createLinearGradient(x, y - r, x, y + r * 0.2);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#f3e6d4");
    g.fillStyle = gr; g.fill(); stroke(g);
    g.fillStyle = "rgba(90,60,40,0.45)";
    [[-0.28, -0.42, 0.12], [0.22, -0.5, 0.1], [0.02, -0.22, 0.08]].forEach(function (s) {
      g.beginPath(); g.arc(x + s[0] * r, y + s[1] * r, s[2] * r, 0, 7); g.fill();
    });
  }
  function round(g, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  function potBack(g, p, opt) {
    var m = geom(p, opt.lift || 0);
    g.fillStyle = "rgba(60,40,20," + (0.16 + Math.min(0.08, (opt.lift || 0) / 200)) + ")";
    g.beginPath(); g.ellipse(m.x, p.y + p.h + 8, m.w * 0.4, Math.max(5, m.w * 0.065), 0, 0, 7); g.fill();
    g.fillStyle = "#c4623c";
    g.beginPath(); g.ellipse(m.x, m.bodyBot + 5, m.w * 0.38, Math.max(4, m.w * 0.055), 0, 0, 7); g.fill();
    g.fillStyle = "#f0b08a";
    g.beginPath(); g.ellipse(m.x, m.bodyBot + 3, m.w * 0.26, Math.max(3, m.w * 0.032), 0, 0, 7); g.fill();
    g.beginPath();
    g.moveTo(m.x - m.topW, m.bodyTop);
    g.lineTo(m.x - m.botW, m.bodyBot);
    g.quadraticCurveTo(m.x, m.bodyBot + m.h * 0.04, m.x + m.botW, m.bodyBot);
    g.lineTo(m.x + m.topW, m.bodyTop);
    g.closePath();
    var theme = THEMES[opt.theme] || THEMES.terracotta;
    var gr = g.createLinearGradient(m.x - m.topW, 0, m.x + m.topW, 0);
    gr.addColorStop(0, theme[0]);
    gr.addColorStop(0.22, theme[1]);
    gr.addColorStop(0.46, theme[2]);
    gr.addColorStop(0.6, theme[3]);
    gr.addColorStop(0.82, theme[4]);
    gr.addColorStop(1, theme[5]);
    g.fillStyle = gr; g.fill();
    g.strokeStyle = "rgba(90,30,15,0.2)";
    g.lineWidth = Math.max(1.4, m.w * 0.018);
    for (var i = 1; i <= 3; i++) {
      var t = i / 4.3;
      var yy = m.bodyTop + (m.bodyBot - m.bodyTop) * t;
      var half = m.topW + (m.botW - m.topW) * t;
      g.beginPath();
      g.moveTo(m.x - half + 3, yy);
      g.quadraticCurveTo(m.x, yy + 3.5, m.x + half - 3, yy);
      g.stroke();
    }
    windowPath(g, m);
    var panel = g.createLinearGradient(m.x, m.winTop, m.x, m.winBot);
    panel.addColorStop(0, opt.hint ? "#fff4c4" : "#fff8ee");
    panel.addColorStop(0.78, opt.hint ? "#fff1c0" : "#fff3e4");
    panel.addColorStop(1, "#f0ddc4");
    g.fillStyle = panel;
    g.fill();
    g.fillStyle = "#6b4a38";
    g.beginPath(); g.ellipse(m.x, m.winTop + 1, m.winTopW * 0.9, Math.max(3.5, m.w * 0.05), 0, 0, 7); g.fill();
    g.fillStyle = "#8d6b58";
    g.beginPath(); g.ellipse(m.x - m.w * 0.08, m.winTop, m.w * 0.035, m.w * 0.016, 0, 0, 7); g.fill();
    return m;
  }
  function potFront(g, p, opt) {
    var m = geom(p, opt.lift || 0);
    var rg = g.createLinearGradient(0, m.y, 0, m.y + m.rimH);
    rg.addColorStop(0, "#f6c2a2");
    rg.addColorStop(0.45, "#e07a4d");
    rg.addColorStop(1, "#b55230");
    g.fillStyle = rg;
    round(g, m.x - m.topW - m.w * 0.035, m.y, (m.topW + m.w * 0.035) * 2, m.rimH, Math.min(10, m.rimH * 0.45));
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.38)";
    round(g, m.x - m.topW + 2, m.y + 2, m.topW * 2 - 4, Math.max(3, m.rimH * 0.28), 4);
    g.fill();
    g.strokeStyle = opt.selected ? "#ef8a12" : (opt.hint ? "#f0b429" : "rgba(120,50,25,0.4)");
    g.lineWidth = opt.selected ? 3.5 : (opt.hint ? 3 : 1.5);
    round(g, m.x - m.topW - m.w * 0.035, m.y, (m.topW + m.w * 0.035) * 2, m.rimH, Math.min(10, m.rimH * 0.45));
    g.stroke();
    g.fillStyle = "rgba(70,30,15,0.28)";
    g.beginPath(); g.ellipse(m.x, m.y + m.rimH * 0.92, m.topW * 0.72, m.rimH * 0.2, 0, 0, 7); g.fill();
    if (opt.gold) {
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, opt.gold));
      g.strokeStyle = "#f0c14a";
      g.lineWidth = Math.max(3, m.w * 0.035);
      round(g, m.x - m.topW - m.w * 0.035, m.y, (m.topW + m.w * 0.035) * 2, m.rimH, Math.min(10, m.rimH * 0.45));
      g.stroke();
      g.restore();
    }
    if (opt.locked) {
      g.fillStyle = "rgba(70, 48, 32, 0.55)";
      g.beginPath();
      g.ellipse(m.x, m.y + m.rimH * 0.9, m.topW * 0.7, m.rimH * 0.28, 0, 0, 7);
      g.fill();
      g.strokeStyle = "#efe6d6";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(m.x - m.topW * 0.35, m.y + m.rimH);
      g.lineTo(m.x + m.topW * 0.35, m.y + m.rimH);
      g.stroke();
    }
    if (opt.labelColor != null && opt.labelColor >= 0) {
      piece(g, m.x, m.y - Math.max(8, m.w * 0.08), Math.max(7, m.w * 0.12), opt.labelColor, false);
    }
    if (opt.bad) {
      g.save();
      g.strokeStyle = "rgba(214, 48, 48, " + Math.max(0, Math.min(1, opt.bad)) + ")";
      g.lineWidth = 4;
      round(g, m.x - m.topW - m.w * 0.035, m.y, (m.topW + m.w * 0.035) * 2, m.rimH, Math.min(10, m.rimH * 0.45));
      g.stroke();
      g.restore();
    }
  }
  function clipWindow(g, p, lift, fn) {
    var m = geom(p, lift || 0);
    g.save();
    g.translate(0, 0);
    windowPath(g, m);
    g.clip();
    fn(m);
    g.restore();
  }

  function solvedGlow(g, p, ts, reduce) {
    var n = 6;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + (reduce ? 0.4 : ts / 700);
      var d = p.w * (0.34 + (reduce ? 0 : 0.02 * Math.sin(ts / 220 + i)));
      glint(g, p.x + Math.cos(a) * d, p.y + p.h * 0.16 + Math.sin(a) * d * 0.45, reduce ? 3.2 : 3.2 + Math.sin(ts / 180 + i));
    }
  }
  function glint(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.fillStyle = "rgba(255, 236, 160, 0.95)";
    g.beginPath();
    g.moveTo(0, -s); g.lineTo(s * 0.28, -s * 0.28); g.lineTo(s, 0); g.lineTo(s * 0.28, s * 0.28);
    g.lineTo(0, s); g.lineTo(-s * 0.28, s * 0.28); g.lineTo(-s, 0); g.lineTo(-s * 0.28, -s * 0.28);
    g.closePath(); g.fill();
    g.restore();
  }
  function burstRing(g, p, q) {
    g.strokeStyle = "rgba(255, 210, 90, " + (1 - q) + ")";
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(p.x, p.y + p.h * 0.42, p.w * (0.32 + q * 0.4), p.h * (0.16 + q * 0.22), 0, 0, 7);
    g.stroke();
  }
  function hintArrow(g, a, b, ts, reduce, progress) {
    var x1 = a.x, y1 = a.y - 8, x2 = b.x, y2 = b.y - 8;
    var mx = (x1 + x2) / 2, my = Math.min(y1, y2) - Math.min(54, Math.abs(x2 - x1) * 0.18 + 28);
    var reveal = progress == null ? 1 : Math.max(0, Math.min(1, progress));
    function qAt(t) {
      var u = 1 - t;
      return { x: u * u * x1 + 2 * u * t * mx + t * t * x2, y: u * u * y1 + 2 * u * t * my + t * t * y2 };
    }
    g.save();
    g.strokeStyle = "#ef8a12";
    g.fillStyle = "#ef8a12";
    g.lineWidth = 3;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo(mx, my, x2, y2);
    var len = Math.hypot(x2 - x1, y2 - y1) + Math.hypot(mx - x1, my - y1);
    if (reveal < 1) g.setLineDash([Math.max(0.5, len * reveal), len + 4]);
    else if (!reduce) { g.setLineDash([6, 6]); g.lineDashOffset = -ts / 18; }
    g.stroke();
    g.setLineDash([]);
    if (reveal > 0.08) {
      var tip = qAt(reveal), prev = qAt(Math.max(0, reveal - 0.04));
      var ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
      g.translate(tip.x, tip.y);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(-10, -5); g.lineTo(-10, 5); g.closePath(); g.fill();
    }
    g.restore();
  }

  function scene(g, W, H, ts, opt) {
    var mode = opt.mode || "play";
    var reduce = !!opt.reduce;
    var horizon = H * (mode === "play" ? 0.3 : 0.38);
    sky(g, W, H);
    sun(g, W * 0.86, Math.min(H * 0.13, 108), Math.max(22, Math.min(40, W * 0.035)), ts, reduce);
    clouds(g, W, H, ts, reduce);
    hill(g, W, H, horizon + 8, 18, "#b7d98a", 0.4);
    hill(g, W, H, horizon + 26, 12, "#9ccc65", 1.2);
    tree(g, W * 0.1, horizon + 8, Math.max(40, Math.min(86, W * 0.075)));
    if (W > 520) tree(g, W * 0.22, horizon + 18, Math.max(28, Math.min(54, W * 0.04)));
    cottage(g, W * 0.9, horizon + 6, Math.max(34, Math.min(70, W * 0.055)));
    grass(g, horizon, W, H);
    fence(g, horizon + 2, W, H);
    if (mode !== "play") {
      stones(g, W, H, horizon + 8, H * 0.98);
      bench(g, W * 0.8, H * 0.78, Math.max(22, Math.min(40, W * 0.03)));
      can(g, W * 0.12, H * 0.86, Math.max(16, W * 0.028));
      barrow(g, W * 0.9, H * 0.72, Math.max(18, W * 0.03));
      wildflowers(g, W, H, ts, reduce);
      if (mode === "garden") gardenLife(g, W, H, ts, opt.garden || [], reduce, opt.grow || null, opt.stars || null);
      else titleDress(g, W, H, ts, reduce);
    } else {
      edgeBlooms(g, W, H);
    }
    bird(g, W * 0.4, horizon - 18, ts, reduce);
    vignette(g, W, H);
  }
  function vignette(g, W, H) {
    var glow = g.createRadialGradient(W * 0.5, H * 0.28, Math.min(W, H) * 0.08, W * 0.5, H * 0.4, Math.max(W, H) * 0.78);
    glow.addColorStop(0, "rgba(255, 248, 220, 0.22)");
    glow.addColorStop(0.45, "rgba(255, 230, 170, 0.04)");
    glow.addColorStop(1, "rgba(110, 52, 18, 0.30)");
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
  }

  function sky(g, W, H) {
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#7ecbf8");
    gr.addColorStop(0.28, "#d5f2ff");
    gr.addColorStop(0.55, "#fff4d2");
    gr.addColorStop(1, "#d5eeab");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }
  function sun(g, x, y, r, ts, reduce) {
    var wave = Math.sin((2 * Math.PI * ts) / 3000);
    var sx = reduce ? 1 : 1 - 0.01 * wave;
    var sy = reduce ? 1 : 1 + 0.02 * wave;
    var blink = !reduce && (ts % 5000) < 120;
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    g.strokeStyle = "rgba(255, 200, 70, 0.45)";
    g.lineWidth = 3;
    g.lineCap = "round";
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
      g.lineTo(Math.cos(a) * (r + 14), Math.sin(a) * (r + 14));
      g.stroke();
    }
    g.restore();
    var glow = g.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
    glow.addColorStop(0, "rgba(255,220,120,0.55)");
    glow.addColorStop(1, "rgba(255,220,120,0)");
    g.fillStyle = glow;
    g.beginPath(); g.arc(x, y, r * 2.4, 0, 7); g.fill();
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    var body = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r);
    body.addColorStop(0, "#fff6c8"); body.addColorStop(0.55, "#ffd35a"); body.addColorStop(1, "#f0a429");
    g.fillStyle = body;
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.strokeStyle = "#e0942a";
    g.lineWidth = Math.max(1.5, r * 0.07);
    g.lineCap = "round";
    if (blink) {
      g.beginPath(); g.moveTo(-r * 0.4, -r * 0.08); g.lineTo(-r * 0.16, -r * 0.08); g.stroke();
      g.beginPath(); g.moveTo(r * 0.16, -r * 0.08); g.lineTo(r * 0.4, -r * 0.08); g.stroke();
    } else {
      g.fillStyle = "#e0942a";
      g.beginPath(); g.arc(-r * 0.28, -r * 0.08, r * 0.08, 0, 7); g.fill();
      g.beginPath(); g.arc(r * 0.28, -r * 0.08, r * 0.08, 0, 7); g.fill();
    }
    g.beginPath(); g.arc(0, r * 0.12, r * 0.34, 0.25, Math.PI - 0.25); g.stroke();
    g.restore();
  }
  function clouds(g, W, H, ts, reduce) {
    cloud(g, W * 0.18, H * 0.1, 28);
    cloud(g, W * 0.55, H * 0.16, 34);
    var travel = reduce ? W * 0.72 : ((ts % 40000) / 40000) * (W + 200) - 100;
    cloud(g, travel, H * 0.08, 40);
  }
  function cloud(g, x, y, s) {
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.beginPath();
    g.ellipse(x, y, s, s * 0.52, 0, 0, 7);
    g.ellipse(x - s * 0.6, y + s * 0.1, s * 0.58, s * 0.4, 0, 0, 7);
    g.ellipse(x + s * 0.62, y + s * 0.12, s * 0.5, s * 0.36, 0, 0, 7);
    g.fill();
  }
  function hill(g, W, H, y, amp, col, phase) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, y);
    for (var x = 0; x <= W; x += 16) {
      g.lineTo(x, y + Math.sin(x * 0.007 + phase) * amp);
    }
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  }
  function grass(g, y, W, H) {
    var gr = g.createLinearGradient(0, y, 0, H);
    gr.addColorStop(0, "#b6e08a");
    gr.addColorStop(0.35, "#7dcc62");
    gr.addColorStop(1, "#5eae49");
    g.fillStyle = gr;
    g.fillRect(0, y - 2, W, H - y + 4);
    var n = Math.round(W / 14);
    g.strokeStyle = "rgba(46, 110, 46, 0.28)";
    g.lineWidth = 1.6;
    for (var i = 0; i < n; i++) {
      var x = rnd(i, 3) * W;
      var yy = y + 12 + rnd(i, 4) * (H - y - 16);
      g.beginPath();
      g.moveTo(x, yy);
      g.quadraticCurveTo(x + 3, yy - 7, x + 1, yy - 12);
      g.stroke();
    }
  }
  function fence(g, y, W, H) {
    var h = Math.max(26, Math.min(42, W * 0.032));
    var pw = pathX(y, W, H);
    g.fillStyle = "#f7f1e6";
    for (var x = 8; x < W - 8; x += 18) {
      if (Math.abs(x + 5 - pw) < 26) continue;
      g.fillRect(x, y - h, 10, h + 4);
      g.beginPath();
      g.moveTo(x - 1, y - h + 1); g.lineTo(x + 5, y - h - 7); g.lineTo(x + 11, y - h + 1);
      g.fill();
    }
    g.fillStyle = "#efe3d0";
    rail(y - h + 10); rail(y - 12);
    function rail(ry) {
      g.fillRect(0, ry, Math.max(0, pw - 30), 5);
      g.fillRect(pw + 30, ry, W, 5);
    }
  }
  function tree(g, x, y, s) {
    g.fillStyle = "rgba(60,40,20,0.12)";
    g.beginPath(); g.ellipse(x, y + 4, s * 0.45, 6, 0, 0, 7); g.fill();
    g.fillStyle = "#8d5a3b";
    g.fillRect(x - s * 0.07, y - s * 0.2, s * 0.14, s * 0.5);
    [[0, -s * 0.55, s * 0.48, "#3e8f45"], [-s * 0.36, -s * 0.28, s * 0.36, "#2f7a38"], [s * 0.34, -s * 0.26, s * 0.34, "#57a84a"]].forEach(function (p) {
      var gr = g.createRadialGradient(x + p[0] - s * 0.1, y + p[1] - s * 0.08, s * 0.05, x + p[0], y + p[1], p[2]);
      gr.addColorStop(0, "#d5f5a8"); gr.addColorStop(1, p[3]);
      g.fillStyle = gr;
      g.beginPath(); g.arc(x + p[0], y + p[1], p[2], 0, 7); g.fill();
    });
  }
  function cottage(g, x, y, s) {
    g.fillStyle = "rgba(60,40,20,0.12)";
    g.beginPath(); g.ellipse(x, y + s * 0.85, s * 0.9, 6, 0, 0, 7); g.fill();
    g.fillStyle = "#fff6ea";
    round(g, x - s, y - s * 0.15, s * 2, s * 1.05, 4); g.fill();
    g.fillStyle = "#d4654a";
    g.beginPath();
    g.moveTo(x - s * 1.2, y - s * 0.05);
    g.lineTo(x, y - s * 1.05);
    g.lineTo(x + s * 1.2, y - s * 0.05);
    g.closePath(); g.fill();
    g.fillStyle = "#8d5a3b";
    round(g, x - s * 0.22, y + s * 0.22, s * 0.42, s * 0.66, 3); g.fill();
    g.fillStyle = "#bfe6fb";
    round(g, x + s * 0.32, y + s * 0.12, s * 0.4, s * 0.34, 2); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x + s * 0.52, y + s * 0.12); g.lineTo(x + s * 0.52, y + s * 0.46); g.stroke();
    g.beginPath(); g.moveTo(x + s * 0.32, y + s * 0.29); g.lineTo(x + s * 0.72, y + s * 0.29); g.stroke();
  }
  function stones(g, W, H, y0, y1) {
    for (var y = y0; y < y1; y += 22) {
      var x = pathX(y, W, H);
      g.fillStyle = ((y / 22) | 0) % 2 ? "#e7d4ae" : "#dcc49a";
      g.beginPath(); g.ellipse(x + (rnd(y, 3) - 0.5) * 8, y, 12, 7, (rnd(y, 4) - 0.5) * 0.4, 0, 7); g.fill();
      g.fillStyle = "#f3e6cf";
      g.beginPath(); g.ellipse(x - 16, y + 5, 8, 5, 0.3, 0, 7); g.fill();
      g.beginPath(); g.ellipse(x + 15, y + 3, 8, 5, -0.2, 0, 7); g.fill();
    }
  }
  function bench(g, x, y, s) {
    g.fillStyle = "rgba(60,40,20,0.15)";
    g.beginPath(); g.ellipse(x, y + s * 0.55, s * 1.1, 6, 0, 0, 7); g.fill();
    g.fillStyle = "#a1887f";
    g.fillRect(x - s, y - s * 0.55, s * 2, s * 0.12);
    g.fillRect(x - s, y - s * 0.32, s * 2, s * 0.12);
    g.fillStyle = "#8d6e63";
    g.fillRect(x - s * 0.92, y - s * 0.2, s * 0.12, s * 0.7);
    g.fillRect(x + s * 0.8, y - s * 0.2, s * 0.12, s * 0.7);
    g.fillRect(x - s * 0.92, y - s * 0.7, s * 0.1, s * 0.55);
    g.fillRect(x + s * 0.82, y - s * 0.7, s * 0.1, s * 0.55);
    g.fillStyle = "#6d4c41";
    g.fillRect(x - s, y - s * 0.08, s * 2, s * 0.16);
  }
  function can(g, x, y, s) {
    g.fillStyle = "#7eb6e0";
    round(g, x - s * 0.45, y - s * 0.7, s * 0.9, s * 1.1, s * 0.2); g.fill();
    g.fillStyle = "#5e97c6";
    g.fillRect(x - s * 0.15, y - s * 1.05, s * 0.3, s * 0.28);
    g.strokeStyle = "#5e97c6"; g.lineWidth = Math.max(2, s * 0.12);
    g.beginPath(); g.arc(x + s * 0.15, y - s * 0.15, s * 0.55, -0.4, 1.2); g.stroke();
    g.strokeStyle = "#e8f4ff"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - s * 0.2, y - s * 0.45); g.lineTo(x - s * 0.2, y + s * 0.15); g.stroke();
  }
  function barrow(g, x, y, s) {
    g.strokeStyle = "#8d6e63"; g.lineWidth = Math.max(2, s * 0.1);
    g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s * 0.2, y - s * 0.15); g.lineTo(x + s * 1.1, y - s * 0.55); g.stroke();
    g.fillStyle = "#c4623c";
    g.beginPath();
    g.moveTo(x - s * 0.7, y - s * 0.15);
    g.lineTo(x + s * 0.45, y - s * 0.35);
    g.lineTo(x + s * 0.35, y + s * 0.15);
    g.lineTo(x - s * 0.8, y + s * 0.2);
    g.closePath(); g.fill();
    g.strokeStyle = "#5d4037"; g.lineWidth = 2;
    g.beginPath(); g.arc(x - s * 0.15, y + s * 0.28, s * 0.22, 0, 7); g.stroke();
  }
  function stemFlower(g, x, y, kind, sz, sway) {
    g.save();
    g.strokeStyle = "#3e8c3a";
    g.lineWidth = Math.max(2, sz * 0.14);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - sz * 0.35, y - sz * 1.2, x + sway, y - sz * 2.15);
    g.stroke();
    g.fillStyle = "#6fbf5a";
    g.beginPath(); g.ellipse(x + sz * 0.38, y - sz * 0.95, sz * 0.48, sz * 0.18, -0.6, 0, 7); g.fill();
    piece(g, x + sway, y - sz * 2.25, sz * 0.85, kind, false);
    g.restore();
  }
  function wildflowers(g, W, H, ts, reduce) {
    var spots = [[0.07, 0.58, 0], [0.16, 0.7, 5], [0.27, 0.62, 3], [0.74, 0.6, 4], [0.93, 0.66, 1], [0.08, 0.9, 2], [0.2, 0.84, 6]];
    var sz = Math.max(12, Math.min(20, W * 0.018));
    spots.forEach(function (s, i) {
      var sway = reduce ? 0 : Math.sin(ts / 800 + i) * 2;
      stemFlower(g, s[0] * W, s[1] * H, s[2], sz, sway);
    });
  }
  function edgeBlooms(g, W, H) {
    var sz = Math.max(11, Math.min(16, W * 0.014));
    [[0.04, 0.72, 5], [0.06, 0.9, 0], [0.96, 0.74, 1], [0.94, 0.92, 4]].forEach(function (s) {
      stemFlower(g, s[0] * W, s[1] * H, s[2], sz, 0);
    });
  }
  function titleDress(g, W, H, ts, reduce) {
    var sz = Math.max(14, Math.min(24, W * 0.02));
    [[0.3, 0.8, 4], [0.62, 0.84, 0], [0.48, 0.92, 5], [0.7, 0.74, 1]].forEach(function (s, i) {
      var sway = reduce ? 0 : Math.sin(ts / 700 + i) * 2;
      stemFlower(g, s[0] * W, s[1] * H, s[2], sz, sway);
    });
    butterflies(g, W, H, ts, reduce, 3);
  }
  function bedPos(i, W, H) {
    var row = Math.floor(i / 6), col = i % 6;
    var y = H * (0.46 + row * 0.09);
    var px = pathX(y, W, H);
    var side = col < 3 ? -1 : 1;
    var k = col % 3;
    var edge = side < 0 ? W * 0.07 : W * 0.93;
    var span = Math.abs(px + side * W * 0.08 - edge);
    var x = px + side * (W * 0.08 + k * (span / 2.5));
    return { x: x + (rnd(i, 2) - 0.5) * 10, y: y + (rnd(i, 1) - 0.5) * 8 };
  }
  function gardenLife(g, W, H, ts, ids, reduce, grow, optStars) {
    var owned = {};
    ids.forEach(function (id) { owned[id] = true; });
    var count = ids.length;
    var sz = Math.max(13, Math.min(26, Math.min(W, H) * 0.03));
    for (var i = 0; i < 30; i++) {
      var p = bedPos(i, W, H);
      if (!owned[i]) {
        g.fillStyle = "rgba(109,76,55,0.32)";
        g.beginPath(); g.ellipse(p.x, p.y, 12, 5, 0, 0, 7); g.fill();
        g.strokeStyle = "rgba(80,130,50,0.4)"; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(p.x, p.y - 2); g.lineTo(p.x, p.y - 9); g.stroke();
      } else {
        var sway = reduce ? 0 : Math.sin(ts / 650 + i) * 2.2;
        var sc = grow && grow[i] != null ? grow[i] : 1;
        var stage = optStars && optStars[i] ? optStars[i] : 3;
        var mul = stage >= 3 ? 1 : stage === 2 ? 0.72 : 0.5;
        g.save();
        g.translate(p.x, p.y);
        g.scale(1, Math.max(0.02, sc));
        g.translate(-p.x, -p.y);
        stemFlower(g, p.x, p.y + sz * 1.6 * mul, i % 10, sz * mul, sway);
        g.restore();
      }
    }
    if (count >= 10) bunting(g, H * 0.34, W);
    if (count >= 15) birdbath(g, W * 0.18, H * 0.6, Math.max(16, W * 0.03));
    if (count >= 20) pond(g, W * 0.78, H * 0.56, Math.max(28, W * 0.06));
    if (count >= 24) arch(g, pathX(H * 0.48, W, H), H * 0.48, Math.max(30, W * 0.05));
    butterflies(g, W, H, ts, reduce, 1 + Math.min(4, Math.floor(count / 6)));
    if (count >= 30) {
      for (var s = 0; s < 8; s++) glint(g, rnd(s, 9) * W, H * 0.2 + rnd(s, 8) * H * 0.2, 4);
    }
  }
  function bunting(g, y, W) {
    g.strokeStyle = "rgba(90,60,40,0.4)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(16, y); g.quadraticCurveTo(W / 2, y + 16, W - 16, y); g.stroke();
    var cols = ["#e23b4a", "#ffd36b", "#2f7de1", "#3aaa4a", "#e85a9b"];
    var n = Math.max(8, Math.min(16, Math.round(W / 80)));
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n;
      var x = 16 + t * (W - 32);
      var yy = y + Math.sin(t * Math.PI) * 16;
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(x - 7, yy); g.lineTo(x + 7, yy); g.lineTo(x, yy + 14); g.closePath(); g.fill();
    }
  }
  function birdbath(g, x, y, s) {
    g.fillStyle = "#d7ccc8";
    g.fillRect(x - s * 0.12, y - s * 0.2, s * 0.24, s * 0.9);
    g.beginPath(); g.ellipse(x, y - s * 0.35, s * 0.7, s * 0.28, 0, 0, 7); g.fill();
    g.fillStyle = "#90caf9";
    g.beginPath(); g.ellipse(x, y - s * 0.38, s * 0.48, s * 0.16, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.7)";
    g.beginPath(); g.ellipse(x - s * 0.12, y - s * 0.42, s * 0.12, s * 0.05, 0, 0, 7); g.fill();
  }
  function pond(g, x, y, s) {
    g.fillStyle = "rgba(60,90,40,0.25)";
    g.beginPath(); g.ellipse(x, y + 6, s * 1.15, s * 0.48, 0, 0, 7); g.fill();
    var gr = g.createRadialGradient(x - s * 0.2, y - s * 0.1, s * 0.1, x, y, s);
    gr.addColorStop(0, "#b3e5fc"); gr.addColorStop(1, "#4fc3f7");
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, s, s * 0.42, 0, 0, 7); g.fill();
    g.fillStyle = "#66bb6a";
    g.beginPath(); g.ellipse(x + s * 0.2, y - s * 0.02, s * 0.28, s * 0.12, 0.4, 0, 7); g.fill();
    g.fillStyle = "#f48fb1";
    g.beginPath(); g.arc(x + s * 0.2, y - s * 0.08, s * 0.08, 0, 7); g.fill();
  }
  function arch(g, x, y, s) {
    g.strokeStyle = "#8d6e63"; g.lineWidth = Math.max(4, s * 0.12);
    g.beginPath(); g.moveTo(x - s, y + s * 0.8); g.quadraticCurveTo(x, y - s * 1.3, x + s, y + s * 0.8); g.stroke();
    [0.15, 0.4, 0.65, 0.9].forEach(function (t, i) {
      var px = x - s + t * s * 2;
      var py = y + s * 0.2 - Math.sin(t * Math.PI) * s * 0.9;
      piece(g, px, py, s * 0.22, i % 10, false);
    });
  }
  function butterflies(g, W, H, ts, reduce, n) {
    var cols = ["#ffb74d", "#f48fb1", "#81d4fa", "#ce93d8", "#fff176"];
    for (var b = 0; b < n; b++) {
      var ph = ts / 1000 * (0.6 + b * 0.12) + b * 2;
      var x = reduce ? W * (0.2 + b * 0.15) : W * 0.5 + Math.sin(ph * 0.7 + b) * W * 0.34;
      var y = reduce ? H * 0.42 + b * 28 : H * 0.42 + Math.sin(ph * 1.2 + b) * H * 0.12;
      butterfly(g, x, y, cols[b % cols.length], reduce ? 0.8 : Math.abs(Math.sin(ts / 140 + b)));
    }
  }
  function butterfly(g, x, y, col, wing) {
    g.save(); g.translate(x, y);
    var f = 0.35 + wing * 0.65;
    g.fillStyle = col;
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.ellipse(s * 7 * f, -3, 7 * f, 5, s * 0.45, 0, 7); g.fill();
      g.beginPath(); g.ellipse(s * 5 * f, 4, 5 * f, 3.4, -s * 0.35, 0, 7); g.fill();
    });
    g.fillStyle = "#4e342e";
    g.fillRect(-1.1, -7, 2.2, 14);
    g.beginPath(); g.arc(0, -7, 2, 0, 7); g.fill();
    g.restore();
  }
  function bird(g, x, y, ts, reduce) {
    var bob = reduce ? 0 : Math.sin(ts / 500) * 3;
    g.strokeStyle = "#5d4037"; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x - 8, y + bob); g.quadraticCurveTo(x - 2, y - 6 + bob, x + 4, y + bob);
    g.moveTo(x + 4, y + bob); g.quadraticCurveTo(x + 10, y - 5 + bob, x + 16, y + 1 + bob);
    g.stroke();
  }

  root.SSArt = {
    PAL: PAL, SHAPE: SHAPE, THEMES: THEMES, geom: geom, piece: piece,
    potBack: potBack, potFront: potFront, clipWindow: clipWindow,
    solvedGlow: solvedGlow, burstRing: burstRing, hintArrow: hintArrow,
    scene: scene, glint: glint
  };
})(this);
