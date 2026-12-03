/* Clock view + Focus view (pomodoro, to-do, countdowns) */
var QUOTES = [
  'Small steps every day still add up to a long walk.',
  'Do the next right thing, then the one after that.',
  'Rest is part of the work, not a break from it.',
  'You do not need to feel ready to begin.',
  'Finish one thing before you start three more.',
  'Progress hides in boring, repeated effort.',
  'A clear desk is a clear head. Mostly.',
  'Be kind to the version of you who tried yesterday.',
  'Curiosity is a better alarm clock than fear.',
  'The hard part is usually the first five minutes.',
  'Drink some water. Your brain is mostly fish tank.',
  'Good enough and shipped beats perfect and hidden.',
  'Ask the question. Someone else wanted to as well.',
  'Feed your fish. Feed yourself. In that order, maybe.',
  'You have survived every bad day so far.',
  'Make it work, then make it nice.',
  'Write it down so your head can let it go.',
  'Today is a fine day to learn one new thing.',
  'Slow is smooth, smooth is fast.',
  'Look up from the screen once in a while.'
];

var Clock = {
  h24: Store.get('h24', false),
  digits: [],
  last: '',
  init: function () {
    var f = document.getElementById('flip');
    f.innerHTML = '<div class="card-d"></div><div class="card-d"></div><div class="colon">:</div><div class="card-d"></div><div class="card-d"></div>';
    Clock.digits = f.querySelectorAll('.card-d');
    f.addEventListener('click', function () {
      if (document.body.classList.contains('bedside')) return;
      Clock.h24 = !Clock.h24; Store.set('h24', Clock.h24); Clock.last = ''; Clock.tick();
      App.toast(Clock.h24 ? '24-hour time' : '12-hour time');
    });
    document.getElementById('bedside-btn').addEventListener('click', function (e) { e.stopPropagation(); Clock.setBedside(true); });
    document.getElementById('v-clock').addEventListener('click', function () {
      if (document.body.classList.contains('bedside')) Clock.setBedside(false);
    });
    var d = new Date(), day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    document.getElementById('quote').textContent = QUOTES[day % QUOTES.length];
    Clock.tick();
    setInterval(Clock.tick, 1000);
  },
  setBedside: function (on) {
    if (on && App.view !== 'clock') App.show('clock');
    document.body.classList.toggle('bedside', on);
    try { if (NB && NB.setBrightness) NB.setBrightness(on ? 0.01 : -1); } catch (e) {}
    if (on) App.toast('Night mode on. Tap to wake.');
  },
  tick: function () {
    var d = new Date(), h = d.getHours(), m = d.getMinutes();
    var hh = Clock.h24 ? h : (h % 12 || 12);
    var s = pad2(hh) + pad2(m);
    if (!Clock.h24 && hh < 10) s = ' ' + s.slice(1);
    for (var i = 0; i < 4; i++) {
      var el = Clock.digits[i], ch = s[i];
      if (el.textContent !== ch.trim()) {
        if (Clock.last) { el.classList.remove('flipping'); void el.offsetWidth; el.classList.add('flipping'); (function (e, c) { setTimeout(function () { e.textContent = c; }, 250); })(el, ch.trim()); }
        else el.textContent = ch.trim();
      }
    }
    Clock.digits[0].style.display = s[0] === ' ' ? 'none' : '';
    Clock.last = s;
    document.getElementById('secs').textContent = pad2(d.getSeconds());
    document.getElementById('ampm').textContent = Clock.h24 ? '' : (h < 12 ? 'AM' : 'PM');
    document.getElementById('date').textContent = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

    if (d.getSeconds() === 0 || !Clock.weekDone) Clock.renderWeek(d);
    var b = App.battery();
    document.getElementById('bat').textContent = b ? (b.charging ? '⚡ ' : '') + b.level + '%' : '';
    var nc = Focus.nextCountdown();
    document.getElementById('next-cd').textContent = nc ? nc.name + ' · ' + (nc.days === 0 ? 'today' : nc.days + (nc.days === 1 ? ' day' : ' days')) : '';
  },
  renderWeek: function (d) {
    Clock.weekDone = true;
    var start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
    var html = '';
    for (var i = 0; i < 7; i++) {
      var x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      html += '<div class="' + (x.getDate() === d.getDate() ? 'today' : '') + '">' + x.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3) + '<b>' + x.getDate() + '</b></div>';
    }
    document.getElementById('week').innerHTML = html;
  }
};

