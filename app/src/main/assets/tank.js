/* Digital aquarium / habitat with pets, food, hunger, growth, decor and shop */
var KINDS = {
  fish:   { hab: 'ocean',  name: 'Fish',        price: 30, move: 'swim',    speed: 60, r: 20, hue: [0, 360] },
  jelly:  { hab: 'ocean',  name: 'Jellyfish',   price: 45, move: 'float',   speed: 22, r: 18, hue: [260, 340] },
  turtle: { hab: 'ocean',  name: 'Turtle',      price: 70, move: 'swim',    speed: 28, r: 26, hue: [90, 150] },
  crab:   { hab: 'ocean',  name: 'Crab',        price: 40, move: 'walk',    speed: 40, r: 16, hue: [0, 25] },
  snail:  { hab: 'ocean',  name: 'Snail',       price: 25, move: 'walk',    speed: 7,  r: 13, hue: [20, 50] },
  octo:   { hab: 'ocean',  name: 'Octopus',     price: 80, move: 'jet',     speed: 70, r: 20, hue: [290, 360] },
  alien:  { hab: 'space',  name: 'Blob alien',  price: 40, move: 'hop',     speed: 45, r: 18, hue: [80, 170] },
  ufo:    { hab: 'space',  name: 'Mini UFO',    price: 60, move: 'swim',    speed: 70, r: 18, hue: [160, 220] },
  star:   { hab: 'space',  name: 'Star sprite', price: 35, move: 'float',   speed: 25, r: 15, hue: [40, 60] },
  frog:   { hab: 'forest', name: 'Frog',        price: 40, move: 'hop',     speed: 60, r: 16, hue: [85, 140] },
  fly:    { hab: 'forest', name: 'Butterfly',   price: 35, move: 'flutter', speed: 55, r: 15, hue: [0, 360] },
  bug:    { hab: 'forest', name: 'Ladybug',     price: 20, move: 'walk',    speed: 18, r: 9,  hue: [0, 10] },
  cat:    { hab: 'cat',    name: 'Cat',         price: 80, move: 'walk',    speed: 45, r: 28, hue: [20, 45] },
  kitten: { hab: 'cat',    name: 'Kitten',      price: 55, move: 'walk',    speed: 75, r: 18, hue: [20, 45] }
};
var DECOR = {
  plant:   { habs: ['ocean', 'space', 'forest'], name: 'Seaweed', price: 15 },
  coral:   { habs: ['ocean'], name: 'Coral', price: 25 },
  castle:  { habs: ['ocean'], name: 'Castle', price: 40 },
  chest:   { habs: ['ocean'], name: 'Treasure chest', price: 35 },
  rock:    { habs: ['ocean', 'space', 'forest'], name: 'Rocks', price: 10 },
  crystal: { habs: ['space'], name: 'Crystals', price: 30 },
  flag:    { habs: ['space'], name: 'Flag', price: 15 },
  mush:    { habs: ['forest'], name: 'Mushrooms', price: 20 },
  log:     { habs: ['forest'], name: 'Log', price: 20 },
  cattree: { habs: ['cat'], name: 'Cat tree', price: 40 },
  cushion: { habs: ['cat'], name: 'Cushion bed', price: 25 },
  yarn:    { habs: ['cat'], name: 'Yarn ball', price: 10 },
  pot:     { habs: ['cat'], name: 'Plant pot', price: 20 }
};
var HAB_NAMES = { ocean: 'Ocean', space: 'Space', forest: 'Terrarium', cat: 'Cat room' };
var FOOD_NAMES = { ocean: 'flakes', space: 'star dust', forest: 'bugs', cat: 'kibble' };
var HUNGER_HOURS = 12;

function rnd(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ---------- drawing helpers ---------- */
function col(h, s, l, a) { if (h < 0) return 'hsla(0,0%,' + l + '%,' + (a == null ? 1 : a) + ')'; return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }
function ell(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7); c.fillStyle = fill; c.fill(); }
function circ(c, x, y, r, fill) { ell(c, x, y, r, r, fill); }
function eye(c, x, y, r, mood) {
  circ(c, x, y, r, '#fff');
  circ(c, x + r * .25, y + (mood < 0 ? r * .3 : 0), r * .55, '#14202a');
  circ(c, x + r * .4, y - r * .25, r * .2, '#fff');
  if (mood < 0) { c.strokeStyle = '#14202a'; c.lineWidth = Math.max(1, r * .3); c.beginPath(); c.moveTo(x - r, y - r * 1.2); c.lineTo(x + r, y - r * .7); c.stroke(); }
}
function mouth(c, x, y, w, mood) {
  c.strokeStyle = '#14202a'; c.lineWidth = Math.max(1, w * .3); c.lineCap = 'round'; c.beginPath();
  if (mood > 0) c.arc(x, y - w * .4, w, .3, Math.PI - .3);
  else if (mood < 0) c.arc(x, y + w * .9, w, Math.PI + .4, -.4);
  else { c.moveTo(x - w * .7, y); c.lineTo(x + w * .7, y); }
  c.stroke();
}

