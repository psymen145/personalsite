// Page controller: the street scene and routing into the 3D house.

var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

var body = document.body;
var door = document.getElementById('front-door');
var panel = document.getElementById('panel');
var fade = document.getElementById('fade');
var hint = document.getElementById('inside-hint');

// The order you'd tour the house in: parlor floor, then down, then up.
var ORDER = ['about', 'education', 'experience', 'skills', 'projects'];
var ROOMS = {
  about:      { name: 'Parlor' },
  education:  { name: 'Library' },
  experience: { name: 'Study' },
  skills:     { name: 'Workshop' },
  projects:   { name: 'Rooftop' }
};

// ---------------------------------------------------------------- helpers

function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, reduceMotion ? 0 : ms); });
}

// ---------------------------------------------------------------- scenes

var scene = 'street';
var current = null; // room whose panel is open
var house = null;
var hintTimer = 0;

var canvas = document.getElementById('house-canvas');
var loading = document.getElementById('loading');
var articles = Array.prototype.slice.call(panel.querySelectorAll('article'));
var navButtons = Array.prototype.slice.call(document.querySelectorAll('[data-go]'));
var prevBtn = panel.querySelector('[data-stairs="up"]');
var nextBtn = panel.querySelector('[data-stairs="down"]');

// Start building the 3D house straight away so it's ready by the time the
// front door has swung open.
var houseReady = import('./house3d.js')
  .then(function (m) {
    return m.createHouse({
      canvas: canvas,
      hotspotLayer: document.getElementById('hotspots'),
      fadeEl: fade,
      onSelect: function (id) { go(id); },
      onResume: function () { go('inside'); },
      onMove: hideHint
    });
  })
  .then(function (h) {
    house = h;
    loading.hidden = true;
    return h;
  })
  .catch(function (err) {
    console.error(err);
    loading.textContent = 'The 3D house couldn’t load on this device. Use the room buttons below.';
    return null;
  });

function parseHash() {
  var h = window.location.hash.slice(1);
  if (ROOMS[h]) return { scene: 'inside', room: h };
  if (h === 'inside') return { scene: 'inside', room: null };
  return { scene: 'street', room: null };
}

function showHint() {
  hint.classList.remove('is-hidden');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(hideHint, 7000);
}

function hideHint() {
  hint.classList.add('is-hidden');
}

async function enterHouse(instant) {
  if (!instant) {
    body.classList.add('entering');
    await wait(780);
    fade.classList.add('is-on');
    await wait(460);
  }
  await houseReady;
  if (house) {
    house.goHome();
    house.start();
  }
  body.setAttribute('data-scene', 'inside');
  scene = 'inside';
  await wait(120);
  fade.classList.remove('is-on');
  body.classList.remove('entering');
  if (house && !parseHash().room) {
    canvas.focus({ preventScroll: true });
    showHint();
  }
}

async function leaveHouse() {
  closePanel();
  current = null;
  hideHint();
  fade.classList.add('is-on');
  await wait(460);
  body.setAttribute('data-scene', 'street');
  scene = 'street';
  await wait(300);
  fade.classList.remove('is-on');
  if (house) {
    house.stop();
    house.goHome();
  }
  door.focus({ preventScroll: true });
}

function closePanel() {
  body.classList.remove('panel-open');
  navButtons.forEach(function (b) { b.setAttribute('aria-current', 'false'); });
}

function neighbourLabel(button, id, before, after) {
  button.textContent = id ? before + ROOMS[id].name + after : '';
  button.setAttribute('data-target', id || '');
}

async function openRoom(id) {
  if (current === id) return;
  hideHint();
  closePanel();
  current = id;
  navButtons.forEach(function (b) { b.setAttribute('aria-current', String(b.getAttribute('data-go') === id)); });
  if (house) await house.goRoom(id, { instant: reduceMotion });

  articles.forEach(function (a) { a.hidden = a.getAttribute('data-room') !== id; });
  var i = ORDER.indexOf(id);
  neighbourLabel(prevBtn, ORDER[i - 1], '← ', '');
  neighbourLabel(nextBtn, ORDER[i + 1], '', ' →');
  panel.scrollTop = 0;
  body.classList.add('panel-open');
  var heading = panel.querySelector('article[data-room="' + id + '"] h2');
  setTimeout(function () { heading.focus({ preventScroll: true }); }, 50);
}

function closeRoom() {
  if (!current) return;
  current = null;
  closePanel();
  if (house) house.resume();
  canvas.focus({ preventScroll: true });
}

async function route(opts) {
  var want = parseHash();
  if (want.scene === 'street') {
    if (scene !== 'street') await leaveHouse();
    return;
  }
  if (scene === 'street') await enterHouse(opts && opts.instant);
  if (want.room) await openRoom(want.room);
  else closeRoom();
}

// Serialise transitions so rapid clicks never interleave animations.
var queue = Promise.resolve();
function schedule(opts) {
  queue = queue.then(function () { return route(opts); }).catch(function (err) { console.error(err); });
}

function go(hash) {
  if (window.location.hash.slice(1) === hash) return;
  history.pushState(null, '', hash ? '#' + hash : window.location.pathname + window.location.search);
  schedule();
}

// ---------------------------------------------------------------- events

door.addEventListener('click', function () { go('inside'); });
document.getElementById('enter-hint').addEventListener('click', function () { go('inside'); });
document.getElementById('exit-btn').addEventListener('click', function () { go(''); });
document.getElementById('panel-close').addEventListener('click', function () { go('inside'); });

navButtons.forEach(function (b) {
  b.addEventListener('click', function () { go(b.getAttribute('data-go')); });
});

[prevBtn, nextBtn].forEach(function (b) {
  b.addEventListener('click', function () {
    var target = b.getAttribute('data-target');
    if (target) go(target);
  });
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && current) go('inside');
});

window.addEventListener('popstate', function () { schedule(); });

// ---------------------------------------------------------------- start

schedule({ instant: true });
