/* DeskBuddy core: storage, navigation, theme, coins, dialogs */
var NB = window.Android || null; // native bridge (only inside the APK)

var Store = {
  get: function (k, d) {
    try {
      var s = NB ? NB.load(k) : localStorage.getItem('db_' + k);
      return s ? JSON.parse(s) : d;
    } catch (e) { return d; }
  },
  set: function (k, v) {
    var s = JSON.stringify(v);
    try { if (NB) NB.save(k, s); else localStorage.setItem('db_' + k, s); } catch (e) {}
  }
};

var App = {
  view: 'clock',
  listeners: {},
  on: function (ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
  emit: function (ev, a) { (this.listeners[ev] || []).forEach(function (f) { f(a); }); },

  show: function (v) {
    App.view = v;
    document.querySelectorAll('.view').forEach(function (el) { el.classList.toggle('active', el.id === 'v-' + v); });
    document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    App.emit('view', v);
  },

  // called by Android back button; return true if handled
  back: function () {
    if (document.getElementById('modal').classList.contains('on')) { Dialog.close(); return true; }
    if (document.getElementById('sheet').classList.contains('on')) { document.getElementById('sheet').classList.remove('on'); return true; }
    if (document.body.classList.contains('bedside')) { Clock.setBedside(false); return true; }
    if (App.view !== 'clock') { App.show('clock'); return true; }
    return false;
  },

  coins: Store.get('coins', 100),
  addCoins: function (n) {
    App.coins = Math.max(0, App.coins + n);
    Store.set('coins', App.coins);
    document.querySelectorAll('.coin-n').forEach(function (e) { e.textContent = App.coins; });
  },

  buzz: function (ms) { try { if (NB) NB.vibrate(ms || 15); else if (navigator.vibrate) navigator.vibrate(ms || 15); } catch (e) {} },

  toastT: 0,
  toast: function (msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(App.toastT);
    App.toastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  },

  // day 6:00-18:30 light, otherwise dark
  isNight: function () { var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m < 360 || m > 1110; },
  applyTheme: function () { document.body.classList.toggle('night', App.isNight()); document.body.classList.toggle('day', !App.isNight()); },

  battery: function () {
    try {
      if (NB && NB.battery) return JSON.parse(NB.battery());
    } catch (e) {}
    return App._bat || null;
  }
};

if (!NB && navigator.getBattery) {
  navigator.getBattery().then(function (b) {
    var u = function () { App._bat = { level: Math.round(b.level * 100), charging: b.charging }; };
    u(); b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u);
  }).catch(function () {});
}

/* Small in-app dialog with fields. fields: [{id,label,value,type,options}] */
var Dialog = {
  cb: null,
  open: function (title, fields, cb) {
    document.getElementById('m-title').textContent = title;
    var box = document.getElementById('m-fields');
    box.innerHTML = '';
    fields.forEach(function (f) {
      var lab = document.createElement('label');
      lab.textContent = f.label || '';
      var inp;
      if (f.options) {
        inp = document.createElement('select');
        f.options.forEach(function (o) { var op = document.createElement('option'); op.value = o; op.textContent = o; inp.appendChild(op); });
      } else {
        inp = document.createElement('input');
        inp.type = f.type || 'text';
        if (f.placeholder) inp.placeholder = f.placeholder;
      }
      inp.id = 'mf-' + f.id;
      inp.value = f.value == null ? '' : f.value;
      lab.appendChild(inp);
      box.appendChild(lab);
    });
    Dialog.cb = cb;
    document.getElementById('modal').classList.add('on');
    var first = box.querySelector('input');
    if (first) setTimeout(function () { first.focus(); }, 50);
  },
  close: function () { document.getElementById('modal').classList.remove('on'); Dialog.cb = null; },
  ok: function () {
    var out = {};
    document.querySelectorAll('#m-fields input,#m-fields select').forEach(function (i) { out[i.id.slice(3)] = i.value; });
    var cb = Dialog.cb; Dialog.close();
    if (cb) cb(out);
  }
};

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

(function () {
  document.querySelectorAll('#nav button').forEach(function (b) {
    b.addEventListener('click', function () { App.buzz(8); App.show(b.dataset.v); });
  });
  document.getElementById('m-ok').addEventListener('click', Dialog.ok);
  document.getElementById('m-cancel').addEventListener('click', Dialog.close);
  document.getElementById('m-fields').addEventListener('keydown', function (e) { if (e.key === 'Enter') Dialog.ok(); });
  App.applyTheme();
  setInterval(App.applyTheme, 60000);
  App.addCoins(0);
})();