function drawPet(c, kind, r, hue, t, o) {
  var m = o.mood, ph = o.ph || 0, mv = o.moving ? 1 : .3, i, a;
  switch (kind) {
    case 'fish':
      var w = Math.sin(t * 10 + ph) * .3 * mv;
      c.save(); c.translate(-r * .8, 0); c.rotate(w);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-r * .75, -r * .55); c.quadraticCurveTo(-r * .55, 0, -r * .75, r * .55); c.closePath(); c.fillStyle = col(hue, 75, 42); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-r * .3, -r * .5); c.quadraticCurveTo(0, -r * 1.05, r * .35, -r * .5); c.fillStyle = col(hue, 75, 45); c.fill();
      ell(c, 0, 0, r, r * .62, col(hue, 80, 58));
      ell(c, r * .1, r * .22, r * .7, r * .28, col(hue, 80, 72));
      c.beginPath(); c.moveTo(-r * .15, r * .1); c.quadraticCurveTo(-r * .3, r * .5 + w * r * .3, r * .1, r * .35); c.fillStyle = col(hue, 75, 45); c.fill();
      eye(c, r * .5, -r * .12, r * .17, m); mouth(c, r * .82, r * .15, r * .12, m);
      break;
    case 'jelly':
      var p = 1 + Math.sin(t * 3 + ph) * .08;
      c.globalAlpha *= .85;
      c.strokeStyle = col(hue, 80, 75, .8); c.lineWidth = r * .12; c.lineCap = 'round';
      for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * .3, 0); for (a = 1; a <= 6; a++) c.lineTo(i * r * .3 + Math.sin(t * 3 + a + i + ph) * r * .15, a * r * .25 * p); c.stroke(); }
      c.beginPath(); c.ellipse(0, 0, r * p, r * 1.0 / p, 0, Math.PI, 0); c.closePath(); c.fillStyle = col(hue, 85, 72, .9); c.fill();
      ell(c, -r * .35, -r * .55, r * .25, r * .15, 'rgba(255,255,255,.45)');
      c.globalAlpha /= .85;
      eye(c, -r * .3, -r * .3, r * .13, m); eye(c, r * .3, -r * .3, r * .13, m); mouth(c, 0, -r * .08, r * .12, m);
      break;
    case 'turtle':
      var f = Math.sin(t * 4 + ph) * .5 * mv;
      c.fillStyle = col(hue, 45, 55);
      c.save(); c.translate(r * .5, r * .45); c.rotate(.6 + f); c.beginPath(); c.ellipse(r * .3, 0, r * .45, r * .16, 0, 0, 7); c.fill(); c.restore();
      c.save(); c.translate(-r * .55, r * .45); c.rotate(-.6 - f); c.beginPath(); c.ellipse(-r * .2, 0, r * .3, r * .13, 0, 0, 7); c.fill(); c.restore();
      circ(c, r * 1.05, -r * .05, r * .34, col(hue, 45, 58));
      ell(c, 0, 0, r, r * .62, col(hue, 50, 32));
      c.strokeStyle = col(hue, 45, 22); c.lineWidth = r * .07;
      c.beginPath(); c.ellipse(0, -r * .05, r * .45, r * .3, 0, 0, 7); c.moveTo(-r * .45, 0); c.lineTo(-r * .9, -r * .1); c.moveTo(r * .45, 0); c.lineTo(r * .9, -r * .1); c.moveTo(0, -r * .35); c.lineTo(0, -r * .6); c.stroke();
      eye(c, r * 1.15, -r * .15, r * .1, m); mouth(c, r * 1.2, r * .08, r * .08, m);
      break;
    case 'crab':
      var cl = Math.abs(Math.sin(t * 3 + ph)) * .5;
      c.strokeStyle = col(hue, 75, 40); c.lineWidth = r * .14; c.lineCap = 'round';
      for (i = 0; i < 3; i++) { var lg = Math.sin(t * 12 + i) * r * .12 * mv; c.beginPath(); c.moveTo(-r * .5, r * .2); c.lineTo(-r * 1.1, r * .55 + lg); c.moveTo(r * .5, r * .2); c.lineTo(r * 1.1, r * .55 - lg); c.stroke(); c.translate(0, r * .12); }
      c.translate(0, -r * .36);
      c.beginPath(); c.moveTo(-r * .5, -r * .2); c.lineTo(-r * 1.1, -r * .6); c.moveTo(r * .5, -r * .2); c.lineTo(r * 1.1, -r * .6); c.moveTo(-r * .25, -r * .4); c.lineTo(-r * .3, -r * .9); c.moveTo(r * .25, -r * .4); c.lineTo(r * .3, -r * .9); c.stroke();
      [-1, 1].forEach(function (s) {
        c.fillStyle = col(hue, 80, 50); c.beginPath(); c.arc(s * r * 1.2, -r * .75, r * .35, s > 0 ? -1.2 + cl : Math.PI + 1.2 - cl, s > 0 ? 4.5 - cl : Math.PI - 4.5 + cl, s < 0); c.lineTo(s * r * 1.2, -r * .75); c.fill();
      });
      ell(c, 0, 0, r, r * .62, col(hue, 80, 52));
      eye(c, -r * .3, -r * .95, r * .16, m); eye(c, r * .3, -r * .95, r * .16, m); mouth(c, 0, r * .1, r * .15, m);
      break;
    case 'snail':
      var st = 1 + Math.sin(t * 2 + ph) * .06 * mv;
      c.fillStyle = col(hue, 35, 70); c.beginPath(); c.ellipse(r * .2 * st, r * .55, r * 1.2 * st, r * .32, 0, 0, 7); c.fill();
      c.strokeStyle = col(hue, 35, 60); c.lineWidth = r * .1; c.beginPath(); c.moveTo(r * 1.0, r * .4); c.lineTo(r * 1.25, -r * .3); c.moveTo(r * .8, r * .4); c.lineTo(r * .9, -r * .2); c.stroke();
      circ(c, r * 1.25, -r * .35, r * .14, '#14202a');
      circ(c, -r * .05, -r * .1, r * .78, col(hue, 70, 48));
      c.strokeStyle = col(hue, 70, 30); c.lineWidth = r * .1; c.beginPath();
      for (a = 0; a < 12; a += .3) { var rr = r * .7 * (1 - a / 13); c.lineTo(-r * .05 + Math.cos(a) * rr, -r * .1 + Math.sin(a) * rr); } c.stroke();
      mouth(c, r * 1.2, r * .55, r * .1, m);
      break;
    case 'octo':
      c.strokeStyle = col(hue, 70, 55); c.lineCap = 'round';
      for (i = 0; i < 6; i++) {
        var bx = (i - 2.5) * r * .3; c.lineWidth = r * .22; c.beginPath(); c.moveTo(bx, r * .2);
        for (a = 1; a <= 5; a++) c.lineTo(bx + Math.sin(t * 4 + i + a * .8 + ph) * r * .2 + (i - 2.5) * a * r * .05, r * .2 + a * r * .22);
        c.stroke();
      }
      ell(c, 0, -r * .3, r * .85, r * .9, col(hue, 70, 58));
      ell(c, -r * .3, -r * .75, r * .2, r * .12, 'rgba(255,255,255,.35)');
      eye(c, -r * .32, -r * .2, r * .17, m); eye(c, r * .32, -r * .2, r * .17, m); mouth(c, 0, r * .12, r * .12, m);
      break;
    case 'alien':
      var sq = o.squish || 1;
      c.strokeStyle = col(hue, 60, 40); c.lineWidth = r * .1; c.beginPath(); c.moveTo(0, -r * .8 / sq); c.quadraticCurveTo(r * .3, -r * 1.3, r * .1, -r * 1.5); c.stroke();
      circ(c, r * .1, -r * 1.5, r * .16, col(60, 90, 65));
      ell(c, 0, 0, r * sq, r * .85 / sq, col(hue, 65, 55));
      ell(c, -r * .4, -r * .35, r * .2, r * .12, 'rgba(255,255,255,.35)');
      eye(c, 0, -r * .2, r * .32, m); mouth(c, 0, r * .4, r * .16, m);
      break;
    case 'ufo':
      ell(c, 0, -r * .15, r * .55, r * .5, col(hue, 70, 75, .85));
      eye(c, -r * .15, -r * .25, r * .12, m); eye(c, r * .18, -r * .25, r * .12, m);
      ell(c, 0, r * .15, r * 1.2, r * .35, '#9aa8b4'); ell(c, 0, r * .08, r * 1.15, r * .2, '#c7d2db');
      for (i = 0; i < 5; i++) circ(c, (i - 2) * r * .45, r * .25, r * .09, ((t * 3 + i) | 0) % 2 ? col(hue, 90, 60) : '#fff6a0');
      break;
    case 'star':
      c.beginPath(); for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
      c.fillStyle = col(hue, 95, 62); c.fill();
      eye(c, -r * .22, -r * .1, r * .13, m); eye(c, r * .22, -r * .1, r * .13, m); mouth(c, 0, r * .18, r * .12, m);
      break;
    case 'frog':
      var sq2 = o.squish || 1;
      ell(c, -r * .7, r * .45, r * .45, r * .2, col(hue, 55, 40)); ell(c, r * .6, r * .5, r * .3, r * .15, col(hue, 55, 40));
      ell(c, 0, 0, r * sq2, r * .7 / sq2, col(hue, 60, 45));
      ell(c, r * .1, r * .2, r * .6, r * .35, col(hue - 20, 60, 75));
      circ(c, -r * .1, -r * .6, r * .3, col(hue, 60, 45)); circ(c, r * .5, -r * .6, r * .3, col(hue, 60, 45));
      eye(c, -r * .1, -r * .62, r * .2, m); eye(c, r * .5, -r * .62, r * .2, m); mouth(c, r * .3, -r * .1, r * .3, m);
      break;
    case 'fly':
      var fl = .25 + Math.abs(Math.sin(t * 12 + ph)) * .75;
      c.save(); c.scale(1, fl);
      ell(c, -r * .45, -r * .55, r * .6, r * .55, col(hue, 85, 62)); ell(c, r * .45, -r * .55, r * .6, r * .55, col(hue, 85, 62));
      ell(c, -r * .35, r * .35, r * .4, r * .35, col(hue + 30, 85, 55)); ell(c, r * .35, r * .35, r * .4, r * .35, col(hue + 30, 85, 55));
      circ(c, -r * .45, -r * .55, r * .18, 'rgba(255,255,255,.6)'); circ(c, r * .45, -r * .55, r * .18, 'rgba(255,255,255,.6)');
      c.restore();
      ell(c, 0, 0, r * .14, r * .6, '#2b2230');
      c.strokeStyle = '#2b2230'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -r * .55); c.lineTo(-r * .3, -r * 1); c.moveTo(0, -r * .55); c.lineTo(r * .3, -r * 1); c.stroke();
      break;
    case 'bug':
      circ(c, r * .85, r * .1, r * .45, '#1d1d24');
      c.beginPath(); c.arc(0, r * .3, r, Math.PI, 0); c.closePath(); c.fillStyle = col(hue, 85, 50); c.fill();
      c.strokeStyle = '#1d1d24'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -r * .7); c.lineTo(0, r * .3); c.stroke();
      [[-.5, -.2], [.45, -.15], [-.3, .1], [.25, .12]].forEach(function (d) { circ(c, d[0] * r, d[1] * r, r * .15, '#1d1d24'); });
      circ(c, r * 1.0, 0, r * .1, '#fff');
      break;
    case 'cat': case 'kitten':
      var fur = hue < 0 ? col(-1, 0, 62) : col(hue, 70, 58), fd = hue < 0 ? col(-1, 0, 45) : col(hue, 65, 42);
      var sw = Math.sin(t * 2 + ph);
      c.strokeStyle = fur; c.lineWidth = r * .18; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r * .9, -r * .05); c.quadraticCurveTo(-r * 1.4, -r * .3, -r * 1.25 + sw * r * .2, -r * .95); c.stroke();
      c.fillStyle = fd;
      var lgm = o.moving ? Math.sin(t * 12 + ph) * r * .12 : 0;
      [-.6, -.3, .35, .65].forEach(function (lx, j) { c.fillRect(lx * r - r * .08 + (j % 2 ? lgm : -lgm), r * .2, r * .17, r * .38); });
      ell(c, 0, 0, r, r * .5, fur);
      ell(c, -r * .1, -r * .05, r * .5, r * .2, fd);
      var hx = r * .85, hy = -r * .45;
      c.beginPath(); c.moveTo(hx - r * .38, hy - r * .1); c.lineTo(hx - r * .3, hy - r * .62); c.lineTo(hx - r * .05, hy - r * .3);
      c.moveTo(hx + r * .38, hy - r * .1); c.lineTo(hx + r * .3, hy - r * .62); c.lineTo(hx + r * .05, hy - r * .3); c.fillStyle = fur; c.fill();
      circ(c, hx, hy, r * .42, fur);
      if (o.sit) { c.strokeStyle = '#14202a'; c.lineWidth = r * .06; c.beginPath(); c.arc(hx - r * .15, hy - r * .02, r * .08, .2, Math.PI - .2); c.arc(hx + r * .18, hy - r * .02, r * .08, .2, Math.PI - .2); c.stroke(); }
      else { eye(c, hx - r * .14, hy - r * .05, r * .1, m); eye(c, hx + r * .2, hy - r * .05, r * .1, m); }
      circ(c, hx + r * .04, hy + r * .12, r * .05, '#e98a9a'); mouth(c, hx + r * .04, hy + r * .24, r * .07, m);
      break;
  }
}

