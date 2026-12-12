/* Time-based juice: easing, trauma shake, and a fixed particle pool.
   Velocities are in game-pixels per second so 120 Hz screens do not run effects faster. */
(function (root) {
  const E = {
    linear: function (t) { return t; },
    outCubic: function (t) { return 1 - Math.pow(1 - t, 3); },
    inCubic: function (t) { return t * t * t; },
    outBack: function (t, s) {
      s = s == null ? 1.70158 : s;
      return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
    }
  };

  function noise1(x) {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    const h = function (n) {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return (s - Math.floor(s)) * 2 - 1;
    };
    return h(i) * (1 - u) + h(i + 1) * u;
  }

  const POOL = 300;
  const P = new Array(POOL);
  for (let i = 0; i < POOL; i++) P[i] = { on: false };

  const sprites = {};
  function sprite(name, paint) {
    if (sprites[name]) return sprites[name];
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    paint(c.getContext("2d"));
    sprites[name] = c;
    return c;
  }
  function bootSprites() {
    const colors = ["#ffd56a", "#ff5d45", "#7ad14f", "#ffffff", "#7fd4ea", "#c98448"];
    colors.forEach(function (col, i) {
      sprite("c" + i, function (g) {
        g.fillStyle = col;
        g.fillRect(4, 2, 8, 12);
      });
    });
    sprite("star", function (g) {
      g.fillStyle = "#ffd56a";
      g.beginPath();
      g.moveTo(8, 1);
      g.lineTo(10, 6);
      g.lineTo(15, 6);
      g.lineTo(11, 10);
      g.lineTo(13, 15);
      g.lineTo(8, 12);
      g.lineTo(3, 15);
      g.lineTo(5, 10);
      g.lineTo(1, 6);
      g.lineTo(6, 6);
      g.closePath();
      g.fill();
    });
    sprite("drop", function (g) {
      g.fillStyle = "#e7f8ff";
      g.beginPath();
      g.arc(8, 8, 5, 0, Math.PI * 2);
      g.fill();
    });
  }
  bootSprites();

  let reduced = false;
  let trauma = 0;
  const bursts = [];
  const MAX_PX = 2;

  function setReduced(v) { reduced = !!v; }

  function canBurst(big) {
    const now = root.performance ? performance.now() : 0;
    for (let i = bursts.length - 1; i >= 0; i--) if (bursts[i] < now) bursts.splice(i, 1);
    if (big) { bursts.length = 0; bursts.push(now + 1200); return true; }
    if (bursts.length >= 2) return false;
    bursts.push(now + 700);
    return true;
  }

  function emit(o) {
    let n = o.n || 0;
    if (o.kind === "ring" && reduced) return;
    if (reduced && n <= 16 && o.kind !== "drop") return;
    if (reduced) n = Math.max(1, Math.ceil(n / 3));
    const speed = o.speed || 160;
    const life = o.life || 700;
    const grav = o.gravity == null ? 800 : o.gravity;
    for (let i = 0; i < POOL && n > 0; i++) {
      const p = P[i];
      if (p.on) continue;
      const a = o.aim == null ? Math.random() * Math.PI * 2 : o.aim + (Math.random() - 0.5) * (o.spread || 1);
      const v = speed * (0.45 + Math.random() * 0.7);
      p.on = true;
      p.x = o.x;
      p.y = o.y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v + (o.lift || 0);
      p.t = 0;
      p.life = life * (0.75 + Math.random() * 0.4);
      p.kind = o.kind || "confetti";
      p.spr = o.kind === "star" ? "star" : o.kind === "drop" ? "drop" : o.kind === "chip" ? "c5" : "c" + (i % 5);
      p.rot = Math.random() * 6;
      p.vr = (Math.random() - 0.5) * 8;
      p.grav = grav;
      p.r = o.r || 6;
      p.grow = o.grow || 90;
      p.col = o.color || "#fff";
      n--;
    }
  }

  function step(dt) {
    const s = dt / 1000;
    for (let i = 0; i < POOL; i++) {
      const p = P[i];
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; continue; }
      if (p.kind === "ring") { p.r += p.grow * s; continue; }
      p.vy += p.grav * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.rot += p.vr * s;
    }
  }

  function draw(ctx) {
    for (let i = 0; i < POOL; i++) {
      const p = P[i];
      if (!p.on) continue;
      const u = p.t / p.life;
      let a = 1 - u;
      if (u > 0.6) a = (1 - u) / 0.4;
      ctx.globalAlpha = Math.max(0, a);
      if (p.kind === "ring") {
        ctx.strokeStyle = p.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const shrink = u > 0.6 ? 1 - ((u - 0.6) / 0.4) * 0.45 : 1;
        const img = sprites[p.spr];
        if (!img) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(shrink, shrink);
        ctx.drawImage(img, -6, -6, 12, 12);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function clear() {
    for (let i = 0; i < POOL; i++) P[i].on = false;
    trauma = 0;
    bursts.length = 0;
  }

  function addTrauma(amount) {
    if (reduced) return;
    trauma = Math.min(1, trauma + amount);
  }

  function shake(now, dt) {
    trauma = Math.max(0, trauma - dt / 1000);
    const s = trauma * trauma;
    const gain = 2 / (0.12 * 0.12);
    const amp = Math.min(MAX_PX, s * gain);
    const f = now * 0.03;
    return { x: amp * noise1(f), y: amp * noise1(f + 99) };
  }

  root.Juice = {
    E: E,
    setReduced: setReduced,
    canBurst: canBurst,
    emit: emit,
    step: step,
    draw: draw,
    clear: clear,
    addTrauma: addTrauma,
    shake: shake
  };
})(window);
