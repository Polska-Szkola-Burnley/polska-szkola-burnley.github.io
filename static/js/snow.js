/*
 * Delikatny padający śnieg na stronie głównej.
 * - aktywuje się automatycznie w okresie świątecznym (1.12 - 6.01),
 * - można go wyłączyć/włączyć przyciskiem (preferencja w localStorage),
 * - respektuje prefers-reduced-motion,
 * - ?snow=1 / ?snow=0 wymusza stan (przydatne do testów).
 */
(function () {
  'use strict';

  var KEY = 'psb-snow';
  var now = new Date();
  var month = now.getMonth();
  var day = now.getDate();
  var inSeason = month === 11 || (month === 0 && day <= 6);

  var params = new URLSearchParams(window.location.search);
  var forced = params.get('snow');

  var pref = null;
  try { pref = window.localStorage.getItem(KEY); } catch (e) {}
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var enabled;
  if (forced === '1' || forced === '0') enabled = forced === '1';
  else if (pref === 'on') enabled = true;
  else if (pref === 'off') enabled = false;
  else enabled = inSeason && !reduce;

  if (!inSeason && forced !== '1') return;

  var canvas = document.createElement('canvas');
  canvas.className = 'snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'snow-toggle';
  btn.setAttribute('aria-label', 'Włącz lub wyłącz padający śnieg');
  btn.innerHTML = '&#10052;';
  document.body.appendChild(btn);

  var ctx = canvas.getContext('2d');
  var flakes = [];
  var W = 0, H = 0, DPR = 1;
  var rafId = null, lastTime = 0;

  function rand(min, max) { return min + Math.random() * (max - min); }

  function makeFlake(anywhere) {
    var r = rand(1, 3.2);
    return {
      x: rand(0, W),
      y: anywhere ? rand(0, H) : rand(-20, -5),
      r: r,
      vy: rand(0.35, 1.15) * (0.6 + r / 4),
      vx: rand(-0.25, 0.25),
      sway: rand(0.4, 1.4),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.008, 0.022),
      alpha: rand(0.5, 0.95)
    };
  }

  function targetCount() {
    if (W < 600) return 26;
    if (W < 1024) return 42;
    return 60;
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var target = targetCount();
    while (flakes.length < target) flakes.push(makeFlake(true));
    if (flakes.length > target) flakes.length = target;
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.phase += f.speed * dt * 16;
      f.y += f.vy * dt * 16;
      f.x += (f.vx + Math.sin(f.phase) * f.sway * 0.25) * dt * 16;

      if (f.y > H + 10) {
        f.y = rand(-20, -5);
        f.x = rand(0, W);
      }
      if (f.x < -10) f.x = W + 10;
      if (f.x > W + 10) f.x = -10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + f.alpha + ')';
      ctx.fill();
    }
  }

  function tick(time) {
    if (!enabled || document.hidden) { rafId = null; return; }
    if (!lastTime) lastTime = time;
    var dt = Math.min(3, (time - lastTime) / 16.67);
    lastTime = time;
    draw(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    if (rafId !== null || !enabled) return;
    lastTime = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    ctx.clearRect(0, 0, W, H);
  }

  function updateButton() {
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.title = enabled ? 'Wyłącz padający śnieg' : 'Włącz padający śnieg';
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
    if (enabled) draw(1);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (enabled) start();
  });

  resize();
  updateButton();
  if (enabled) start();
})();