function drawDecor(c, type, s, t, hab, ph) {
  var i;
  switch (type) {
    case 'plant':
      var hue = hab === 'space' ? 285 : hab === 'forest' ? 110 : 140;
      c.lineCap = 'round';
      for (i = 0; i < 4; i++) {
        c.strokeStyle = col(hue + i * 8, 55, 30 + i * 6); c.lineWidth = s * .16; c.beginPath(); c.moveTo((i - 1.5) * s * .25, 0);
        for (var k = 1; k <= 6; k++) c.lineTo((i - 1.5) * s * .25 + Math.sin(t * 1.5 + k * .7 + i + ph) * s * .12 * k / 3, -k * s * (0.28 + i * .05));
        c.stroke();
      }
      break;
    case 'coral':
      c.strokeStyle = col(350 + (ph * 50 | 0) % 40, 75, 65); c.lineCap = 'round';
      (function br(x, y, a, l, d) { if (d > 4) return; var x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.lineWidth = s * .14 * (1 - d * .15); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); br(x2, y2, a - .45, l * .75, d + 1); br(x2, y2, a + .4, l * .7, d + 1); })(0, 0, -Math.PI / 2, s * .5, 0);
      break;
    case 'castle':
      c.fillStyle = '#8a97a3';
      c.fillRect(-s * .9, -s * 1.1, s * .5, s * 1.1); c.fillRect(s * .4, -s * 1.1, s * .5, s * 1.1); c.fillRect(-s * .45, -s * 1.5, s * .9, s * 1.5);
      for (i = 0; i < 3; i++) { c.fillRect(-s * .9 + i * s * .2, -s * 1.25, s * .12, s * .16); c.fillRect(s * .4 + i * s * .2, -s * 1.25, s * .12, s * .16); c.fillRect(-s * .45 + i * s * .33, -s * 1.65, s * .2, s * .16); }
      c.fillStyle = '#5c6873'; c.beginPath(); c.moveTo(-s * .2, 0); c.lineTo(-s * .2, -s * .45); c.arc(0, -s * .45, s * .2, Math.PI, 0); c.lineTo(s * .2, 0); c.fill();
      c.fillRect(-s * .1, -s * 1.15, s * .2, s * .25);
      break;
    case 'chest':
      var open = Math.max(0, Math.sin(t * .6 + ph)) * .6;
      c.fillStyle = '#7a4a22'; c.fillRect(-s * .6, -s * .55, s * 1.2, s * .55);
      c.fillStyle = '#e8b93a'; c.fillRect(-s * .6, -s * .35, s * 1.2, s * .08); c.fillRect(-s * .08, -s * .45, s * .16, s * .2);
      if (open > .1) { c.fillStyle = 'rgba(255,220,90,' + open + ')'; c.fillRect(-s * .5, -s * .62, s, s * .1); }
      c.save(); c.translate(-s * .6, -s * .55); c.rotate(-open); c.fillStyle = '#8b5629'; c.beginPath(); c.moveTo(0, 0); c.lineTo(s * 1.2, 0); c.quadraticCurveTo(s * .6, -s * .5, 0, 0); c.fill(); c.restore();
      break;
    case 'rock':
      ell(c, -s * .35, -s * .25, s * .5, s * .32, hab === 'space' ? '#6d6487' : '#7d8790');
      ell(c, s * .3, -s * .2, s * .4, s * .25, hab === 'space' ? '#5a5275' : '#69737c');
      ell(c, 0, -s * .45, s * .3, s * .22, hab === 'space' ? '#827aa0' : '#959ea6');
      break;
    case 'crystal':
      [[-.4, .8, -.3], [0, 1.3, 0], [.35, 1, .25], [.65, .6, .4]].forEach(function (d, j) {
        c.save(); c.translate(d[0] * s, 0); c.rotate(d[2]); c.beginPath(); c.moveTo(-s * .14, 0); c.lineTo(-s * .14, -d[1] * s * .75); c.lineTo(0, -d[1] * s); c.lineTo(s * .14, -d[1] * s * .75); c.lineTo(s * .14, 0); c.closePath();
        c.fillStyle = col(270 + j * 15, 80, 60 + Math.sin(t * 2 + j) * 10, .85); c.fill(); c.restore();
      });
      break;
    case 'flag':
      c.fillStyle = '#ccd'; c.fillRect(-s * .03, -s * 1.4, s * .06, s * 1.4);
      c.beginPath(); c.moveTo(s * .03, -s * 1.4);
      for (i = 0; i <= 6; i++) c.lineTo(s * .03 + i * s * .1, -s * 1.4 + Math.sin(t * 3 + i) * s * .04);
      for (i = 6; i >= 0; i--) c.lineTo(s * .03 + i * s * .1, -s * 1.05 + Math.sin(t * 3 + i) * s * .04);
      c.fillStyle = '#ff6b57'; c.fill();
      break;
    case 'mush':
      [[-.35, .7, .4], [.3, 1, .5], [.7, .5, .28]].forEach(function (d) {
        c.fillStyle = '#efe6d2'; c.fillRect(d[0] * s - s * .07, -d[1] * s, s * .14, d[1] * s);
        c.beginPath(); c.arc(d[0] * s, -d[1] * s, d[2] * s, Math.PI, 0); c.fillStyle = '#d9412f'; c.fill();
        circ(c, d[0] * s - d[2] * s * .4, -d[1] * s - d[2] * s * .4, s * .06, '#fff'); circ(c, d[0] * s + d[2] * s * .3, -d[1] * s - d[2] * s * .55, s * .05, '#fff');
      });
      break;
    case 'log':
      ell(c, 0, -s * .3, s * .9, s * .3, '#7a5233'); ell(c, s * .9, -s * .3, s * .12, s * .3, '#c4975e');
      c.strokeStyle = '#5c3b22'; c.lineWidth = 2; c.beginPath(); c.moveTo(-s * .6, -s * .4); c.lineTo(s * .4, -s * .4); c.moveTo(-s * .4, -s * .2); c.lineTo(s * .6, -s * .2); c.stroke();
      ell(c, -s * .3, -s * .62, s * .2, s * .07, '#5d9b49');
      break;
    case 'cattree':
      c.fillStyle = '#c9a27a'; c.fillRect(-s * .1, -s * 2, s * .2, s * 2);
      c.fillStyle = '#8b6b9e'; c.fillRect(-s * .7, -s * .2, s * 1.4, s * .2); c.fillRect(-s * .55, -s * 1.1, s * 1.1, s * .16); c.fillRect(-s * .45, -s * 2.1, s * .9, s * .16);
      c.strokeStyle = '#a38059'; c.lineWidth = 1; for (i = 1; i < 10; i++) { c.beginPath(); c.moveTo(-s * .1, -s * .2 * i); c.lineTo(s * .1, -s * .2 * i - s * .06); c.stroke(); }
      break;
    case 'cushion':
      ell(c, 0, -s * .25, s * .9, s * .28, '#d86b7c'); ell(c, 0, -s * .3, s * .65, s * .15, '#f2a7b3');
      break;
    case 'yarn':
      circ(c, 0, -s * .3, s * .3, '#5b8fd9');
      c.strokeStyle = '#3e6fb8'; c.lineWidth = 1.5; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(0, -s * .3, s * .3, i, i + 1.8); c.stroke(); }
      c.beginPath(); c.moveTo(s * .25, -s * .1); c.quadraticCurveTo(s * .6, 0, s * .8, -s * .05); c.stroke();
      break;
    case 'pot':
      c.fillStyle = '#c4673e'; c.beginPath(); c.moveTo(-s * .35, -s * .6); c.lineTo(s * .35, -s * .6); c.lineTo(s * .25, 0); c.lineTo(-s * .25, 0); c.fill();
      c.strokeStyle = '#3f8f4e'; c.lineWidth = s * .08; c.lineCap = 'round';
      for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, -s * .6); c.quadraticCurveTo(i * s * .25, -s * 1.1, i * s * .4 + Math.sin(t + i) * s * .05, -s * (1.3 - Math.abs(i) * .15)); c.stroke(); }
      break;
  }
}

