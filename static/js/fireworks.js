/*
 * Fajerwerki na stronie głównej (zamiast śniegu).
 * - można wyłączyć/włączyć przyciskiem (preferencja w localStorage),
 * - respektuje prefers-reduced-motion,
 * - ?fireworks=1 / ?fireworks=0 wymusza stan (przydatne do testów).
 */
(function () {
  'use strict';

  var KEY = 'psb-fireworks';
  var params = new URLSearchParams(window.location.search);
  var forced = params.get('fireworks');

  var pref = null;
  try { pref = window.localStorage.getItem(KEY); } catch (e) {}
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var enabled;
  if (forced === '1' || forced === '0') enabled = forced === '1';
  else if (pref === 'on') enabled = true;
  else if (pref === 'off') enabled = false;
  else enabled = !reduce;

  var canvas = document.createElement('canvas');
  canvas.className = 'fireworks-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fireworks-toggle';
  btn.setAttribute('aria-label', 'Włącz lub wyłącz fajerwerki');
  btn.innerHTML = '&#10022;'; // sparkle
  document.body.appendChild(btn);

  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var rafId = null, lastTime = 0;
  var rockets = [];
  var particles = [];
  var spawnTimer = 0;

  var colors = [
    [255, 215, 90],   // gold
    [255, 110, 110],  // red
    [120, 200, 255],  // blue
    [160, 255, 160],  // green
    [255, 170, 255],  // pink
    [255, 255, 255]   // white
  ];

  function rand(min, max) { return min + Math.random() * (max - min); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function spawnRocket() {
    var color = pick(colors);
    rockets.push({
      x: rand(W * 0.15, W * 0.85),
      y: H + 10,
      vx: rand(-1.2, 1.2),
      vy: rand(-10.5, -8.0),
      targetY: rand(H * 0.18, H * 0.45),
      color: color,
      trail: []
    });
  }

  function explode(x, y, color) {
    var count = Math.floor(rand(40, 70));
    for (var i = 0; i < count; i++) {
      var angle = rand(0, Math.PI * 2);
      var speed = rand(1.2, 4.8) * (0.6 + Math.random() * 0.6);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: rand(0.008, 0.016),
        size: rand(1.2, 2.4),
        color: color,
        twinkle: Math.random() > 0.6
      });
    }
    // small glitter core
    for (var j = 0; j < 12; j++) {
      var a2 = rand(0, Math.PI * 2);
      var s2 = rand(0.3, 1.6);
      particles.push({
        x: x, y: y,
        vx: Math.cos(a2) * s2,
        vy: Math.sin(a2) * s2,
        life: 1,
        decay: rand(0.015, 0.025),
        size: rand(0.8, 1.4),
        color: [255, 255, 230],
        twinkle: true
      });
    }
  }

  function draw(dt) {
    // fade trail for motion effect
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // rockets
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 8) r.trail.shift();
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 0.06 * dt; // gravity slows ascent

      // trail
      for (var t = 0; t < r.trail.length; t++) {
        var p = r.trail[t];
        var ta = (t + 1) / r.trail.length * 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + r.color[0] + ',' + r.color[1] + ',' + r.color[2] + ',' + ta + ')';
        ctx.fill();
      }

      // head
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,240,0.9)';
      ctx.fill();

      if (r.vy >= -2.2 || r.y <= r.targetY) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    // particles
    for (var j = particles.length - 1; j >= 0; j--) {
      var pt = particles[j];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 0.04 * dt; // gravity
      pt.vx *= Math.pow(0.985, dt);
      pt.vy *= Math.pow(0.985, dt);
      pt.life -= pt.decay * dt;

      if (pt.life <= 0) {
        particles.splice(j, 1);
        continue;
      }

      var alpha = Math.max(0, pt.life);
      if (pt.twinkle) alpha *= 0.6 + 0.4 * Math.sin((1 - pt.life) * 30);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + pt.color[0] + ',' + pt.color[1] + ',' + pt.color[2] + ',' + alpha.toFixed(3) + ')';
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(time) {
    if (!enabled || document.hidden) { rafId = null; return; }
    if (!lastTime) lastTime = time;
    var dt = Math.min(3, (time - lastTime) / 16.67);
    lastTime = time;

    // spawn rockets periodically (not too many)
    spawnTimer -= dt;
    var maxRockets = W < 600 ? 1 : 2;
    if (spawnTimer <= 0 && rockets.length < maxRockets) {
      spawnRocket();
      // occasional double burst
      if (Math.random() > 0.7 && rockets.length < maxRockets) spawnRocket();
      spawnTimer = rand(35, 75); // in ~frames
    }

    // cap particles for safety
    if (particles.length > 350) particles.splice(0, particles.length - 350);

    draw(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (rafId !== null || !enabled) return;
    lastTime = 0;
    spawnTimer = rand(5, 20); // quick first firework
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    rockets = [];
    particles = [];
    ctx.clearRect(0, 0, W, H);
  }

  function updateButton() {
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.title = enabled ? 'Wyłącz fajerwerki' : 'Włącz fajerwerki';
  }

  function setEnabled(state) {
    enabled = state;
    updateButton();
    if (enabled) { start(); } else { stop(); }
    try { window.localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) {}
  }

  btn.addEventListener('click', function () { setEnabled(!enabled); });

  window.addEventListener('resize', function () {
    resize();
    if (!enabled) ctx.clearRect(0, 0, W, H);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; }
    } else if (enabled) {
      // clear stale trails after tab switch
      ctx.clearRect(0, 0, W, H);
      start();
    }
  });

  resize();
  updateButton();
  if (enabled) start();
})();
