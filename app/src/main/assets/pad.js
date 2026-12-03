/* PC controller: talks to deskbuddy_helper.py over WebSocket */
var Pad = {
  ws: null, authed: false, want: false, held: {}, moveAcc: { x: 0, y: 0 },
  macros: Store.get('macros', [
    { l: 'Copy', c: 'ctrl+c' }, { l: 'Paste', c: 'ctrl+v' }, { l: 'Undo', c: 'ctrl+z' }, { l: 'Save', c: 'ctrl+s' },
    { l: 'Switch app', c: 'alt+tab' }, { l: 'Screenshot', c: 'win+shift+s' }, { l: 'Task manager', c: 'ctrl+shift+esc' }, { l: 'Desktop', c: 'win+d' },
    { l: 'VS Code palette', c: 'ctrl+shift+p' }, { l: 'Lock PC', c: 'win+l' }
  ]),

  init: function () {
    var ip = document.getElementById('pc-ip'), pin = document.getElementById('pc-pin');
    ip.value = Store.get('pcIp', ''); pin.value = Store.get('pcPin', '');
    document.getElementById('pc-go').addEventListener('click', function () {
      if (Pad.ws && Pad.ws.readyState <= 1) { Pad.disconnect(); return; }
      Store.set('pcIp', ip.value.trim()); Store.set('pcPin', pin.value.trim());
      Pad.want = true; Pad.connect();
    });
    document.querySelectorAll('.pad-tabs .seg').forEach(function (b) {
      b.addEventListener('click', function () {
        Pad.releaseAll();
        document.querySelectorAll('.pad-tabs .seg').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.id === 'p-' + b.dataset.p); });
      });
    });
    Pad.bindKeys(document.getElementById('v-pad'));
    Pad.stick(); Pad.look(); Pad.trackpad(); Pad.tilt(); Pad.slides(); Pad.renderMacros();
    document.getElementById('type-form').addEventListener('submit', function (e) {
      e.preventDefault(); var i = document.getElementById('type-in'); if (!i.value) return;
      Pad.send({ t: 'text', s: i.value }); i.value = '';
    });
    document.getElementById('macro-edit').addEventListener('click', function () {
      var g = document.getElementById('macro-grid'); g.classList.toggle('editing');
      this.textContent = g.classList.contains('editing') ? 'Done' : 'Edit macros';
      if (g.classList.contains('editing')) App.toast('Tap a macro to change or delete it');
    });
    document.getElementById('macro-add').addEventListener('click', function () { Pad.editMacro(-1); });
    App.on('view', function (v) { if (v !== 'pad') Pad.releaseAll(); });
    var loop = function () { Pad.flush(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    if (Store.get('pcIp', '') && Store.get('pcPin', '')) { Pad.want = true; Pad.connect(); }
  },

  status: function (s, msg) {
    var d = document.getElementById('pc-dot'); d.className = 'dot' + (s === 'ok' ? ' ok' : s === 'wait' ? ' wait' : '');
    document.getElementById('pc-go').textContent = s === 'off' ? 'Connect' : 'Disconnect';
    document.getElementById('pad-help').classList.toggle('off', s === 'ok');
    if (msg) App.toast(msg);
  },
  connect: function () {
    var a = (Store.get('pcIp', '') || '').replace(/^wss?:\/\//, '').replace(/\/.*$/, '');
    if (!a) { App.toast('Enter the address your PC helper shows'); return; }
    if (a.indexOf(':') < 0) a += ':8765';
    try { Pad.ws = new WebSocket('ws://' + a); } catch (e) { Pad.status('off', 'That address looks wrong'); return; }
    Pad.authed = false; Pad.status('wait');
    Pad.ws.onopen = function () { Pad.ws.send(JSON.stringify({ t: 'auth', pin: Store.get('pcPin', '') })); };
    Pad.ws.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'ok') { Pad.authed = true; Pad.status('ok', 'Connected to ' + (m.name || 'PC')); App.buzz(40); }
      if (m.t === 'bad') { Pad.want = false; Pad.status('off', 'Wrong PIN. Check the helper window.'); Pad.ws.close(); }
    };
    Pad.ws.onclose = function () {
      var was = Pad.authed; Pad.authed = false; Pad.held = {};
      if (Pad.want) { Pad.status('wait', was ? 'Connection lost, retrying…' : null); clearTimeout(Pad.rt); Pad.rt = setTimeout(Pad.connect, 2500); }
      else Pad.status('off');
    };
    Pad.ws.onerror = function () {};
  },
  disconnect: function () { Pad.want = false; Pad.releaseAll(); clearTimeout(Pad.rt); if (Pad.ws) Pad.ws.close(); Pad.status('off'); },
  send: function (o) { if (Pad.ws && Pad.ws.readyState === 1 && Pad.authed) Pad.ws.send(JSON.stringify(o)); },

  key: function (k, down) {
    if (!!Pad.held[k] === down) return;
    if (down) Pad.held[k] = 1; else delete Pad.held[k];
    Pad.send({ t: 'key', k: k, d: down ? 1 : 0 });
  },
  btn: function (b, down) { var id = 'mouse_' + b; if (!!Pad.held[id] === down) return; if (down) Pad.held[id] = 1; else delete Pad.held[id]; Pad.send({ t: 'btn', b: b, d: down ? 1 : 0 }); },
  releaseAll: function () {
    Object.keys(Pad.held).forEach(function (k) { if (k.indexOf('mouse_') === 0) Pad.btn(k.slice(6), false); else Pad.key(k, false); });
    document.querySelectorAll('.k.down').forEach(function (b) { b.classList.remove('down'); });
  },
  flush: function () {
    if (Pad.moveAcc.x || Pad.moveAcc.y) {
      var dx = Math.round(Pad.moveAcc.x), dy = Math.round(Pad.moveAcc.y);
      if (dx || dy) { Pad.send({ t: 'move', dx: dx, dy: dy }); Pad.moveAcc.x -= dx; Pad.moveAcc.y -= dy; }
    }
  },

  bindKeys: function (root) {
    root.querySelectorAll('[data-k],[data-b],[data-combo]').forEach(function (el) {
      var up = function () {
        if (!el.classList.contains('down')) return;
        el.classList.remove('down');
        if (el.dataset.k) Pad.key(el.dataset.k, false); else if (el.dataset.b) Pad.btn(el.dataset.b, false);
      };
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (x) {}
        App.buzz(10);
        if (!Pad.authed) { App.toast('Not connected to your PC yet'); return; }
        el.classList.add('down');
        if (el.dataset.k) Pad.key(el.dataset.k, true);
        else if (el.dataset.b) Pad.btn(el.dataset.b, true);
        else if (el.dataset.combo) { Pad.send({ t: 'combo', keys: el.dataset.combo.split('+') }); }
      });
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
  },

  dirKeys: function (x, y) {
    var t = .35;
    Pad.key('w', y < -t); Pad.key('s', y > t); Pad.key('a', x < -t); Pad.key('d', x > t);
  },
  stick: function () {
    var zone = document.getElementById('stick-zone'), knob = document.getElementById('stick-knob'), id = null;
    var mv = function (e) {
      var b = knob.parentNode.getBoundingClientRect(), R = b.width / 2;
      var x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R, m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      knob.style.transform = 'translate(' + x * R * .6 + 'px,' + y * R * .6 + 'px)';
      Pad.dirKeys(x, y);
    };
    zone.addEventListener('pointerdown', function (e) { id = e.pointerId; try { zone.setPointerCapture(id); } catch (x) {} Pad.stickOn = true; mv(e); });
    zone.addEventListener('pointermove', function (e) { if (e.pointerId === id) mv(e); });
    var end = function (e) { if (e.pointerId !== id) return; id = null; Pad.stickOn = false; knob.style.transform = ''; Pad.dirKeys(0, 0); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  },
  look: function () {
    var el = document.getElementById('look'), id = null, lx = 0, ly = 0;
    el.addEventListener('pointerdown', function (e) { id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} lx = e.clientX; ly = e.clientY; Pad.btn('right', true); });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var s = +document.getElementById('sens').value * .5;
      Pad.moveAcc.x += (e.clientX - lx) * s; Pad.moveAcc.y += (e.clientY - ly) * s; lx = e.clientX; ly = e.clientY;
    });
    var end = function (e) { if (e.pointerId !== id) return; id = null; Pad.flush(); Pad.btn('right', false); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  },
  trackpad: function () {
    var el = document.getElementById('trackpad'), pts = {}, start = 0, moved = 0, maxN = 0, scrollAcc = 0;
    var n = function () { return Object.keys(pts).length; };
    el.addEventListener('pointerdown', function (e) {
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
      if (!n()) { start = Date.now(); moved = 0; maxN = 0; }
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; maxN = Math.max(maxN, n());
    });
    el.addEventListener('pointermove', function (e) {
      var p = pts[e.pointerId]; if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (n() === 1) { var acc = 1.2 + Math.min(2.5, Math.hypot(dx, dy) / 12); Pad.moveAcc.x += dx * acc; Pad.moveAcc.y += dy * acc; }
      else { scrollAcc += dy / n(); while (Math.abs(scrollAcc) > 18) { var st = scrollAcc > 0 ? 1 : -1; Pad.send({ t: 'scroll', dy: st }); scrollAcc -= st * 18; } }
    });
    var end = function (e) {
      if (!pts[e.pointerId]) return; delete pts[e.pointerId];
      if (!n() && Date.now() - start < 250 && moved < 10) { Pad.send({ t: 'click', b: maxN >= 2 ? 'right' : 'left' }); App.buzz(8); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  },
  tilt: function () {
    var btn = document.getElementById('tilt-btn'), on = false, base = null;
    var read = function (e) {
      var ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      if (ang === 90) return { x: e.beta, y: -e.gamma };
      if (ang === -90 || ang === 270) return { x: -e.beta, y: e.gamma };
      return { x: e.gamma, y: e.beta };
    };
    var handler = function (e) {
      if (!on || e.beta == null || Pad.stickOn) return;
      var v = read(e); if (!base) base = v;
      Pad.dirKeys(clamp((v.x - base.x) / 18, -1, 1), clamp((v.y - base.y) / 18, -1, 1));
    };
    window.addEventListener('deviceorientation', handler);
    btn.addEventListener('click', function () {
      on = !on; base = null; btn.classList.toggle('on', on);
      if (!on) Pad.dirKeys(0, 0);
      App.toast(on ? 'Tilt on: hold the phone how you like, that is "center"' : 'Tilt off');
    });
  },
  slides: function () {
    var t0 = 0, run = false, el = document.getElementById('talk-timer'), b = document.getElementById('talk-btn');
    b.addEventListener('click', function () { run = !run; if (run) t0 = Date.now(); b.textContent = run ? 'Stop talk timer' : 'Start talk timer'; });
    setInterval(function () { if (!run) return; var s = Math.floor((Date.now() - t0) / 1000); el.textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }, 500);
  },
  renderMacros: function () {
    var g = document.getElementById('macro-grid');
    g.innerHTML = Pad.macros.map(function (m, i) { return '<button class="k" data-mi="' + i + '">' + esc(m.l) + '<small>' + esc(m.c) + '</small></button>'; }).join('');
    g.onclick = function (e) {
      var b = e.target.closest('[data-mi]'); if (!b) return; var i = +b.dataset.mi;
      App.buzz(12);
      if (g.classList.contains('editing')) { Pad.editMacro(i); return; }
      if (!Pad.authed) { App.toast('Not connected to your PC yet'); return; }
      Pad.send({ t: 'combo', keys: Pad.macros[i].c.toLowerCase().replace(/\s/g, '').split('+') });
    };
  },
  editMacro: function (i) {
    var m = i >= 0 ? Pad.macros[i] : { l: '', c: '' };
    Dialog.open(i >= 0 ? 'Edit macro' : 'New macro', [
      { id: 'l', label: 'Button name (leave empty to delete)', value: m.l },
      { id: 'c', label: 'Keys, joined with + (e.g. ctrl+shift+n, win+e, f5)', value: m.c }
    ], function (v) {
      if (!v.l.trim()) { if (i >= 0) Pad.macros.splice(i, 1); }
      else if (i >= 0) Pad.macros[i] = { l: v.l.trim(), c: v.c.trim() };
      else Pad.macros.push({ l: v.l.trim(), c: v.c.trim() });
      Store.set('macros', Pad.macros); Pad.renderMacros();
    });
  }
};
Pad.init();