/* ---------- tank state ---------- */
var Tank = {
  data: Store.get('tank', null),
  pets: [], foods: [], bubbles: [], ripples: [], stars: [],
  W: 0, H: 0, floor: 0, dpr: 1, t: 0, last: 0, running: false, edit: false, drag: null,

  init: function () {
    if (!Tank.data) {
      var now = Date.now();
      Tank.data = { hab: 'ocean', pets: [], decor: [] };
      Tank.data.pets.push({ id: 1, kind: 'fish', name: 'Bubbles', hue: 20, born: now, fed: now - 3 * 36e5, meals: 0, hab: 'ocean' });
      Tank.data.pets.push({ id: 2, kind: 'fish', name: 'Nemo', hue: 200, born: now, fed: now - 5 * 36e5, meals: 0, hab: 'ocean' });
      Tank.data.decor.push({ id: 3, type: 'plant', x: .2, hab: 'ocean' }, { id: 4, type: 'rock', x: .75, hab: 'ocean' });
      Tank.save();
    }
    Tank.cv = document.getElementById('tank');
    Tank.c = Tank.cv.getContext('2d');
    Tank.data.pets.forEach(Tank.spawn);
    var sel = document.getElementById('habitat');
    sel.value = Tank.data.hab;
    sel.addEventListener('change', function () { Tank.data.hab = sel.value; Tank.foods = []; Tank.bubbles = []; Tank.starter(); Tank.save(); Tank.layoutPets(); Tank.hint('Tap anywhere to drop ' + FOOD_NAMES[sel.value]); });
    document.getElementById('tank-shop').addEventListener('click', Tank.openShop);
    document.getElementById('tank-pets').addEventListener('click', Tank.openPets);
    document.getElementById('tank-edit').addEventListener('click', function () {
      Tank.edit = !Tank.edit; this.classList.toggle('accent', Tank.edit);
      Tank.hint(Tank.edit ? 'Drag decorations left or right' : 'Tap anywhere to drop ' + FOOD_NAMES[Tank.data.hab]);
    });
    document.getElementById('sheet-x').addEventListener('click', function () { document.getElementById('sheet').classList.remove('on'); });
    document.getElementById('sheet').addEventListener('click', function (e) { if (e.target.id === 'sheet') this.classList.remove('on'); });
    Tank.cv.addEventListener('pointerdown', Tank.down);
    Tank.cv.addEventListener('pointermove', Tank.move);
    window.addEventListener('pointerup', function () { if (Tank.drag) { Tank.drag = null; Tank.save(); } });
    window.addEventListener('resize', Tank.resize);
    App.on('view', function (v) { if (v === 'tank') { Tank.resize(); Tank.start(); Tank.hint('Tap anywhere to drop ' + FOOD_NAMES[Tank.data.hab]); } else Tank.running = false; });
  },
  starter: function () {
    var h = Tank.data.hab, seen = Tank.data.seen || (Tank.data.seen = ['ocean']);
    if (seen.indexOf(h) >= 0) return;
    seen.push(h);
    var gift = { space: ['alien', 'Zib'], forest: ['frog', 'Hopper'], cat: ['kitten', 'Mochi'] }[h];
    if (!gift || Tank.here().length) return;
    var now = Date.now(), K = KINDS[gift[0]];
    var p = { id: now, kind: gift[0], name: gift[1], hue: (K.hue[0] + K.hue[1]) / 2 | 0, born: now, fed: now - 2 * 36e5, meals: 0, hab: h };
    Tank.spawn(p); Tank.data.pets.push(p);
    setTimeout(function () { App.toast('A free ' + K.name.toLowerCase() + ' named ' + p.name + ' moved in!'); }, 900);
  },
  save: function () {
    Store.set('tank', { hab: Tank.data.hab, seen: Tank.data.seen || ['ocean'], decor: Tank.data.decor, pets: Tank.data.pets.map(function (p) { return { id: p.id, kind: p.kind, name: p.name, hue: p.hue, born: p.born, fed: p.fed, meals: p.meals, hab: p.hab }; }) });
  },
  hint: function (s) { var h = document.getElementById('tank-hint'); h.textContent = s; h.style.opacity = 1; clearTimeout(Tank.ht); Tank.ht = setTimeout(function () { h.style.opacity = 0; }, 3500); },
  hunger: function (p) { return clamp((Date.now() - p.fed) / (HUNGER_HOURS * 36e5) * 100, 0, 100); },
  mood: function (p) { var h = Tank.hunger(p); return h < 50 ? 1 : h < 85 ? 0 : -1; },
  scale: function (p) { var age = (Date.now() - p.born) / 864e5; return (.7 + Math.min(.6, age * .05 + p.meals * .012)) * (Tank.zoom || 1); },
  ageText: function (p) { var d = Math.floor((Date.now() - p.born) / 864e5); return d < 1 ? 'new today' : d === 1 ? '1 day old' : d + ' days old'; },
  here: function () { var h = Tank.data.hab; return Tank.data.pets.filter(function (p) { return p.hab === h; }); },

  spawn: function (p) {
    p.ph = Math.random() * 6; p.vx = 0; p.vy = 0; p.dir = Math.random() < .5 ? -1 : 1; p.timer = rnd(0, 2); p.sit = false; p.air = false; p.squish = 1;
    p.x = rnd(60, (Tank.W || 400) - 60); p.y = rnd(90, (Tank.floor || 300) - 40);
    p.tx = p.x; p.ty = p.y;
  },
  layoutPets: function () { Tank.here().forEach(function (p) { p.x = clamp(p.x, 30, Tank.W - 30); var k = KINDS[p.kind]; if (k.move === 'walk' || k.move === 'hop') p.y = Tank.groundY(p); else p.y = clamp(p.y, 80, Tank.floor - 30); Tank.newTarget(p); }); },
  groundY: function (p) { var r = KINDS[p.kind].r * Tank.scale(p); return Tank.floor + 4 - r * (p.kind === 'cat' || p.kind === 'kitten' ? .58 : p.kind === 'bug' ? .3 : .55); },

  resize: function () {
    var r = Tank.cv.getBoundingClientRect(); if (!r.width) return;
    Tank.dpr = Math.min(2, window.devicePixelRatio || 1);
    Tank.W = r.width; Tank.H = r.height;
    Tank.cv.width = r.width * Tank.dpr; Tank.cv.height = r.height * Tank.dpr;
    Tank.floor = Tank.H - clamp(Tank.H * .12, 34, 70);
    Tank.zoom = clamp(Math.min(Tank.W, Tank.H) / 330, 1, 1.8);
    Tank.stars = []; for (var i = 0; i < 90; i++) Tank.stars.push({ x: Math.random() * Tank.W, y: Math.random() * Tank.floor, r: rnd(.4, 1.6), p: rnd(0, 6) });
    Tank.layoutPets();
  },
  start: function () { if (Tank.running) return; Tank.running = true; Tank.last = performance.now(); requestAnimationFrame(Tank.frame); },
  frame: function (now) {
    if (!Tank.running) return;
    var dt = Math.min(.05, (now - Tank.last) / 1000); Tank.last = now; Tank.t += dt;
    Tank.update(dt); Tank.draw();
    requestAnimationFrame(Tank.frame);
  },

  newTarget: function (p) {
    var k = KINDS[p.kind];
    p.tx = rnd(50, Tank.W - 50);
    p.ty = k.move === 'flutter' ? rnd(80, Tank.floor - 60) : rnd(90, Tank.floor - 40);
  },
  nearestFood: function (p, landedOnly) {
    var best = null, bd = 1e9;
    Tank.foods.forEach(function (f) { if (landedOnly && !f.landed) return; var d = Math.hypot(f.x - p.x, f.y - p.y); if (d < bd) { bd = d; best = f; } });
    return best;
  },
  update: function (dt) {
    var hab = Tank.data.hab, fallV = hab === 'ocean' ? 35 : hab === 'space' ? 18 : 160;
    Tank.foods.forEach(function (f) {
      if (!f.landed) { f.y += fallV * dt; f.x += Math.sin(Tank.t * 2 + f.p) * (hab === 'ocean' ? 10 : 0) * dt; if (f.y >= Tank.floor + 2) { f.y = Tank.floor + 2; f.landed = true; } }
      else f.life -= dt;
    });
    Tank.foods = Tank.foods.filter(function (f) { return f.life > 0 && !f.eaten; });

    Tank.here().forEach(function (p) {
      var k = KINDS[p.kind], s = Tank.scale(p), r = k.r * s, mood = Tank.mood(p);
      var sp = k.speed * (mood < 0 ? .5 : 1) * (Tank.t < 0 ? 0 : 1);
      var hungry = Tank.hunger(p) > 5;
      var grounded = k.move === 'walk' || k.move === 'hop';
      var food = hungry ? Tank.nearestFood(p, grounded) : null;
      if (food) { p.tx = food.x; p.ty = food.y; p.sit = false; }
      p.moving = true;

      if (k.move === 'swim' || k.move === 'flutter') {
        var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy) || 1;
        var want = food ? sp * 1.6 : sp;
        p.vx += (dx / d * want - p.vx) * dt * 1.5; p.vy += (dy / d * want - p.vy) * dt * 1.5;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (k.move === 'flutter') p.y += Math.sin(Tank.t * 6 + p.ph) * 30 * dt;
        if (d < 20 && !food) Tank.newTarget(p);
        if (Math.abs(p.vx) > 4) p.dir = p.vx > 0 ? 1 : -1;
      } else if (k.move === 'float') {
        var pulse = Math.max(0, Math.sin(Tank.t * 3 + p.ph));
        p.vy += (-pulse * 40 + 14) * dt; p.vy *= .98;
        if (food || p.ty < p.y - 10) p.vy -= (p.y - p.ty) * .02 * dt * 10;
        p.x += clamp(p.tx - p.x, -1, 1) * sp * .6 * dt; p.y += p.vy * dt;
        if (Math.abs(p.tx - p.x) < 10 && !food) Tank.newTarget(p);
        p.dir = 1;
      } else if (k.move === 'jet') {
        p.timer -= dt;
        if (p.timer <= 0) { var jx = p.tx - p.x, jy = p.ty - p.y, jd = Math.hypot(jx, jy) || 1; p.vx = jx / jd * sp * 2; p.vy = jy / jd * sp * 2; p.timer = rnd(1, 2); if (jd < 30 && !food) Tank.newTarget(p); }
        p.vx *= Math.pow(.3, dt); p.vy *= Math.pow(.3, dt); p.vy += 6 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.dir = 1;
      } else if (k.move === 'walk') {
        p.y = Tank.groundY(p);
        if (p.timer > 0 && !food) { p.timer -= dt; p.moving = false; }
        else {
          var wx = p.tx - p.x;
          if (Math.abs(wx) < 4) { if (!food) { p.timer = rnd(1, p.kind.indexOf('cat') >= 0 || p.kind === 'kitten' ? 6 : 3); p.sit = (p.kind === 'cat' || p.kind === 'kitten') && Math.random() < .5; Tank.newTarget(p); } }
          else { p.sit = false; p.x += Math.sign(wx) * Math.min(Math.abs(wx), sp * (food ? 1.5 : 1) * dt); p.dir = wx > 0 ? 1 : -1; }
        }
        if (p.kind === 'crab') p.dir = 1;
      } else if (k.move === 'hop') {
        var gy = Tank.groundY(p), g = hab === 'space' ? 260 : 900;
        if (p.air) {
          p.vy += g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.squish = .85;
          if (p.y >= gy) { p.y = gy; p.air = false; p.squish = 1.25; p.timer = food ? .2 : rnd(.6, 2.2); }
        } else {
          p.squish += (1 - p.squish) * dt * 8; p.y = gy; p.timer -= dt; p.moving = false;
          if (p.timer <= 0) {
            var hx = p.tx - p.x;
            if (Math.abs(hx) < 15 && !food) Tank.newTarget(p);
            p.vx = clamp(hx, -sp * 2.5, sp * 2.5); p.vy = hab === 'space' ? -170 : -330; p.air = true; p.dir = hx >= 0 ? 1 : -1;
          }
        }
      }
      p.x = clamp(p.x, r, Tank.W - r);
      if (!grounded) p.y = clamp(p.y, 70 + r * .5, Tank.floor - r * .5);

      if (food && Math.hypot(food.x - p.x, food.y - p.y) < r + 8) {
        food.eaten = true; p.fed = Math.min(Date.now(), p.fed + 3 * 36e5); p.meals++; Tank.saveSoon();
        for (var b = 0; b < 3; b++) Tank.bubbles.push({ x: p.x, y: p.y - r * .5, r: rnd(2, 4), v: rnd(30, 60) });
      }
    });

    if (hab === 'ocean' && Math.random() < dt * 2.5) Tank.bubbles.push({ x: rnd(0, Tank.W), y: Tank.floor, r: rnd(1.5, 4), v: rnd(30, 70) });
    if (hab === 'ocean') Tank.data.decor.forEach(function (d) { if (d.hab === 'ocean' && d.type === 'chest' && Math.sin(Tank.t * .6 + d.id) > .5 && Math.random() < dt * 6) Tank.bubbles.push({ x: d.x * Tank.W + rnd(-8, 8), y: Tank.floor - 20, r: rnd(2, 4), v: rnd(40, 80) }); });
    Tank.bubbles.forEach(function (b) { b.y -= b.v * dt; b.x += Math.sin(b.y * .05) * .3; });
    Tank.bubbles = Tank.bubbles.filter(function (b) { return b.y > 50; }).slice(-120);
    Tank.ripples.forEach(function (r) { r.r += 90 * dt; r.a -= dt * 1.4; });
    Tank.ripples = Tank.ripples.filter(function (r) { return r.a > 0; });
  },
  saveSoon: function () { clearTimeout(Tank.st); Tank.st = setTimeout(Tank.save, 800); },

  light: function () { var d = new Date(), h = d.getHours() + d.getMinutes() / 60; return clamp(.58 - .5 * Math.cos((h - 1) / 24 * Math.PI * 2), .12, 1); },

  drawBg: function (c) {
    var W = Tank.W, H = Tank.H, F = Tank.floor, L = Tank.light(), t = Tank.t, hab = Tank.data.hab, g, i;
    if (hab === 'ocean') {
      g = c.createLinearGradient(0, 0, 0, F);
      g.addColorStop(0, col(192, 70, 18 + 38 * L)); g.addColorStop(1, col(210, 72, 8 + 22 * L));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (L > .45) { c.save(); c.globalAlpha = (L - .45) * .5; for (i = 0; i < 5; i++) { var x = (i + .5) * W / 5 + Math.sin(t * .3 + i) * 30; c.beginPath(); c.moveTo(x - 20, 0); c.lineTo(x + 20, 0); c.lineTo(x + 90, F); c.lineTo(x + 10, F); c.fillStyle = 'rgba(255,255,255,.25)'; c.fill(); } c.restore(); }
      g = c.createLinearGradient(0, F, 0, H); g.addColorStop(0, col(40, 45, 30 + 35 * L)); g.addColorStop(1, col(35, 40, 18 + 25 * L));
      c.fillStyle = g; c.beginPath(); c.moveTo(0, F + 6); for (i = 0; i <= 10; i++) c.lineTo(i * W / 10, F + Math.sin(i * 1.7) * 5); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    } else if (hab === 'space') {
      g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0b0820'); g.addColorStop(1, col(265, 55, 10 + 8 * L));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      Tank.stars.forEach(function (s) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t + s.p)); circ(c, s.x, s.y, s.r, '#fff'); }); c.globalAlpha = 1;
      circ(c, W * .82, H * .28, Math.min(W, H) * .12, '#e3925b'); ell(c, W * .82, H * .28, Math.min(W, H) * .2, Math.min(W, H) * .03, 'rgba(240,200,150,.5)');
      g = c.createLinearGradient(0, F, 0, H); g.addColorStop(0, '#5a5470'); g.addColorStop(1, '#2f2a42');
      c.fillStyle = g; c.fillRect(0, F, W, H - F);
      for (i = 0; i < 6; i++) ell(c, (i + .3) * W / 6, F + (H - F) * .5, 18, 5, 'rgba(0,0,0,.2)');
    } else if (hab === 'forest') {
      g = c.createLinearGradient(0, 0, 0, F); g.addColorStop(0, col(120, 30, 20 + 45 * L)); g.addColorStop(1, col(110, 40, 12 + 25 * L));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(W * .1, 0); c.lineTo(W * .22, 0); c.lineTo(W * .05, F); c.lineTo(0, F); c.fill();
      if (L < .4) for (i = 0; i < 14; i++) { var fx = (Math.sin(t * .2 + i * 3.1) * .5 + .5) * W, fy = (Math.sin(t * .27 + i * 1.7) * .5 + .5) * F * .8 + 60; c.globalAlpha = Math.max(0, Math.sin(t * 2 + i)); circ(c, fx, fy, 3, '#f5ff8a'); } c.globalAlpha = 1;
      g = c.createLinearGradient(0, F, 0, H); g.addColorStop(0, '#5b3d22'); g.addColorStop(1, '#3a2614');
      c.fillStyle = g; c.fillRect(0, F, W, H - F); c.fillStyle = '#4f8a3a'; for (i = 0; i < W; i += 9) c.fillRect(i, F - 4 - (i * 7 % 5), 3, 6 + (i * 7 % 5));
    } else {
      c.fillStyle = L > .4 ? '#f0dcc0' : '#4a3f52'; c.fillRect(0, 0, W, H);
      var wx = W * .58, wy = 70, ww = Math.min(W * .3, 260), wh = Math.min(F * .45, 190);
      g = c.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, col(205, 70, 10 + 60 * L)); g.addColorStop(1, col(L > .4 ? 200 : 250, 60, 20 + 55 * L));
      c.fillStyle = '#fff'; c.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
      circ(c, wx + ww * .7, wy + wh * .35, 16, L > .4 ? '#ffe07a' : '#f1f1e0');
      c.fillStyle = '#fff'; c.fillRect(wx + ww / 2 - 3, wy, 6, wh); c.fillRect(wx, wy + wh / 2 - 3, ww, 6);
      if (L <= .4) { g = c.createRadialGradient(W * .15, F - 80, 5, W * .15, F - 80, 160); g.addColorStop(0, 'rgba(255,200,120,.45)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      c.fillStyle = L > .4 ? '#b07a4b' : '#5e4330'; c.fillRect(0, F, W, H - F);
      c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; for (i = 0; i < W; i += 60) { c.beginPath(); c.moveTo(i, F); c.lineTo(i - 20, H); c.stroke(); }
    }
  },
  draw: function () {
    var c = Tank.c, t = Tank.t, hab = Tank.data.hab, night = Tank.light() < .35;
    c.setTransform(Tank.dpr, 0, 0, Tank.dpr, 0, 0);
    Tank.drawBg(c);
    Tank.data.decor.forEach(function (d) { if (d.hab !== hab) return; c.save(); c.translate(d.x * Tank.W, Tank.floor + 6); drawDecor(c, d.type, 34, t, hab, d.id % 7); if (Tank.edit) { c.strokeStyle = '#ff6b57'; c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeRect(-36, -70, 72, 72); c.setLineDash([]); } c.restore(); });
    Tank.foods.forEach(function (f) { circ(c, f.x, f.y, 3, hab === 'space' ? '#fff3a0' : hab === 'forest' ? '#3a2a1a' : hab === 'cat' ? '#8b5a2b' : '#e0a050'); });
    Tank.here().forEach(function (p) {
      var k = KINDS[p.kind], s = Tank.scale(p), mood = Tank.mood(p);
      c.save(); c.translate(p.x, p.y);
      if (night && (p.kind === 'jelly' || p.kind === 'star' || p.kind === 'ufo')) { c.shadowColor = col(p.hue, 90, 65); c.shadowBlur = 16; }
      if (p.kind === 'fly') c.rotate(clamp(p.vx / 200, -.3, .3));
      c.scale(p.dir, 1);
      if (mood < 0) c.globalAlpha = .75;
      drawPet(c, p.kind, k.r * s, p.hue, t, { mood: mood, ph: p.ph, moving: p.moving, sit: p.sit, squish: p.squish });
      c.restore();
      if (mood < 0) { c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('hungry!', p.x, p.y - k.r * s - 10 + Math.sin(t * 4) * 2); }
    });
    Tank.bubbles.forEach(function (b) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.stroke(); });
    Tank.ripples.forEach(function (r) { c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.strokeStyle = 'rgba(255,255,255,' + r.a + ')'; c.lineWidth = 2; c.stroke(); });
    if (hab === 'forest' || hab === 'ocean') { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, 0, Tank.W, 8); }
  },

  pt: function (e) { var r = Tank.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; },
  down: function (e) {
    var p = Tank.pt(e), hab = Tank.data.hab;
    if (Tank.edit) {
      var hit = null;
      Tank.data.decor.forEach(function (d) { if (d.hab === hab && Math.abs(d.x * Tank.W - p.x) < 40 && p.y > Tank.floor - 70) hit = d; });
      Tank.drag = hit; return;
    }
    var pet = null;
    Tank.here().forEach(function (q) { if (Math.hypot(q.x - p.x, q.y - p.y) < KINDS[q.kind].r * Tank.scale(q) * 1.3) pet = q; });
    if (pet) { Tank.petCard(pet); return; }
    Tank.ripples.push({ x: p.x, y: p.y, r: 4, a: 1 });
    if (hab === 'ocean') for (var b = 0; b < 4; b++) Tank.bubbles.push({ x: p.x + rnd(-10, 10), y: p.y, r: rnd(2, 5), v: rnd(50, 100) });
    for (var i = 0; i < 3; i++) Tank.foods.push({ x: p.x + rnd(-14, 14), y: Math.min(p.y, Tank.floor - 4) + rnd(-6, 6), p: rnd(0, 6), landed: false, life: 25 });
    App.buzz(6);
  },
  move: function (e) { if (!Tank.drag) return; Tank.drag.x = clamp(Tank.pt(e).x / Tank.W, .05, .95); },

  sheet: function (title, html) { document.getElementById('sheet-title').textContent = title; document.getElementById('sheet-body').innerHTML = html; document.getElementById('sheet').classList.add('on'); },
  preview: function (root) {
    root.querySelectorAll('canvas[data-k]').forEach(function (cv) {
      var d = 2; cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; var c = cv.getContext('2d'); c.scale(d, d);
      var w = cv.clientWidth, h = cv.clientHeight;
      if (cv.dataset.dec) { c.translate(w / 2, h - 4); drawDecor(c, cv.dataset.k, Math.min(24, h * .35), 1, Tank.data.hab, 1); }
      else { c.translate(w / 2, h / 2); drawPet(c, cv.dataset.k, Math.min(18, h * .32), +cv.dataset.h, 1, { mood: +(cv.dataset.m || 1), moving: true }); }
    });
  },
  openShop: function () {
    var hab = Tank.data.hab, html = '<p class="small muted">You have <b>' + App.coins + '</b> coins. Earn more from focus sessions, finished tasks and the fishing game.</p><h3>Pets for the ' + HAB_NAMES[hab] + '</h3><div class="shop-grid">';
    Object.keys(KINDS).forEach(function (k) { var K = KINDS[k]; if (K.hab !== hab) return; html += '<button class="shop-item' + (App.coins < K.price ? ' cant' : '') + '" data-buy="' + k + '"><canvas data-k="' + k + '" data-h="' + ((K.hue[0] + K.hue[1]) / 2) + '"></canvas>' + K.name + '<br><span class="price"><i class="coin"></i>' + K.price + '</span></button>'; });
    html += '</div><h3 style="margin-top:16px">Decorations</h3><div class="shop-grid">';
    Object.keys(DECOR).forEach(function (k) { var D = DECOR[k]; if (D.habs.indexOf(hab) < 0) return; html += '<button class="shop-item' + (App.coins < D.price ? ' cant' : '') + '" data-dec="' + k + '"><canvas data-k="' + k + '" data-dec="1"></canvas>' + D.name + '<br><span class="price"><i class="coin"></i>' + D.price + '</span></button>'; });
    html += '</div>';
    var mine = Tank.data.decor.filter(function (d) { return d.hab === hab; });
    if (mine.length) html += '<h3 style="margin-top:16px">Your decorations</h3>' + mine.map(function (d) { return '<div class="pet-row"><div class="info">' + DECOR[d.type].name + '</div><button class="pill ghost" data-rmdec="' + d.id + '">Remove</button></div>'; }).join('');
    Tank.sheet('Shop', html);
    var body = document.getElementById('sheet-body'); Tank.preview(body);
    body.onclick = function (e) {
      var b = e.target.closest('[data-buy],[data-dec],[data-rmdec]'); if (!b) return;
      if (b.dataset.rmdec) { Tank.data.decor = Tank.data.decor.filter(function (d) { return d.id !== +b.dataset.rmdec; }); Tank.save(); Tank.openShop(); return; }
      if (b.dataset.buy) {
        var K = KINDS[b.dataset.buy];
        if (App.coins < K.price) { App.toast('Not enough coins yet'); return; }
        if (Tank.here().length >= 12) { App.toast('This habitat is full (12 pets)'); return; }
        Dialog.open('Name your ' + K.name.toLowerCase(), [{ id: 'n', label: 'Name', value: '' }], function (v) {
          var now = Date.now(), hue = rnd(K.hue[0], K.hue[1]) | 0;
          if ((b.dataset.buy === 'cat' || b.dataset.buy === 'kitten') && Math.random() < .3) hue = -1;
          var p = { id: now, kind: b.dataset.buy, name: (v.n || '').trim().slice(0, 20) || K.name, hue: hue, born: now, fed: now - 2 * 36e5, meals: 0, hab: hab };
          App.addCoins(-K.price); Tank.spawn(p); Tank.data.pets.push(p); Tank.layoutPets(); Tank.save();
          document.getElementById('sheet').classList.remove('on'); App.toast(p.name + ' joined the ' + HAB_NAMES[hab].toLowerCase() + '!');
        });
      } else {
        var D = DECOR[b.dataset.dec];
        if (App.coins < D.price) { App.toast('Not enough coins yet'); return; }
        if (Tank.data.decor.filter(function (d) { return d.hab === hab; }).length >= 10) { App.toast('Max 10 decorations here'); return; }
        App.addCoins(-D.price); Tank.data.decor.push({ id: Date.now(), type: b.dataset.dec, x: rnd(.1, .9), hab: hab }); Tank.save();
        document.getElementById('sheet').classList.remove('on'); App.toast(D.name + ' placed. Use “Move decor” to arrange.');
      }
    };
  },
  petRow: function (p) {
    var h = Tank.hunger(p) | 0, full = 100 - h, m = Tank.mood(p);
    return '<div class="pet-row"><canvas data-k="' + p.kind + '" data-h="' + p.hue + '" data-m="' + m + '"></canvas><div class="info"><b>' + esc(p.name) + '</b> <span class="small muted">' + KINDS[p.kind].name + ' · ' + Tank.ageText(p) + ' · ' + (m > 0 ? 'happy' : m < 0 ? 'hungry and sad' : 'a bit peckish') + '</span><div class="bar"><i class="' + (full < 30 ? 'low' : '') + '" style="width:' + full + '%"></i></div><span class="small muted">Fullness ' + full + '%</span></div><button class="mini" data-ren="' + p.id + '" aria-label="Rename">✎</button><button class="mini" data-rel="' + p.id + '" aria-label="Release">✕</button></div>';
  },
  openPets: function () {
    var list = Tank.here();
    var html = list.length ? list.map(Tank.petRow).join('') : '<p class="muted">No pets in the ' + HAB_NAMES[Tank.data.hab].toLowerCase() + ' yet. Visit the shop!</p>';
    html += '<p class="small muted">Pets get hungry over ' + HUNGER_HOURS + ' hours. Tap the tank to drop ' + FOOD_NAMES[Tank.data.hab] + '. Well-fed pets grow bigger each day.</p>';
    Tank.sheet('Your pets', html);
    var body = document.getElementById('sheet-body'); Tank.preview(body);
    body.onclick = Tank.petActions;
  },
  petCard: function (p) {
    Tank.sheet(p.name, Tank.petRow(p) + '<p class="small muted">Tap the water to feed. ' + p.meals + ' meals eaten so far.</p>');
    var body = document.getElementById('sheet-body'); Tank.preview(body); body.onclick = Tank.petActions;
  },
  petActions: function (e) {
    var b = e.target.closest('[data-ren],[data-rel]'); if (!b) return;
    var id = +(b.dataset.ren || b.dataset.rel), p = Tank.data.pets.filter(function (q) { return q.id === id; })[0]; if (!p) return;
    if (b.dataset.ren) Dialog.open('Rename ' + p.name, [{ id: 'n', label: 'New name', value: p.name }], function (v) { if (v.n.trim()) { p.name = v.n.trim().slice(0, 20); Tank.save(); Tank.openPets(); } });
    else Dialog.open('Release ' + p.name + '?', [{ id: 'c', label: 'Type YES to release this pet', value: '' }], function (v) {
      if ((v.c || '').toLowerCase() !== 'yes') return;
      Tank.data.pets = Tank.data.pets.filter(function (q) { return q.id !== id; }); Tank.save(); Tank.openPets(); App.toast(p.name + ' swam off happily');
    });
  }
};
Tank.init();