var Focus = {
  len: Store.get('pomoLen', { work: 25, short: 5, long: 15 }),
  mode: 'work', session: 1, running: false, endAt: 0, remain: 0,
  todos: Store.get('todos', []),
  cds: Store.get('countdowns', []),

  init: function () {
    Focus.remain = Focus.len.work * 60;
    document.querySelectorAll('.modes .seg').forEach(function (b) {
      b.addEventListener('click', function () { Focus.setMode(b.dataset.m); });
    });
    document.getElementById('pomo-start').addEventListener('click', Focus.toggle);
    document.getElementById('pomo-reset').addEventListener('click', function () { Focus.setMode(Focus.mode); });
    document.querySelectorAll('[data-adj]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.adj.split(':'), k = p[0], v = Focus.len[k] + (+p[1]);
        Focus.len[k] = Math.max(k === 'work' ? 5 : 1, Math.min(k === 'work' ? 90 : 30, v));
        if (k === 'short') Focus.len.long = Focus.len.short * 3;
        Store.set('pomoLen', Focus.len);
        if (!Focus.running) Focus.setMode(Focus.mode);
        Focus.renderLens();
      });
    });
    Focus.renderLens();

    document.getElementById('todo-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var i = document.getElementById('todo-in'), v = i.value.trim();
      if (!v) return;
      Focus.todos.unshift({ t: v, d: false, id: Date.now() });
      i.value = ''; Focus.saveTodos();
    });
    document.getElementById('todo-list').addEventListener('click', function (e) {
      var li = e.target.closest('li'); if (!li) return;
      var id = +li.dataset.id, idx = Focus.todos.findIndex(function (t) { return t.id === id; });
      if (idx < 0) return;
      if (e.target.closest('.del')) Focus.todos.splice(idx, 1);
      else { Focus.todos[idx].d = !Focus.todos[idx].d; if (Focus.todos[idx].d) { App.addCoins(2); App.buzz(20); } }
      Focus.saveTodos();
    });

    document.getElementById('cd-date').value = todayStr();
    document.getElementById('cd-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var n = document.getElementById('cd-name').value.trim(), d = document.getElementById('cd-date').value;
      if (!n || !d) return;
      Focus.cds.push({ name: n, date: d, id: Date.now() });
      document.getElementById('cd-name').value = '';
      Focus.saveCds();
    });
    document.getElementById('cd-list').addEventListener('click', function (e) {
      if (!e.target.closest('.del')) return;
      var id = +e.target.closest('li').dataset.id;
      Focus.cds = Focus.cds.filter(function (c) { return c.id !== id; });
      Focus.saveCds();
    });
    Focus.renderTodos(); Focus.renderCds(); Focus.render();
    setInterval(Focus.tick, 500);
  },
  renderLens: function () {
    document.getElementById('len-work').textContent = Focus.len.work;
    document.getElementById('len-short').textContent = Focus.len.short;
  },
  setMode: function (m) {
    Focus.mode = m; Focus.running = false; Focus.remain = Focus.len[m] * 60;
    document.querySelectorAll('.modes .seg').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); });
    Focus.render();
  },
  toggle: function () {
    App.buzz(12);
    if (Focus.running) { Focus.remain = Math.max(0, (Focus.endAt - Date.now()) / 1000); Focus.running = false; }
    else { Focus.endAt = Date.now() + Focus.remain * 1000; Focus.running = true; }
    Focus.render();
  },
  tick: function () {
    if (!Focus.running) return;
    Focus.remain = Math.max(0, (Focus.endAt - Date.now()) / 1000);
    if (Focus.remain <= 0) Focus.finish();
    Focus.render();
  },
  finish: function () {
    Focus.running = false;
    App.buzz(600);
    if (Focus.mode === 'work') {
      App.addCoins(20);
      App.toast('Focus session done! +20 coins');
      var next = Focus.session % 4 === 0 ? 'long' : 'short';
      Focus.session++;
      Focus.setMode(next);
    } else {
      App.toast('Break over. Back to it!');
      Focus.setMode('work');
    }
  },
  render: function () {
    var r = Math.ceil(Focus.remain), total = Focus.len[Focus.mode] * 60;
    document.getElementById('pomo-time').textContent = pad2(Math.floor(r / 60)) + ':' + pad2(r % 60);
    document.getElementById('pomo-sub').textContent = Focus.mode === 'work' ? 'Session ' + (((Focus.session - 1) % 4) + 1) + ' of 4' : (Focus.mode === 'short' ? 'Short break' : 'Long break');
    document.getElementById('ring-fg').style.strokeDashoffset = 553 * (1 - r / total);
    document.getElementById('pomo-start').textContent = Focus.running ? 'Pause' : (r < total ? 'Resume' : 'Start');
  },
  saveTodos: function () { Store.set('todos', Focus.todos); Focus.renderTodos(); },
  renderTodos: function () {
    var l = document.getElementById('todo-list');
    if (!Focus.todos.length) { l.innerHTML = '<li class="muted small">Nothing yet. Ticking a task off earns 2 coins.</li>'; return; }
    l.innerHTML = Focus.todos.map(function (t) {
      return '<li data-id="' + t.id + '" class="' + (t.d ? 'done' : '') + '"><i class="check"></i><span>' + esc(t.t) + '</span><button class="del" aria-label="Delete">✕</button></li>';
    }).join('');
  },
  daysTo: function (ds) {
    var p = ds.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2]), n = new Date();
    n = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((t - n) / 864e5);
  },
  saveCds: function () { Store.set('countdowns', Focus.cds); Focus.renderCds(); },
  renderCds: function () {
    var l = document.getElementById('cd-list');
    var list = Focus.cds.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (!list.length) { l.innerHTML = '<li class="muted small">Add an exam, trip or birthday. The nearest one shows on the clock.</li>'; return; }
    l.innerHTML = list.map(function (c) {
      var d = Focus.daysTo(c.date);
      var txt = d > 1 ? d + ' days' : d === 1 ? 'tomorrow' : d === 0 ? 'today' : Math.abs(d) + ' days ago';
      return '<li data-id="' + c.id + '"><span>' + esc(c.name) + '</span><span class="days">' + txt + '</span><button class="del" aria-label="Delete">✕</button></li>';
    }).join('');
  },
  nextCountdown: function () {
    var best = null;
    Focus.cds.forEach(function (c) { var d = Focus.daysTo(c.date); if (d >= 0 && (!best || d < best.days)) best = { name: c.name, days: d }; });
    return best;
  }
};

Focus.init();
Clock.init();
App.on('view', function (v) { if (v === 'focus') Focus.renderCds(); });
