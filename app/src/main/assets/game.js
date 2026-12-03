/* Deep Hook: a one-minute fishing mini game that pays out tank coins */
var FTYPES = [
  { id: 'small', w: 50, r: 11, v: 5, sp: [70, 110], depth: [.25, .6], hue: [180, 220] },
  { id: 'mid', w: 30, r: 16, v: 10, sp: [50, 80], depth: [.4, .8], hue: [10, 40] },
  { id: 'big', w: 12, r: 24, v: 20, sp: [30, 50], depth: [.6, .95], hue: [260, 300] },
  { id: 'gold', w: 4, r: 14, v: 50, sp: [120, 160], depth: [.7, .95], hue: [46, 50] },
  { id: 'jelly', w: 14, r: 16, v: 0, sp: [15, 30], depth: [.3, .9], hue: [300, 330] },
  { id: 'boot', w: 6, r: 14, v: 1, sp: [0, 0], depth: [1, 1], hue: [0, 0] }
];

var Game = {
  W: 0, H: 0, dpr: 1, t: 0, running: false, playing: false,
  best: Store.get('fishBest', 0),
  init: function () {
    Game.cv = document.getElementById('game'); Game.c = Game.cv.getContext('2d');
    document.getElementById('g-start').addEventListener('click', Game.start);
    Game.cv.addEventListener('pointerdown', function (e) { Game.hold = true; Game.tx = Game.px(e); });
    Game.cv.addEventListener('pointermove', function (e) { if (Game.hold) Game.tx = Game.px(e); });
    window.addEventListener('pointerup', function () { Game.hold = false; });
    window.addEventListener('resize', Game.resize);
    App.on('view', function (v) { if (v === 'game') { Game.resize(); Game.loop(); } else Game.running = false; });
    Game.showMenu();
  },
  px: function (e) { return e.clientX - Game.cv.getBoundingClientRect().left; },
  resize: function () {
    var r = Game.cv.getBoundingClientRect(); if (!r.width) return;
    Game.dpr = Math.min(2, window.devicePixelRatio || 1);
    Game.W = r.width; Game.H = r.height; Game.cv.width = r.width * Game.dpr; Game.cv.height = r.height * Game.dpr;
    Game.sea = Math.max(70, Game.H * .2); Game.bottom = Game.H - 20;
    if (!Game.boat) { Game.boat = Game.W / 2; Game.tx = Game.W / 2; Game.hook = { x: Game.W / 2, y: Game.sea, fish: null }; }
  },
  showMenu: function () {
    document.getElementById('g-menu').classList.remove('off');
    document.getElementById('g-last').textContent = Game.best ? 'Best score: ' + Game.best : '';
  },
  start: function () {
    App.buzz(15);
    Game.resize();
    Game.score = 0; Game.time = 60; Game.fish = []; Game.fx = []; Game.playing = true; Game.flash = 0;
    Game.hook = { x: Game.boat, y: Game.sea, fish: null };
    for (var i = 0; i < 9; i++) Game.spawn(true);
    document.getElementById('g-menu').classList.add('off');
  },
  spawn: function (anywhere) {
    var tot = 0, i; FTYPES.forEach(function (f) { tot += f.w; });
    var r = Math.random() * tot, T = FTYPES[0];
    for (i = 0; i < FTYPES.length; i++) { r -= FTYPES[i].w; if (r <= 0) { T = FTYPES[i]; break; } }
    var dir = Math.random() < .5 ? 1 : -1, d = rnd(T.depth[0], T.depth[1]);
    var y = T.id === 'boot' ? Game.bottom - 8 : Game.sea + 30 + d * (Game.bottom - Game.sea - 60);
    Game.fish.push({ T: T, x: anywhere || T.id === 'boot' ? rnd(30, Game.W - 30) : (dir > 0 ? -30 : Game.W + 30), y: y, y0: y, dir: dir, sp: rnd(T.sp[0], T.sp[1]), hue: rnd(T.hue[0], T.hue[1]), ph: rnd(0, 6) });
  },
  end: function () {
    Game.playing = false;
    var coins = Math.round(Game.score / 2);
    App.addCoins(coins);
    if (Game.score > Game.best) { Game.best = Game.score; Store.set('fishBest', Game.best); }
    App.toast('Score ' + Game.score + ' · +' + coins + ' coins');
    App.buzz(300);
    Game.showMenu();
  },
  loop: function () {
    if (Game.running) return; Game.running = true; var last = performance.now();
    var f = function (now) {
      if (!Game.running) return;
      var dt = Math.min(.05, (now - last) / 1000); last = now; Game.t += dt;
      if (Game.playing) Game.update(dt);
      Game.draw();
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  },
  update: function (dt) {
    var h = Game.hook;
    Game.time -= dt; if (Game.time <= 0) { Game.time = 0; Game.end(); return; }
    Game.boat += clamp(Game.tx - Game.boat, -320 * dt, 320 * dt);
    h.x += (Game.boat - h.x) * Math.min(1, dt * 3);
    if (Game.hold && !h.fish && !h.stung) h.y = Math.min(Game.bottom, h.y + 170 * dt);
    else h.y = Math.max(Game.sea, h.y - (h.fish ? 230 : 300) * dt);
    if (h.y <= Game.sea + .5) { h.stung = false; if (h.fish) { var v = h.fish.T.v; Game.score += v; Game.fx.push({ x: h.x, y: Game.sea - 20, s: h.fish.T.id === 'boot' ? 'boot +1' : '+' + v, a: 1 }); App.buzz(h.fish.T.id === 'gold' ? 120 : 30); h.fish = null; } }

    Game.fish.forEach(function (f) {
      if (f.T.id === 'jelly') { f.x += f.dir * f.sp * dt; f.y = f.y0 + Math.sin(Game.t * 1.5 + f.ph) * 25; }
      else if (f.T.id !== 'boot') { f.x += f.dir * f.sp * dt; f.y = f.y0 + Math.sin(Game.t * 2 + f.ph) * 6; }
      if (!h.fish && !h.stung && h.y > Game.sea + 10 && Math.hypot(f.x - h.x, f.y - h.y) < f.T.r + 8) {
        if (f.T.id === 'jelly') { h.stung = true; Game.time = Math.max(0, Game.time - 5); Game.flash = 1; App.buzz(200); Game.fx.push({ x: h.x, y: h.y, s: 'Ouch! −5s', a: 1 }); }
        else { h.fish = f; f.gone = true; }
      }
    });
    Game.fish = Game.fish.filter(function (f) { return !f.gone && f.x > -60 && f.x < Game.W + 60; });
    while (Game.fish.length < 9) Game.spawn(false);
    Game.fx.forEach(function (e) { e.y -= 30 * dt; e.a -= dt * .8; });
    Game.fx = Game.fx.filter(function (e) { return e.a > 0; });
    Game.flash = Math.max(0, Game.flash - dt * 2);
    document.getElementById('g-score').textContent = 'Score ' + Game.score;
    document.getElementById('g-time').textContent = Math.ceil(Game.time) + 's';
  },
  drawFish: function (c, f, x, y, dir) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    if (f.T.id === 'boot') {
      c.fillStyle = '#5a3d2b'; c.beginPath(); c.moveTo(-8, -16); c.lineTo(4, -16); c.lineTo(4, -2); c.lineTo(16, 0); c.lineTo(16, 6); c.lineTo(-8, 6); c.closePath(); c.fill();
      c.fillStyle = '#3e2a1d'; c.fillRect(-8, 4, 24, 3);
    } else {
      if (f.T.id === 'gold') { c.shadowColor = '#ffd84a'; c.shadowBlur = 14; }
      drawPet(c, f.T.id === 'jelly' ? 'jelly' : 'fish', f.T.r, f.hue, Game.t, { mood: 1, ph: f.ph, moving: true });
    }
    c.restore();
  },
  draw: function () {
    var c = Game.c, W = Game.W, H = Game.H, S = Game.sea, g, i;
    if (!W) return;
    c.setTransform(Game.dpr, 0, 0, Game.dpr, 0, 0);
    var L = Tank.light();
    g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, col(205, 70, 25 + 50 * L)); g.addColorStop(1, col(195, 60, 45 + 40 * L)); c.fillStyle = g; c.fillRect(0, 0, W, S);
    g = c.createLinearGradient(0, S, 0, H); g.addColorStop(0, col(190, 70, 22 + 35 * L)); g.addColorStop(1, col(215, 75, 6 + 14 * L)); c.fillStyle = g; c.fillRect(0, S, W, H - S);
    c.fillStyle = col(40, 40, 20 + 25 * L); c.fillRect(0, Game.bottom, W, H - Game.bottom);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath();
    for (i = 0; i <= W; i += 10) c.lineTo(i, S + Math.sin(i * .05 + Game.t * 2) * 3); c.stroke();
    (Game.fish || []).forEach(function (f) { Game.drawFish(c, f, f.x, f.y, f.dir); });

    var h = Game.hook || { x: W / 2, y: S }, bx = Game.boat || W / 2;
    var by = S - 6 + Math.sin(Game.t * 2) * 2;
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(bx + 26, by - 30); c.lineTo(h.x, h.y); c.stroke();
    c.strokeStyle = h.stung ? '#ff6b57' : '#dfe6ea'; c.lineWidth = 2.5; c.beginPath(); c.arc(h.x, h.y + 6, 6, Math.PI * .1, Math.PI * 1.1, false); c.moveTo(h.x + 6, h.y + 6); c.lineTo(h.x + 6, h.y - 4); c.stroke();
    if (h.fish) Game.drawFish(c, h.fish, h.x, h.y + 14 + h.fish.T.r * .5, 1);

    c.fillStyle = '#c4673e'; c.beginPath(); c.moveTo(bx - 40, by - 12); c.lineTo(bx + 40, by - 12); c.lineTo(bx + 28, by + 6); c.lineTo(bx - 28, by + 6); c.fill();
    c.fillStyle = '#f0e2c8'; c.fillRect(bx - 40, by - 15, 80, 4);
    circ(c, bx - 6, by - 26, 8, '#f2c39b'); c.fillStyle = '#ff6b57'; c.fillRect(bx - 14, by - 34, 16, 5);
    c.strokeStyle = '#5a3d2b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx, by - 18); c.lineTo(bx + 26, by - 30); c.stroke();

    Game.fx.forEach(function (e) { c.globalAlpha = Math.max(0, e.a); c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText(e.s, e.x, e.y); });
    c.globalAlpha = 1;
    if (Game.flash > 0) { c.fillStyle = 'rgba(255,80,80,' + Game.flash * .3 + ')'; c.fillRect(0, 0, W, H); }
  }
};
Game.fx = [];
Game.init();
