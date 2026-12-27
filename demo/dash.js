// The dashboard (index.html): live PC screen, game screens, effects, settings menu, card editor, licence state.
// Split out of index.html; loaded after i18n.js, lolfx.js, csfx.js, pair-ui.js, garland.js, perm-ui.js, hud.js, glass.js.
const $ = id => document.getElementById(id);
// ---------- language: ?lang=uk|en|auto (saved), else the phone/browser language ----------
const LANG = PDLang.detect();
const T = PDLang.T(LANG);
document.documentElement.lang = LANG;
// ?demo: no PC needed. Made-up but lively numbers, effects come from the parent page (the website) via postMessage.
const DEMO = new URLSearchParams(location.search).has('demo');
if (DEMO) document.documentElement.classList.add('demo');
PDLang.apply(LANG);
// effect texts from the PC come in Ukrainian and English; Polish is looked up from the English
const fxTitle = e => (LANG === 'uk' ? e.title : T(e.title, e.title_en || e.title)) || '';
const fxSub = e => (LANG === 'uk' ? e.sub : T(e.sub, e.sub_en == null ? e.sub : e.sub_en)) || '';

const demoSt = { t0: performance.now(), bombEnd: null, kit: false };
function demoState() {
  const t = (performance.now() - demoSt.t0) / 1000, rnd = (a) => (Math.random() - 0.5) * a;
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const cpu = clamp(36 + 16 * Math.sin(t / 6) + 8 * Math.sin(t / 1.7) + rnd(10)), gpu = clamp(80 + 12 * Math.sin(t / 9) + rnd(8));
  const vram = 7.4 + 0.6 * Math.sin(t / 20), ram = 46 + 3 * Math.sin(t / 25) + rnd(0.6);
  const burst = Math.random() < 0.12 ? 2500 + Math.random() * 4000 : 0;
  let bomb = null;
  if (demoSt.bombEnd !== null) { bomb = demoSt.bombEnd - performance.now() / 1000; if (bomb < -1.5) { demoSt.bombEnd = null; bomb = null; } }
  const h = new Date().getHours();
  return {
    mode: 'pc', features: { pc: true, dota: true, wot: true, cs2: true, lol: true, face: true }, fx: [], fx_boot: 1, now: Date.now() / 1000,
    bomb_left: bomb, bomb_kit: demoSt.kit, bomb_who: demoSt.who,
    pc: {
      cpu: { load: Math.round(cpu), temp: Math.round(58 + cpu / 6), freq: 4700 + Math.round(rnd(200)) },
      ram: { used: +(ram / 100 * 32).toFixed(1), total: 32, percent: +ram.toFixed(1) },
      gpu: { load: Math.round(gpu), name: 'GeForce RTX 4070', power: Math.round(120 + gpu * 0.8), vram_used: +vram.toFixed(1), vram_total: 12, temp: Math.round(60 + gpu / 7) },
      net: { down: Math.round(180 + Math.random() * 300 + burst), up: Math.round(40 + Math.random() * 90) },
      disks: [{ name: 'C:', used: 612, total: 1000, free: 388, percent: 61.2 }, { name: 'D:', used: 1430, total: 2000, free: 570, percent: 71.5 },
              { name: 'E:', used: 300, total: 1000, free: 700, percent: 30 }],
    },
    weather: { code: 2, day: true, temp: 18, feels: 17, city: T('Київ', 'Kyiv'), max: 21, min: 12, humidity: 58, wind: 3, rain: 10,
      hours: [1, 2, 3, 4].map(i => ({ time: String((h + i * 3) % 24).padStart(2, '0') + ':00', code: [1, 2, 3, 61][i - 1], day: true, temp: [19, 20, 17, 14][i - 1], rain: [0, 5, 20, 60][i - 1] })) },
  };
}
if (DEMO) addEventListener('message', ev => {
  const m = ev.data || {};
  if (m.type === 'fx') {
    fxQueue.length = 0;
    if (fxCur) fxCur.cut = true;          // on the website each button starts its animation at once
    fxQueue.push({ id: 0, kind: m.kind, title: m.title, title_en: m.title, sub: m.sub || '', sub_en: m.sub || '', level: m.level || 1, v: m.v, demo: true });
    playNextFx();
  } else if (m.type === 'bomb') {
    demoSt.bombEnd = performance.now() / 1000 + (m.left || 40); demoSt.kit = !!m.kit; demoSt.who = m.who || (m.kit ? 'kit' : 'nokit'); tick();
  }
});

const color = p => p >= 90 ? 'var(--bad)' : p >= 70 ? 'var(--warn)' : 'var(--ok)';
function bar(id, p) { const b = $(id); b.style.width = Math.min(100, p || 0) + '%'; b.style.background = color(p || 0); }
const fmt = s => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s/60), r = s%60; return m + ':' + String(r).padStart(2,'0'); };

// ---------- Timers (based on the in-game clock) ----------
// Values are in seconds of game time. Check them against the current patch and edit if needed.
// next spawn = `first`, then every `every` seconds.
const TIMERS = [
  { id: 'bounty', label: T('Баунті руни', 'Bounty runes'),      first: 0,   every: 180 },
  { id: 'power',  label: T('Руни сили', 'Power runes'),        first: 360, every: 120 },
  { id: 'wisdom', label: T('Руна мудрості', 'Wisdom rune'),    first: 420, every: 420 },
  { id: 'camps',  label: T('Респавн нейтралів', 'Neutral camps'), first: 0,   every: 60  },
];
const DAY_CYCLE = 300;   // day/night switches every 5 minutes
const ROSH_MIN = 480, ROSH_MAX = 660;  // Roshan respawn window: 8–11 min after death

let base = { clock: 0, at: 0, paused: false, match: undefined };
let roshStart = null;
const gameTime = () => base.paused ? base.clock : base.clock + (performance.now() - base.at) / 1000;
const nextIn = (t, first, every) => t < first ? first - t : every - ((t - first) % every);

function saveRosh() { try { localStorage.setItem('rosh', JSON.stringify({ match: base.match, start: roshStart })); } catch (e) {} }
function loadRosh() {
  try { const o = JSON.parse(localStorage.getItem('rosh') || 'null'); roshStart = (o && o.match === base.match) ? o.start : null; }
  catch (e) { roshStart = null; }
}

const tgrid = $('tgrid');
const tcells = {};
function addCell(id, onclick) {
  const c = document.createElement('div'); c.className = 'tcell'; c.id = id + 'Cell';
  c.innerHTML = '<div class="tl"></div><div class="tv">–</div>';
  if (onclick) c.addEventListener('click', onclick);
  tgrid.appendChild(c); tcells[id] = { el: c, l: c.children[0], v: c.children[1] };
}
TIMERS.forEach(t => addCell(t.id));
addCell('day');
addCell('rosh', () => { roshStart = roshStart === null ? gameTime() : null; saveRosh(); renderTimers(); });

function setCell(id, label, value, cls) {
  const c = tcells[id]; c.l.textContent = label; c.v.textContent = value;
  c.el.classList.toggle('soon', cls === 'soon'); c.el.classList.toggle('now', cls === 'now');
}
function renderTimers() {
  if ($('dota').classList.contains('hidden')) return;
  const t = gameTime();
  TIMERS.forEach(tm => { const n = nextIn(t, tm.first, tm.every); setCell(tm.id, tm.label, fmt(n), n <= 10 ? 'soon' : ''); });
  const tp = Math.max(t, 0), isDay = Math.floor(tp / DAY_CYCLE) % 2 === 0, left = DAY_CYCLE - (tp % DAY_CYCLE);
  setCell('day', isDay ? T('☀ До ночі', '☀ Night in') : T('🌙 До дня', '🌙 Day in'), fmt(left), left <= 10 ? 'soon' : '');
  if (roshStart === null) setCell('rosh', T('Рошан · тап = вбито', 'Roshan · tap = killed'), '—', '');
  else {
    const el = t - roshStart;
    if (el < ROSH_MIN) setCell('rosh', T('Рошан · мін. через', 'Roshan · min in'), fmt(ROSH_MIN - el), '');
    else if (el < ROSH_MAX) setCell('rosh', T('Рошан · макс. через', 'Roshan · max in'), fmt(ROSH_MAX - el), 'soon');
    else setCell('rosh', T('Рошан · тап = скинути', 'Roshan · tap = reset'), T('живий', 'alive'), 'now');
  }
}
setInterval(renderTimers, 250);

// disks: one column per drive, built once and then only updated
function renderDisks(list) {
  const row = $('drow');
  if (row.dataset.names !== list.map(d => d.name).join()) {
    row.dataset.names = list.map(d => d.name).join();
    row.innerHTML = '';
    list.forEach(d => {
      const el = document.createElement('div'); el.className = 'disk';
      el.innerHTML = '<div class="dtop"><div class="dname"></div><div class="dfree"></div></div><div class="bar"><i></i></div><div class="sub"></div>';
      row.appendChild(el);
    });
    if (!list.length) row.innerHTML = '<div class="sub">' + T('диски не знайдено', 'no disks found') + '</div>';
  }
  list.forEach((d, i) => {
    const el = row.children[i]; if (!el) return;
    const top = el.children[0], col = color(d.percent);
    top.children[0].textContent = d.name;
    const big = d.free >= 1000, f = big ? (d.free / 1024).toFixed(2) : Math.round(d.free);
    top.children[1].innerHTML = f + '<small>' + (big ? 'TB ' : 'GB ') + T('вільно', 'free') + '</small>';
    top.children[1].style.color = col;
    const b = el.children[1].firstChild; b.style.width = Math.min(100, d.percent) + '%'; b.style.background = col;
    el.children[2].textContent = T('зайнято ', 'used ') + Math.round(d.percent) + '% · ' + d.used + ' / ' + d.total + ' GB';
  });
}

// ---------- weather (codes: WMO, as Open-Meteo sends them) ----------
// fog: our own picture, because the emoji for it is a square with a background of its own
const FOG = '<img class="wFog" alt="" src="data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>'
  + '<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e3e9ef"/><stop offset="1" stop-color="#b4c0cc"/></linearGradient>'
  + '<linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fa3b5"/><stop offset=".5" stop-color="#d5dfe8"/><stop offset="1" stop-color="#8fa3b5"/></linearGradient></defs>'
  + '<path fill="url(#c)" d="M17 38a10.500 10.500 0 0 1-1.200-20.900A13 13 0 0 1 40 13.200a10 10 0 0 1 9.600 7.200A9 9 0 0 1 48.500 38z"/>'
  + '<g fill="none" stroke="url(#f)" stroke-width="4.600" stroke-linecap="round"><path d="M6 43.500q6.500-3.400 13 0t13 0 13 0 13 .1"/><path d="M12 51.500q5-3 10 0t10 0 10 0 10 .1"/><path d="M19 59.200q4.300-2.500 8.600 0t8.600 0 8.600 .1"/></g></svg>') + '">';
const WMO = {
  0: ['☀️', '🌙', 'Ясно', 'Clear'], 1: ['🌤️', '🌙', 'Переважно ясно', 'Mostly clear'], 2: ['⛅', '☁️', 'Мінлива хмарність', 'Partly cloudy'],
  3: ['☁️', '☁️', 'Хмарно', 'Overcast'], 45: [FOG, FOG, 'Туман', 'Fog'], 48: [FOG, FOG, 'Туман з памороззю', 'Rime fog'],
  51: ['🌦️', '🌧️', 'Легка мряка', 'Light drizzle'], 53: ['🌦️', '🌧️', 'Мряка', 'Drizzle'], 55: ['🌧️', '🌧️', 'Сильна мряка', 'Heavy drizzle'],
  56: ['🌧️', '🌧️', 'Крижана мряка', 'Freezing drizzle'], 57: ['🌧️', '🌧️', 'Крижана мряка', 'Freezing drizzle'],
  61: ['🌦️', '🌧️', 'Невеликий дощ', 'Light rain'], 63: ['🌧️', '🌧️', 'Дощ', 'Rain'], 65: ['🌧️', '🌧️', 'Злива', 'Heavy rain'],
  66: ['🌧️', '🌧️', 'Крижаний дощ', 'Freezing rain'], 67: ['🌧️', '🌧️', 'Крижаний дощ', 'Freezing rain'],
  71: ['🌨️', '🌨️', 'Невеликий сніг', 'Light snow'], 73: ['🌨️', '🌨️', 'Сніг', 'Snow'], 75: ['❄️', '❄️', 'Сильний сніг', 'Heavy snow'],
  77: ['🌨️', '🌨️', 'Снігова крупа', 'Snow grains'], 80: ['🌦️', '🌧️', 'Короткочасний дощ', 'Rain showers'],
  81: ['🌧️', '🌧️', 'Зливи', 'Rain showers'], 82: ['⛈️', '⛈️', 'Сильні зливи', 'Violent showers'],
  85: ['🌨️', '🌨️', 'Снігопад', 'Snow showers'], 86: ['❄️', '❄️', 'Сильний снігопад', 'Heavy snow showers'],
  95: ['⛈️', '⛈️', 'Гроза', 'Thunderstorm'], 96: ['⛈️', '⛈️', 'Гроза з градом', 'Thunderstorm, hail'], 99: ['⛈️', '⛈️', 'Гроза з градом', 'Thunderstorm, hail'],
};
const wIcon = (code, day) => { const w = WMO[code]; return w ? w[day ? 0 : 1] : '·'; };
const wText = code => { const w = WMO[code]; return w ? T(w[2], w[3]) : ''; };
let weatherEditing = false, lastWeatherKey = "", weatherCancel = null;
function renderWeather(w) {
  if (weatherEditing) return;
  if (!w) { $('wDesc').textContent = T('Завантаження погоди…', 'Loading weather…'); return; }
  $('wIcon').innerHTML = wIcon(w.code, w.day);
  $('wTemp').textContent = w.temp;
  $('wDesc').textContent = wText(w.code);
  $('wFeels').textContent = T('відчувається ', 'feels like ') + w.feels + '°';
  $('wCity').textContent = w.city || '';
  $('wMore').textContent = (w.max != null ? '↑' + w.max + '° ↓' + w.min + '°  ·  ' : '') + '💧 ' + w.humidity + '%  ·  💨 ' + w.wind +
    T(' м/с', ' m/s') + (w.rain != null ? '  ·  ☔ ' + w.rain + '%' : '');
  const key = JSON.stringify(w.hours) + LANG;
  if (key === lastWeatherKey) return;
  lastWeatherKey = key;
  const box = $('wHours'); box.innerHTML = '';
  (w.hours || []).slice(0, 4).forEach(h => {
    const d = document.createElement('div'); d.className = 'wH';
    d.innerHTML = '<div class="t"></div><div class="i"></div><div class="v"></div><div class="r"></div>';
    d.children[0].textContent = h.time; d.children[1].innerHTML = wIcon(h.code, h.day);
    d.children[2].textContent = h.temp + '°'; d.children[3].textContent = h.rain >= 20 ? '☔ ' + h.rain + '%' : '';
    box.appendChild(d);
  });
}
// tap anywhere on the weather card to change the city (empty = find it by the internet address); tap again to cancel
$('weather').addEventListener('click', e => {
  if (DEMO) return;
  if (e.target.closest('.wCityEdit')) return;
  if (weatherEditing) { if (weatherCancel) weatherCancel(); return; }
  if (!PDPair.paired()) { PDPair.need(); return; }      // the city is a setting of the PC: only after the code
  weatherEditing = true;
  const more = $('wMore');
  const row = document.createElement('div'); row.className = 'wCityEdit';
  const inp = document.createElement('input'); inp.placeholder = T('Місто, напр. Київ', 'City, e.g. Kyiv');
  const ok = document.createElement('button'); ok.textContent = 'OK';
  row.appendChild(inp); row.appendChild(ok);
  inp.value = ''; $('wMore').replaceWith(row); inp.focus();
  const done = async (save) => {
    if (!weatherEditing) return;
    if (save) {
      ok.disabled = true;
      try {
        const r = await PDPair.post('/api/weather/city', { city: inp.value.trim() }) || {};
        if (r.error === 'not_found') { inp.value = ''; inp.placeholder = T('Не знайдено, спробуй ще', 'Not found, try again'); ok.disabled = false; inp.focus(); return; }
        if (r.ok) { $('wDesc').textContent = T('Завантаження погоди…', 'Loading weather…'); }
      } catch (e) {}
    }
    weatherEditing = false; weatherCancel = null; row.replaceWith(more); lastWeatherKey = '';
  };
  weatherCancel = () => done(false);
  ok.addEventListener('click', () => done(true));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); });
});


// ---------- CS2 bomb countdown (from /api/state bomb_left; counts down locally between updates) ----------
let bombEnd = null, bombBeepAt = 0, bombRaf = 0, bombKit = false, bombWho = '', bombBigAt = null, bombTest = false;
function handleBomb(s) {
  if (bombTest) return;                                                     // the /?csbomb preview runs its own clock
  const left = s.bomb_left; bombKit = !!s.bomb_kit; bombWho = s.bomb_who || (bombKit ? 'kit' : '');
  if (left == null) { if (bombEnd !== null) window.bombWas = { left: bombEnd - performance.now() / 1000, at: performance.now() / 1000 }; bombEnd = null; return; }
  const end = performance.now() / 1000 + left;
  if (bombEnd === null || Math.abs(end - bombEnd) > 0.6) bombEnd = end;     // keep the local clock unless it drifted
  if (!bombRaf) bombRaf = requestAnimationFrame(bombFrame);
}
function bombFrame() {
  const box = $('bomb'), glow = $('bombGlow'), dim = $('bombDim');
  if (bombEnd === null) { box.style.display = 'none'; glow.style.display = 'none'; dim.style.display = 'none'; box.classList.remove('big'); bombRaf = 0; if (window.PDBomb3D) PDBomb3D.countOff(); return; }
  const now = performance.now() / 1000, left = Math.max(0, bombEnd - now), big = left < 15;
  // the red light and the screen edge blink faster and faster, like the real C4 (no sound)
  const gap = left < 2 ? 0.12 : left < 5 ? 0.25 : left < 10 ? 0.5 : 1.0;
  if (left > 0 && now >= bombBeepAt) bombBeepAt = now + gap;
  const k = Math.max(0, 1 - (now - (bombBeepAt - gap)) / Math.min(0.3, gap));
  if (window.PDBomb3D && PDBomb3D.count(left, now, bombWho, k)) {          // the 3D countdown (bomb3d.js); the box below is for phones without WebGL
    box.style.display = 'none'; dim.style.display = 'none'; glow.style.display = left < 20 ? 'block' : 'none'; glow.style.opacity = (left < 5 ? 1 : left < 10 ? .75 : .35) * k;
    if (left <= 0 && now - bombEnd > 1.5) bombEnd = null;
    bombRaf = requestAnimationFrame(bombFrame); return;
  }
  box.style.display = 'block'; glow.style.display = 'block'; dim.style.display = 'block';
  if (big && bombBigAt === null) bombBigAt = now; else if (!big) bombBigAt = null;
  box.classList.toggle('big', big); dim.style.opacity = big ? 1 : 0;
  const sec = Math.floor(left), tenth = Math.floor((left - sec) * 10);
  box.querySelector('.bt').innerHTML = (left >= 10 ? sec : '0' + sec) + '<small>.' + tenth + '</small>';
  box.querySelector('.bar i').style.transform = 'scaleX(' + Math.min(1, left / 40) + ')';
  box.querySelector('.bn').textContent = left <= 0 ? '' : left < 5 ? T('ТІКАЙ!', 'RUN!')
    : left < 10 ? (bombKit ? T('зі щипцями ще встигнеш!', 'you can still make it with your kit!') : T('без щипців уже не встигнути', 'too late without a kit'))
    : bombKit ? T('щипці є: 5 с на розмінування', 'kit: 5 s to defuse') : '';
  box.classList.toggle('hot', left < 10);
  box.querySelector('.led').style.opacity = 0.25 + 0.75 * k;
  glow.style.opacity = (left < 5 ? 1 : big ? 0.75 : 0.25) * k;
  // last 15 s: the timer throbs with every beep (harder near the end) and shakes in the last 5 s
  const amp = left <= 0 ? 0 : left < 5 ? 0.1 : left < 10 ? 0.07 : 0.045, jx = left > 0 && left < 5 ? (Math.random() - .5) * 1.2 : 0, jy = left > 0 && left < 5 ? (Math.random() - .5) * 1.2 : 0;
  const mv = big ? 1 - Math.pow(1 - Math.min(1, (now - bombBigAt) / 0.55), 3) : 0;   // moves down with `top`, so it never leaves the screen
  box.style.transform = big ? `translate(calc(-50% + ${jx}vmin), calc(${-50 * mv}% + ${jy}vmin)) scale(${1 + amp * k})` : '';
  if (left <= 0 && now - bombEnd > 1.5) bombEnd = null;                      // the server will say "exploded" anyway
  bombRaf = requestAnimationFrame(bombFrame);
}


// ---------- modes: which screens and effects are on (stored on the PC, so the app and the browser agree) ----------
// ---------- licence (pd_license.py on the PC): Pro = trial month or a key; the website demo always shows everything ----------
let LIC = { pro: true };
const PRO_MODES = ['dota', 'wot', 'cs2', 'lol', 'face'];
const isPro = () => DEMO || LIC.pro !== false;
function licText() {
  if (LIC.mode === 'key') return 'NexHUD Pro' + (LIC.kind === 'tester' ? T(' · тестер ❤', ' · tester ❤') : '');
  if (LIC.mode === 'trial') return T('Пробний Pro: днів — ', 'Pro trial: days left — ') + LIC.days_left;
  if (LIC.mode === 'free') return T('Безкоштовна версія · відкрити Pro…', 'Free version · get Pro…');
  return 'NexHUD Pro…';
}
const openLicense = () => { location.href = '/license?lang=' + LANG; };
// a Pro control without Pro opens the licence page instead (true = stopped here)
function proGate(ev) { if (isPro()) return false; if (ev) ev.stopPropagation(); openLicense(); return true; }
const MODES = [
  ['pc', T('Інформація про ПК', 'PC info'), T('Основний екран: процесор, відеокарта, погода, диски', 'Main screen: CPU, GPU, weather, disks')],
  ['dota', 'Dota 2', T('Екран матчу (GPM, таймери) і анімації вбивств', 'Match screen (GPM, timers) and kill animations')],
  ['wot', 'World of Tanks', T('Анімації пострілів, знищень і результату бою', 'Shot, kill and battle result animations')],
  ['cs2', 'Counter-Strike 2', T('Анімації вбивств, флешки, бомби і таймер бомби', 'Kill, flash and bomb animations, bomb timer')],
  ['lol', 'League of Legends', T('Анімації вбивств, мультикілів, драконів, Барона і результату', 'Kill, multikill, dragon, Baron and result animations')],
  ['face', T('Личко Claude', 'Claude face'), T('Анімоване личко, коли Claude працює', 'The animated face while Claude works')],
];
let features = { pc: true, dota: true, wot: true, cs2: true, lol: true, face: true };
let faceSkin = '3d', faceSkinSent = 0, faceNy = false, faceNySent = 0;
// ---------- panel look (theme): stored on the PC; ?theme= previews one without saving ----------
const THEMES = [['classic', T('Класичний', 'Classic')], ['n-pulse', T('Неон', 'Neon')], ['n-flow', T('Неон-градієнт', 'Neon gradient')], ['hud', T('Кібер-HUD', 'Cyber HUD')], ['glass', T('Віджети', 'Widgets')], ['deck', T('Пульт', 'Deck', 'Pulpit')]];
// these looks draw the whole PC screen by themselves (static/hud.js, static/glass.js; static/deck.js has its own navigation too)
if (window.PDHud) PDHud.init(LANG, T);
if (window.PDGlass) PDGlass.init(LANG, T);
if (window.PDDeck) PDDeck.init(LANG, T, DEMO);
const NEON_COLS = ['#ff2040', '#ff6a00', '#ffc400', '#22ff7a', '#00e5ff', '#2f6bff', '#a24dff', '#ff2bd6', '#dfe6ff'];
const themeParam = new URLSearchParams(location.search).get('theme');
const neonParam = (q => q && /^[0-9a-f]{6}$/i.test(q) ? '#' + q.toLowerCase() : null)(new URLSearchParams(location.search).get('neon'));
let themeSent = 0, neonCol = '#ff2040', neonSpark = null, neonVars = {};
// the neon variables live on <body> only while the neon look is on, so the classic look keeps its own colours
function paintNeon() {
  const on = (document.body.dataset.theme || '').startsWith('n-');
  for (const k in neonVars) { if (on) document.body.style.setProperty(k, neonVars[k]); else document.body.style.removeProperty(k); }
}
// every neon shade is computed here (no color-mix in CSS, so older phone browsers get it too)
function neonCalc(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (t, w) => '#' + c.map((v, i) => Math.round(v + ((Array.isArray(w) ? w[i] : w) - v) * t).toString(16).padStart(2, '0')).join('');
  const a = x => 'rgba(' + c.join(',') + ',' + x + ')';
  const v = { '--nb': hex, '--ng': a(.45), '--ni': a(.16), '--nl': mix(.4, 255), '--nvg': a(.75),
    '--text': mix(.9, 255), '--dim': mix(.5, 138), '--line': mix(.78, 0), '--track': mix(.9, 0),
    '--ok': mix(.15, 0), '--warn': mix(.25, 255), '--bad': hex,
    '--ndim': mix(.55, 0), '--ng15': a(.15), '--ng60': a(.6), '--ni6': a(.06), '--ni22': a(.22) };
  return { v, spark: { cpu: hex, gpu: mix(.3, 255), vram: mix(.55, 255), ram: mix(.2, 0), gpu_temp: mix(.15, 255), down: hex, up: mix(.55, 255) } };
}
const isFlow = () => document.body.dataset.theme === 'n-flow';
function setNeon(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return;
  neonCol = hex.toLowerCase();
  if (!isFlow()) { const r = neonCalc(neonCol); neonVars = r.v; neonSpark = r.spark; paintNeon(); }
  document.querySelectorAll('#modes .neonCols button').forEach(b => b.classList.toggle('on', b.dataset.c === neonCol));
  requestAnimationFrame(drawSparks);
}
// ---------- neon gradient (n-flow): 2-4 colours; the frames run through them, the glow and text flow from one to the next ----------
let grad = ['#ff2bd6', '#a24dff', '#00e5ff'], gradSlot = 0;
function setGrad(list) {
  if (!Array.isArray(list) || list.length < 2 || list.length > 4 || !list.every(x => /^#[0-9a-f]{6}$/i.test(x || ''))) return;
  grad = list.map(x => x.toLowerCase());
  if (gradSlot >= grad.length) gradSlot = 0;
  document.body.style.setProperty('--gr', [...grad, ...grad, grad[0]].join(', '));
  flowCss();
  flowTick();
}
// The colour flow itself is a CSS animation of the neon variables (registered as colours, so the browser blends them
// every frame, smoothly and without JS). Phones too old for that get the JS fallback below.
const FLOW_SEG = 2.2;   // seconds from one colour to the next
const FLOW_KEYS = Object.keys(neonCalc('#000000').v);
const FLOW_CSS = !!(window.CSS && CSS.registerProperty) && FLOW_KEYS.every(k => {
  try { CSS.registerProperty({ name: k, syntax: '<color>', inherits: true, initialValue: 'transparent' }); return true; }
  catch (e) { return e && e.name === 'InvalidModificationError'; }   // already registered
});
// colour between two hex colours, e = 0..1
const mixHex = (a, b, e) => '#' + [1, 3, 5].map(k => { const u = parseInt(a.slice(k, k + 2), 16), w = parseInt(b.slice(k, k + 2), 16);
  return Math.round(u + (w - u) * e).toString(16).padStart(2, '0'); }).join('');
const smooth = f => f * f * (3 - 2 * f);
// Repainting every glow costs the most, so the colours change about 20 times a second (FLOW_FPS) in small steps you can't see,
// not on every frame; the eased curve is built from FLOW_SUB straight pieces per colour.
const FLOW_FPS = 20, FLOW_SUB = 4;
function flowCss() {
  if (!FLOW_CSS) return;
  let st = document.getElementById('flowAnim');
  if (!st) { st = document.createElement('style'); st.id = 'flowAnim'; document.head.appendChild(st); }
  const n = grad.length, frame = col => { const v = neonCalc(col).v; return FLOW_KEYS.map(k => k + ':' + v[k]).join(';'); };
  let kf = '';
  for (let i = 0; i < n; i++)
    for (let j = 0; j < FLOW_SUB; j++)
      kf += ((i + j / FLOW_SUB) / n * 100).toFixed(3) + '%{' + frame(mixHex(grad[i], grad[(i + 1) % n], smooth(j / FLOW_SUB))) + '}';
  kf += '100%{' + frame(grad[0]) + '}';
  const steps = Math.max(1, Math.round(FLOW_SEG * FLOW_FPS / FLOW_SUB));
  const name = 'neonCycle' + grad.join('').replace(/#/g, '');   // a new name restarts the animation with the new colours
  st.textContent = '@keyframes ' + name + '{' + kf + '}body[data-theme="n-flow"]{animation:' + name + ' ' + (n * FLOW_SEG) + 's steps(' + steps + ') infinite;animation-delay:'
    + (-((Date.now() / 1000) % (n * FLOW_SEG))).toFixed(2) + 's}';   // in step with flowTick's clock
}
// colour of the moment (same curve as the CSS): the graphs under the cards use it; without CSS support it paints everything
function flowTick() {
  if (!isFlow()) return;
  const n = grad.length, x = (Date.now() / (FLOW_SEG * 1000)) % n, i = Math.floor(x);
  const r = neonCalc(window.PD_LITE ? grad[0] : mixHex(grad[i], grad[(i + 1) % n], smooth(x - i))); neonSpark = r.spark;
  if (!FLOW_CSS || window.PD_LITE) { neonVars = r.v; paintNeon(); }   // lite: one still colour, the first of the gradient
}
flowCss();
setInterval(flowTick, FLOW_CSS ? 1000 : 100);
function applyGrad(list) {
  if (!themeParam && Array.isArray(list) && Date.now() - themeSent > 4000 && list.join() !== grad.join()) { setGrad(list); renderGrad(); }
}
function renderGrad() {
  const row = $('gradRow'); if (!row) return; row.innerHTML = '';
  row.style.setProperty('--gr', [...grad, ...grad, grad[0]].join(', '));
  const pv = document.createElement('div'); pv.className = 'prev'; row.appendChild(pv);
  grad.forEach((col, k) => {
    const b = document.createElement('button'); b.className = 'slot' + (k === gradSlot ? ' on' : ''); b.style.setProperty('--c', col);
    b.title = col; b.onclick = ev => { ev.stopPropagation(); gradSlot = k; renderGrad(); };
    row.appendChild(b);
  });
  const pm = (txt, ok, fn) => { if (!ok) return; const b = document.createElement('button'); b.className = 'pm'; b.textContent = txt;
    b.onclick = ev => { ev.stopPropagation(); fn(); setGrad(grad); renderGrad(); saveTheme({ theme: 'n-flow', grad }); }; row.appendChild(b); };
  pm('−', grad.length > 2, () => { grad.splice(gradSlot, 1); gradSlot = Math.min(gradSlot, grad.length - 1); });
  pm('+', grad.length < 4, () => { grad.push(NEON_COLS.find(c => !grad.includes(c)) || '#ffffff'); gradSlot = grad.length - 1; });
  const h = document.createElement('small'); h.textContent = T('Обери квадратик, потім колір нижче. Від 2 до 4 кольорів.', 'Pick a square, then a colour below. 2 to 4 colours.');
  row.appendChild(h);
}
// ---------- New Year garland along the top edge (any theme; stored on the PC) ----------
let garlandOn = false;
function setGarland(on) {
  garlandOn = !!on;
  document.body.classList.toggle('garland', garlandOn);
  if (window.PDGarland) { if (garlandOn) PDGarland.show('top'); else PDGarland.hide(); }
  const b = document.querySelector('#themesList button.xmas'); if (b) b.classList.toggle('on', garlandOn);
  requestAnimationFrame(drawSparks);
}
function applyGarland(v) { if (!themeParam && typeof v === 'boolean' && Date.now() - themeSent > 4000 && v !== garlandOn) setGarland(v); }
function applyNeon(hex) { if (!neonParam && hex && Date.now() - themeSent > 4000 && hex !== neonCol) setNeon(hex); }
function setTheme(k) {
  if (!THEMES.some(t => t[0] === k)) k = 'classic';
  if (document.body.dataset.theme === k) return;
  document.body.dataset.theme = k;
  if (k === 'n-flow') flowTick(); else if (neonCol) { const r = neonCalc(neonCol); neonVars = r.v; neonSpark = r.spark; }
  paintNeon();
  document.querySelectorAll('#themesList button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  requestAnimationFrame(drawSparks);
}
function applyTheme(k) { if (!themeParam && k && Date.now() - themeSent > 4000) setTheme(k); }
function saveTheme(body) {
  themeSent = Date.now();
  if (!DEMO && !themeParam && !neonParam) PDPair.post('/api/settings', body);
}
function renderThemes() {
  const box = $('themesList'); box.innerHTML = '';
  for (const [k, name] of THEMES) {
    const b = document.createElement('button'); b.dataset.k = k; b.textContent = name;
    b.classList.toggle('on', k === (document.body.dataset.theme || 'classic'));
    if (k !== 'classic' && !isPro()) b.textContent += ' 🔒';
    b.onclick = ev => { ev.stopPropagation(); if (k !== 'classic' && proGate(ev)) return; setTheme(k); saveTheme({ theme: k }); };
    box.appendChild(b);
  }
  const gb = document.createElement('button'); gb.className = 'xmas' + (garlandOn ? ' on' : ''); gb.textContent = '🎄 ' + T('Гірлянда', 'Garland') + (isPro() ? '' : ' 🔒');
  gb.onclick = ev => { ev.stopPropagation(); if (proGate(ev)) return; setGarland(!garlandOn); saveTheme({ garland: garlandOn }); };
  box.appendChild(gb);
  // neon colour: picking one also switches the panel to neon
  const cols = $('neonCols'); cols.innerHTML = '';
  for (const col of NEON_COLS) {
    const b = document.createElement('button'); b.dataset.c = col; b.style.setProperty('--c', col);
    b.title = col; b.classList.toggle('on', col === neonCol);
    b.onclick = ev => {
      ev.stopPropagation();
      if (proGate(ev)) return;
      if (isFlow()) {             // gradient look: the colour goes into the chosen square, then the next square is chosen
        grad[gradSlot] = col; gradSlot = (gradSlot + 1) % grad.length; setGrad(grad); renderGrad(); saveTheme({ theme: 'n-flow', grad });
        return;
      }
      setNeon(col); setTheme('n-pulse'); saveTheme({ theme: 'n-pulse', neon: col });
    };
    cols.appendChild(b);
  }
  renderGrad();
}
setGrad(grad);
if (neonParam) setNeon(neonParam);
if (themeParam) setTheme(themeParam);
const FACE_SKINS = [['3d', T('Кулька', 'Orb')], ['cloud3d', T('Хмарка', 'Cloud')]];   // all 3D; in Lite mode the face page shows its flat 2D face by itself
function applyFaceNy(v) {
  if (typeof v !== 'boolean' || Date.now() - faceNySent < 4000) return;
  faceNy = v;
  document.querySelectorAll('#modes .skins button.ny').forEach(b => b.classList.toggle('on', v));
}
function applyFaceSkin(k) {
  if (!k || Date.now() - faceSkinSent < 4000) return;
  faceSkin = k;
  document.querySelectorAll('#modes .skins button:not(.ny)').forEach(b => b.classList.toggle('on', b.dataset.k === k));
}
function applyFeatures(f) {
  if (!f) return;
  const changed = JSON.stringify(f) !== JSON.stringify(features);
  features = f;
  if (changed || !applyFeatures.done) { applyFeatures.done = true; renderIdle(); }
}
function renderIdle() {
  const idle = $('idle');
  if (features.pc) { idle.innerHTML = ''; idle.dataset.kind = ''; return; }
  const want = features.face ? 'face' : 'clock';
  if (idle.dataset.kind === want && idle.firstChild) return;
  idle.dataset.kind = want; idle.innerHTML = '';
  if (want === 'face') {
    const fr = document.createElement('iframe');
    fr.src = '/face?kiosk&raw=1&noperm&lang=' + LANG; idle.appendChild(fr);
  } else {
    const c = document.createElement('div'); c.id = 'idleClock'; idle.appendChild(c); tickIdleClock();
  }
}
function tickIdleClock() {
  const c = $('idleClock'); if (!c) return;
  const on = MODES.filter(m => features[m[0]] && m[0] !== 'pc').map(m => m[1]);
  c.innerHTML = new Date().toLocaleTimeString(T('uk-UA', 'en-GB'), { hour: '2-digit', minute: '2-digit' }) + '<small></small>';
  c.lastChild.textContent = on.length ? T('чекаю: ', 'waiting for: ') + on.join(' · ') : T('усі режими вимкнено', 'all modes are off');
}
setInterval(tickIdleClock, 5000);
// one row with a checkbox: [box to put it in, checked, title, description, on change, locked]
function modeRow(box, checked, name, desc, onchange, locked) {
  const l = document.createElement('label'), cb = document.createElement('input'), d = document.createElement('div');
  cb.type = 'checkbox'; cb.checked = checked;
  if (locked) { cb.disabled = true; l.onclick = ev => { ev.preventDefault(); proGate(ev); }; }
  cb.onchange = () => onchange(cb.checked);
  d.innerHTML = '<b></b><small></small>'; d.children[0].textContent = name + (locked ? '  🔒 Pro' : ''); d.children[1].textContent = desc;
  l.appendChild(cb); l.appendChild(d); box.appendChild(l);
  return l;
}
// What this menu changes is kept on the PC, so a phone that has not entered the code only looks at it: a tap on a
// setting asks for the code first. Lite mode and the phone's own settings stay free, they live on the phone.
const needsCode = () => !DEMO && !PDPair.paired();
$('modes').addEventListener('click', async ev => {
  if (!needsCode() || !ev.target.closest('#themesList, #gradRow, #neonCols, #gamesList, #faceBox, #mainBox, #cardsOpen, #pairNote')) return;
  ev.preventDefault(); ev.stopPropagation();
  if (await PDPair.need()) openModes();
}, true);
function openModes() {
  $('pairNote').hidden = !needsCode();
  $('pairNote').textContent = '🔒 ' + T('Щоб змінювати налаштування, введи код з ПК', 'Enter the code from the PC to change settings');
  renderThemes();
  for (const id of ['liteBox', 'gamesList', 'faceBox', 'mainBox']) $(id).innerHTML = '';
  // lite mode: this phone only (localStorage), the page reloads to switch
  modeRow($('liteBox'), !!window.PD_LITE, T('Lite-режим для слабких телефонів', 'Lite mode for weak phones'),
    T('Без світіння, розмиття й рухомих рамок, личко просте 2D: телефон менше гріється. Тільки на цьому пристрої.',
      'No glow, blur or moving frames, and a simple 2D face: the phone runs cooler. This device only.'),
    on => { try { localStorage.setItem('lite', on ? '1' : '0'); } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete('lite'); location.replace(u.href); });
  for (const [k, name, desc] of MODES) {
    const box = k === 'pc' ? $('mainBox') : k === 'face' ? $('faceBox') : $('gamesList');
    const locked = PRO_MODES.includes(k) && !isPro();
    modeRow(box, features[k] !== false, k === 'face' ? T('Показувати личко', 'Show the face') : name, desc, async on => {
      const f = Object.assign({}, features, { [k]: on });
      applyFeatures(f);
      await PDPair.post('/api/settings', { features: f });
      tick();
    }, locked);
    if (k === 'face' && !locked) {   // how the face looks (the face page picks it up from the PC)
      const row = document.createElement('div'); row.className = 'skins solo';
      if (!window.PD_LITE) for (const [sk, sname] of FACE_SKINS) {
        const b = document.createElement('button'); b.dataset.k = sk; b.textContent = sname;
        b.classList.toggle('on', sk === faceSkin);
        b.onclick = ev => {
          ev.stopPropagation(); faceSkin = sk; faceSkinSent = Date.now();
          row.querySelectorAll('button:not(.ny)').forEach(x => x.classList.toggle('on', x === b));
          if (!DEMO) PDPair.post('/api/settings', { face_skin: sk });
        };
        row.appendChild(b);
      }
      {   // New Year mode: a Santa hat on any look, snow and garlands (on by itself from 10 Dec to 14 Jan)
        const b = document.createElement('button'); b.className = 'ny' + (faceNy ? ' on' : '');
        b.textContent = '🎅 ' + T('Новорічне', 'New Year') + (isPro() ? '' : ' 🔒');
        b.onclick = ev => {
          ev.stopPropagation(); if (proGate(ev)) return;
          faceNy = !faceNy; faceNySent = Date.now(); b.classList.toggle('on', faceNy);
          if (!DEMO) PDPair.post('/api/settings', { face_ny: faceNy });
        };
        row.appendChild(b);
      }
      $('faceBox').appendChild(row);
    }
  }
  $('modes').classList.add('on');
}
// one section open at a time, so the menu stays short
document.querySelectorAll('#modes .sec').forEach(d => d.addEventListener('toggle', () => {
  if (d.open) document.querySelectorAll('#modes .sec').forEach(o => { if (o !== d) o.open = false; });
}));
// inside the Android app: a way to the phone's own settings (connection, screen, PC off)
if (window.PDApp && typeof PDApp.openSettings === 'function') {
  document.body.classList.add('inApp');
  $('phoneSet').addEventListener('click', ev => { ev.stopPropagation(); $('modes').classList.remove('on'); try { PDApp.openSettings(); } catch (e) {} });
}
$('gear').addEventListener('click', ev => { ev.stopPropagation(); openModes(); });
$('mediaBtn').addEventListener('click', ev => { ev.stopPropagation(); location.href = '/panel?tab=media&lang=' + LANG; });
$('modesDone').addEventListener('click', ev => { ev.stopPropagation(); $('modes').classList.remove('on'); });
$('modes').addEventListener('click', ev => { ev.stopPropagation(); if (ev.target.id === 'modes') $('modes').classList.remove('on'); });

// ---------- PC cards: order, hidden ones, size and colour (stored on the PC, edited from gear -> Cards) ----------
const CARDS = [['cpu', 'CPU'], ['gpu', 'GPU'], ['weather', T('Погода', 'Weather')], ['vram', 'VRAM'], ['ram', 'RAM'],
  ['net', T('Мережа', 'Network')], ['temp', 't° GPU'], ['media', T('Музика', 'Music')], ['disks', T('Диски', 'Disks')],
  ['launch', T('Запуск програм', 'Launch buttons')]];
const CARD_DEF_SIZE = { weather: 2, media: 2, disks: 4, launch: 4 };
// disks share the last row with the music card; without it they take the whole row
const defSize = id => id === 'disks' && !layout.hidden.includes('media') ? 2 : (CARD_DEF_SIZE[id] || 1);
const CARD_COLORS = ['#58a6ff', '#39c5cf', '#3fb950', '#e2b866', '#d29922', '#ff7b54', '#f85149', '#db61a2', '#a371f7'];
const SIZES = [[1, T('Звичайна', 'Normal')], [2, T('Широка', 'Wide')], [4, T('Весь рядок', 'Full row')]];
const layoutDefault = () => ({ order: CARDS.map(c => c[0]), hidden: ['launch'], size: {}, color: {} });
let layout = null, layoutSent = 0, layoutSaveT = 0;
const cardSize = id => layout.size[id] || defSize(id);
function applyLayout(l, mine) {
  if (!l) return;
  // right after our own change the server may still answer with the old layout: ignore it for a moment
  if (!mine && (Date.now() - layoutSent < 4000 || JSON.stringify(l) === JSON.stringify(layout))) return;
  layout = l;
  const pc = $('pc');
  for (const id of l.order) { const c = pc.querySelector('[data-c="' + id + '"]'); if (c) pc.appendChild(c); }
  for (const c of pc.querySelectorAll('[data-c]')) {
    const id = c.dataset.c, col = l.color[id];
    c.classList.toggle('hidden', l.hidden.includes(id));
    c.classList.remove('sz1', 'sz2', 'sz4'); c.classList.add('sz' + cardSize(id));
    c.classList.toggle('cc', !!col);
    if (col) c.style.setProperty('--cc', col); else c.style.removeProperty('--cc');
  }
  requestAnimationFrame(drawSparks);
  if ($('cardsEd').classList.contains('on')) renderCardsEd();
}
function saveLayout() {
  layoutSent = Date.now();
  applyLayout(layout, true);
  if (DEMO) return;
  clearTimeout(layoutSaveT);
  layoutSaveT = setTimeout(() => {
    layoutSent = Date.now();
    PDPair.post('/api/settings', { layout });
  }, 250);
}
function renderCardsEd() {
  const box = $('cardsList'); box.innerHTML = '';
  layout.order.forEach((id, i) => {
    const row = document.createElement('div'), off = layout.hidden.includes(id);
    row.className = 'crow' + (off ? ' off' : '');
    row.innerHTML = '<label class="cname"><input type="checkbox"><b></b></label><div class="cmove"><button>▲</button><button>▼</button></div>'
      + '<div class="csize"></div><div class="ccol"></div>';
    const cb = row.querySelector('input'), [up, down] = row.querySelectorAll('.cmove button');
    row.querySelector('b').textContent = CARDS.find(c => c[0] === id)[1];
    cb.checked = !off;
    cb.onchange = () => { layout.hidden = cb.checked ? layout.hidden.filter(h => h !== id) : layout.hidden.concat(id); saveLayout(); };
    const move = d => { const o = layout.order, j = i + d; [o[i], o[j]] = [o[j], o[i]]; saveLayout(); };
    up.disabled = i === 0; down.disabled = i === layout.order.length - 1;
    up.setAttribute('aria-label', T('Вище', 'Up')); down.setAttribute('aria-label', T('Нижче', 'Down'));
    up.onclick = () => move(-1); down.onclick = () => move(1);
    for (const [n, name] of SIZES) {
      const b = document.createElement('button'); b.textContent = name; b.classList.toggle('on', cardSize(id) === n);
      b.onclick = () => { if (n === defSize(id)) delete layout.size[id]; else layout.size[id] = n; saveLayout(); };
      row.querySelector('.csize').appendChild(b);
    }
    for (const col of [''].concat(CARD_COLORS)) {
      const b = document.createElement('button');
      if (col) b.style.setProperty('--c', col); else b.className = 'def';
      b.setAttribute('aria-label', col || T('Стандартний колір', 'Default colour'));
      b.classList.toggle('on', (layout.color[id] || '') === col);
      b.onclick = () => { if (col) layout.color[id] = col; else delete layout.color[id]; saveLayout(); };
      row.querySelector('.ccol').appendChild(b);
    }
    box.appendChild(row);
  });
}
$('cs2Keys').addEventListener('click', ev => { ev.stopPropagation(); location.href = '/cs2?keys=1&lang=' + LANG; });
$('panelOpen').addEventListener('click', ev => { ev.stopPropagation(); if (proGate(ev)) return; location.href = '/panel?lang=' + LANG; });
$('licOpen').addEventListener('click', ev => { ev.stopPropagation(); openLicense(); });
$('cardsOpen').addEventListener('click', ev => { ev.stopPropagation(); if (proGate(ev)) return; $('modes').classList.remove('on'); renderCardsEd(); $('cardsEd').classList.add('on'); });
$('cardsDone').addEventListener('click', ev => { ev.stopPropagation(); $('cardsEd').classList.remove('on'); });
$('cardsReset').addEventListener('click', ev => { ev.stopPropagation(); layout = layoutDefault(); saveLayout(); });
$('cardsEd').addEventListener('click', ev => { ev.stopPropagation(); if (ev.target.id === 'cardsEd') $('cardsEd').classList.remove('on'); });

// ---------- history curves (3 minutes, one point a second; the PC keeps the history) ----------
const HIST_N = 180, hist = { cpu: [], gpu: [], vram: [], ram: [], gpu_temp: [], down: [], up: [] };
const SPARK_COL = { cpu: '#58a6ff', gpu: '#3fb950', vram: '#a371f7', ram: '#d29922', gpu_temp: '#ff7b54', down: '#58a6ff', up: '#a371f7' };
const NEON_RED = { cpu: '#ff2a4a', gpu: '#ff5c7a', vram: '#ff8fa3', ram: '#ff3b30', gpu_temp: '#ff7b54', down: '#ff2a4a', up: '#ff8fa3' };
const isNeon = () => (document.body.dataset.theme || '').startsWith('n-');
const sparkColBase = k => (isNeon() ? neonSpark || NEON_RED : SPARK_COL)[k];
const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
let histLast = 0;
function histPush(row) {             // row: {cpu, gpu, ...}
  // one point more than fits: it sits just left of the graph and slides in while the graph scrolls (see drawSparks)
  for (const k in hist) { hist[k].push(row[k] == null ? null : +row[k]); if (hist[k].length > HIST_N + 1) hist[k].shift(); }
}
async function loadHistory() {
  try {
    const j = await (await fetch('/api/history', { cache: 'no-store' })).json();
    for (const k in hist) hist[k].length = 0;
    for (const p of j.points) { const row = {}; j.keys.forEach((k, i) => row[k] = p[i]); histPush(row); histLast = row.t; }
    drawSparks();
  } catch (e) {}
}
function drawLine(g, W, H, arr, lo, hi, col, fill) {
  const n = arr.length; if (n < 2) return;
  const x = i => (i + HIST_N - n) / (HIST_N - 1) * W, y = v => H - 2 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * (H - 4);
  g.beginPath(); let started = false, firstX = 0, lastX = 0;
  for (let i = 0; i < n; i++) {
    if (arr[i] == null) continue;
    const px = x(i), py = y(arr[i]);
    if (!started) { g.moveTo(px, py); firstX = px; started = true; } else g.lineTo(px, py);
    lastX = px;
  }
  if (!started) return;
  // neon gradient: the line runs through the chosen colours from left to right and stays put (no colour jumps every second)
  const flow = col === 'flow', across = a => { const gr = g.createLinearGradient(0, 0, W, 0);
    grad.forEach((c, i) => gr.addColorStop(grad.length > 1 ? i / (grad.length - 1) : 0, c + a)); return gr; };
  if (isNeon()) { g.shadowColor = flow ? grad[Math.floor(grad.length / 2)] : col; g.shadowBlur = 8 * (window.devicePixelRatio || 1); }
  g.strokeStyle = flow ? across('') : col; g.lineWidth = 1.6 * (window.devicePixelRatio || 1); g.lineJoin = 'round'; g.stroke();
  g.shadowBlur = 0;
  if (fill) {
    g.lineTo(lastX, H); g.lineTo(firstX, H); g.closePath();
    let gr;
    if (flow) gr = across('30');
    else { gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, col + '40'); gr.addColorStop(1, col + '05'); }
    g.fillStyle = gr; g.fill();
  }
}
// slide = a new point came in: the graph is drawn once, then moved one step to the left over the next second by the GPU
// (CSS transform), so it scrolls smoothly instead of jumping every second
function drawSparks(slide) {
  if ($('pc').classList.contains('hidden')) return;
  const sparkCol = k => isFlow() ? 'flow' : sparkColBase(k);
  for (const c of document.querySelectorAll('.spark')) {
    const dpr = window.devicePixelRatio || 1, W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (!W || !H) continue;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
    if (slide === true && !REDUCED_MOTION) {
      c.style.transition = 'none'; c.style.transform = 'translateX(' + (c.clientWidth / (HIST_N - 1)).toFixed(2) + 'px)';
      void c.offsetWidth;
      c.style.transition = 'transform 1s linear'; c.style.transform = 'translateX(0)';
    }
    const k = c.dataset.k, cc = c.parentNode.style.getPropertyValue('--cc');
    if (k === 'net') {
      const vals = hist.down.concat(hist.up).filter(v => v != null);
      const hi = Math.max(50, ...vals) * 1.15;   // KB/s, scales to the busiest moment on screen
      drawLine(g, W, H, hist.up, 0, hi, sparkCol('up'), false);
      drawLine(g, W, H, hist.down, 0, hi, cc || sparkCol('down'), true);
    } else if (k === 'gpu_temp') {
      const vals = hist.gpu_temp.filter(v => v != null);
      drawLine(g, W, H, hist.gpu_temp, Math.min(30, ...vals), Math.max(90, ...vals), cc || sparkCol('gpu_temp'), true);
    } else {
      drawLine(g, W, H, hist[k], 0, 100, cc || sparkCol(k), true);
    }
  }
}
addEventListener('resize', drawSparks);
applyLayout(layoutDefault(), true);

// ---------- music card (the full panel is /panel); buttons need a paired phone, see pair-ui.js ----------
const M_PLAY = 'M7 4.5v15l13-7.5z', M_PAUSE = 'M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z';
let mSel = null, mThumb = undefined, mBusy = false;
const mDemo = { id: 'demo', app: 'Spotify', title: 'Neon Skyline', artist: 'Night Drive Club', status: 'playing', thumb: null,
  can: { play: true, next: true, prev: true } };
function mediaShown() {
  if (window.PDDeck && PDDeck.on()) return PDDeck.sound();
  const c = $('mediaCard');
  return !$('pc').classList.contains('hidden') && !c.classList.contains('hidden');
}
function renderMedia(s) {
  mSel = s; if (window.PDDeck) PDDeck.media(s);
  const c = $('mediaCard');
  c.classList.toggle('idle', !s);
  if (!s) {
    $('mApp').textContent = T('Музика', 'Music'); $('mTitle').textContent = T('Нічого не грає', 'Nothing is playing'); $('mArtist').textContent = ' ';
    $('mArt').classList.remove('has'); mThumb = null; return;
  }
  $('mApp').textContent = s.app + ' · ' + (s.status === 'playing' ? T('грає', 'playing') : T('пауза', 'paused'));
  $('mTitle').textContent = s.title || T('Без назви', 'Untitled');
  $('mArtist').textContent = s.artist || ' ';
  $('mPPIcon').setAttribute('d', s.status === 'playing' ? M_PAUSE : M_PLAY);
  $('mPP').disabled = !s.can.play; $('mPrev').disabled = !s.can.prev; $('mNext').disabled = !s.can.next;
  if (s.thumb !== mThumb) {
    mThumb = s.thumb;
    if (s.thumb) $('mImg').src = '/api/media/thumb/' + s.thumb; else { $('mArt').classList.remove('has'); $('mImg').removeAttribute('src'); }
  }
}
$('mImg').onload = () => $('mArt').classList.add('has');
$('mImg').onerror = () => $('mArt').classList.remove('has');
async function pollMedia() {
  if (DEMO) { renderMedia(mDemo); return; }
  if (!mediaShown() || mBusy) return;
  mBusy = true;
  try {
    const j = await (await fetch('/api/media?novol=1', { cache: 'no-store' })).json();
    const list = j.sessions || [];
    renderMedia(list.find(s => s.id === j.sel) || null);
  } catch (e) {}
  mBusy = false;
}
setInterval(pollMedia, 1000); pollMedia();
async function mediaCmd(action) {
  if (!mSel) return;
  if (DEMO || !window.PDPair) {                 // the site demo: just flip the icon
    if (action === 'play_pause') { mDemo.status = mDemo.status === 'playing' ? 'paused' : 'playing'; renderMedia(mDemo); }
    return;
  }
  if (action === 'play_pause') { mSel.status = mSel.status === 'playing' ? 'paused' : 'playing'; renderMedia(mSel); }   // answer at once
  await PDPair.post('/api/media/cmd', { action, id: mSel.id });
  setTimeout(pollMedia, 150);
}
for (const [id, a] of [['mPP', 'play_pause'], ['mPrev', 'prev'], ['mNext', 'next']])
  $(id).addEventListener('click', ev => { ev.stopPropagation(); mediaCmd(a); });
$('mInfo').addEventListener('click', ev => { if (DEMO) return; ev.stopPropagation(); location.href = '/panel?lang=' + LANG; });
// ---------- launch card: buttons from the panel's Launch tab (they are edited there); needs a paired phone ----------
const L_SVG_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const L_DEMO = [{ kind: 'app', name: 'Steam' }, { kind: 'app', name: 'Discord' }, { kind: 'app', name: 'DaVinci Resolve' },
  { kind: 'app', name: 'OBS Studio' }, { kind: 'url', name: 'YouTube' }];
let lButtons = null, lPaired = true, lKey = '', lBusy = false, lMsgT = 0;
const lIcons = {};
const launchShown = () => !$('pc').classList.contains('hidden') && !$('launchCard').classList.contains('hidden');
const lGet = url => fetch(url, { cache: 'no-store', headers: { 'X-PD-Token': window.PDPair ? PDPair.token() : '' } });
function lIcon(id) {                // icons need the token too, so they come as blobs
  if (!lIcons[id]) lIcons[id] = lGet('/api/launch/icon/' + id).then(r => r.ok ? r.blob() : null)
    .then(b => b && URL.createObjectURL(b)).catch(() => null);
  return lIcons[id];
}
function lLetter(b, el) {
  let h = 0; for (const c of b.name) h = (h * 31 + c.charCodeAt(0)) % 360;
  el.className = 'ic letter'; el.style.background = 'hsl(' + h + ' 45% 38%)'; el.textContent = (b.name.trim()[0] || '?').toUpperCase();
}
function lTile(b) {
  const t = document.createElement('div');
  t.className = 'lt' + (b.kind === 'url' ? ' web' : '') + (b.kind === 'app' && b.ok === false ? ' gone' : '');
  t.innerHTML = '<div class="ic"></div><div class="nm"></div>';
  t.querySelector('.nm').textContent = b.name; t.title = b.name;
  const ic = t.firstChild;
  if (b.kind === 'app' && b.icon && !DEMO) {
    ic.innerHTML = '<img alt="">'; const img = ic.firstChild; img.style.visibility = 'hidden';
    lIcon(b.icon).then(u => { if (u) { img.src = u; img.style.visibility = ''; } else lLetter(b, ic); });
  } else lLetter(b, ic);
  return t;
}
function lOpenPanel() { location.href = '/panel?tab=launch&lang=' + LANG; }
function lRender() {
  const row = $('lRow'), msg = $('lMsg');
  const list = DEMO ? L_DEMO : lButtons;
  const key = JSON.stringify([lPaired, list]);
  if (key === lKey) return;
  lKey = key;
  row.innerHTML = ''; msg.innerHTML = '';
  if (!lPaired) {
    msg.innerHTML = '<span></span><button></button>';
    msg.firstChild.textContent = T('Кнопки запуску працюють з під\'єднаного телефона', 'Launch buttons work from a paired phone');
    msg.lastChild.textContent = T('Під\'єднати', 'Pair');
    msg.lastChild.onclick = ev => { ev.stopPropagation(); PDPair.open(); };
  }
  msg.classList.toggle('hidden', lPaired); row.classList.toggle('hidden', !lPaired);
  if (!lPaired || !list) return;
  list.forEach((b, i) => {
    const t = lTile(b);
    t.onclick = ev => { ev.stopPropagation(); lRun(i, b, t); };
    row.appendChild(t);
  });
  const add = document.createElement('div');
  add.className = 'lt add';
  add.innerHTML = '<div class="ic">' + L_SVG_PLUS + '</div><div class="nm"></div>';
  add.querySelector('.nm').textContent = list.length ? T('Змінити', 'Edit') : T('Додати кнопку', 'Add a button');
  add.onclick = ev => { ev.stopPropagation(); if (!DEMO) lOpenPanel(); };
  row.appendChild(add);
}
function lSay(text, cls) {          // a short note in the card's title line instead of a toast
  const l = $('lLabel');
  l.textContent = text; l.className = 'label ' + cls;
  clearTimeout(lMsgT);
  lMsgT = setTimeout(() => { l.textContent = T('Запуск', 'Launch'); l.className = 'label'; }, 2600);
}
async function lRun(i, b, el) {
  el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 220);
  try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
  if (DEMO || !window.PDPair) { lSay(T('Відкриваю на ПК: ', 'Opening on the PC: ') + b.name, 'ok'); return; }
  const j = await PDPair.post('/api/launch/run', { i });
  if (j && j.ok) lSay(T('Відкриваю на ПК: ', 'Opening on the PC: ') + b.name, 'ok');
  else lSay(j && j.error === 'missing' ? T('«' + b.name + '» більше немає на ПК', '"' + b.name + '" is no longer on the PC', '„' + b.name + '” nie ma już na PC')
    : T('Не вдалося відкрити ', 'Could not open ') + b.name, 'bad');
}
async function lLoad() {
  if (DEMO) { lRender(); return; }
  if (!launchShown() || lBusy) return;
  lBusy = true;
  try {
    const r = await lGet('/api/launch');
    if (r.status === 401) { lPaired = false; lButtons = null; }
    else if (r.ok) { const j = await r.json(); lPaired = true; lButtons = j.buttons || []; }
    lRender();
  } catch (e) {}
  lBusy = false;
}
// buttons change rarely (in the panel); after pairing, check soon
setInterval(() => { if (!lPaired && window.PDPair && PDPair.token()) lLoad(); }, 1500);
setInterval(lLoad, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) lLoad(); });
new MutationObserver(() => { if (launchShown()) lLoad(); }).observe($('launchCard'), { attributes: true, attributeFilter: ['class'] });
lLoad();

if (DEMO) { for (let i = 0; i < HIST_N; i++) { demoSt.t0 -= 1000; const d = demoState(); const g = d.pc.gpu;
  histPush({ cpu: d.pc.cpu.load, gpu: g.load, vram: g.vram_used / g.vram_total * 100, ram: d.pc.ram.percent, gpu_temp: g.temp, down: d.pc.net.down, up: d.pc.net.up }); }
  demoSt.t0 = performance.now(); }
else loadHistory();

// A newer NexHUD for the PC is on the site: a bar the user can put away (until the next version). Not during a match.
// The download button only on the PC itself: on a phone there is nothing to do with the installer.
function showUpdate(u, game) {
  const bar = $('updBar'); let hid = ''; try { hid = localStorage.getItem('updHid') || ''; } catch (e) {}
  const on = !!(u && u.date) && !game && hid !== u.date; bar.classList.toggle('on', on); if (!on) return;
  const here = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), a = bar.querySelector('a');
  bar.querySelector('b').textContent = T('Вийшла нова версія NexHUD для ПК', 'A new NexHUD for the PC is out');
  bar.querySelector('small').textContent = here ? T('Завантажте й запустіть: налаштування збережуться.', 'Download and run it: your settings will stay.')
    : T('На ПК: правою кнопкою на значок NexHUD біля годинника → «Є нова версія».', 'On the PC: right-click the NexHUD icon by the clock → “New version”.');
  if (here && /^https:\/\//.test(u.url || '')) a.href = u.url; else a.removeAttribute('href');
  a.textContent = T('Оновити', 'Update');
  const b = bar.querySelector('button'); b.textContent = here ? T('Пізніше', 'Later') : T('Зрозуміло', 'Got it');
  b.onclick = ev => { ev.stopPropagation(); try { localStorage.setItem('updHid', u.date); } catch (e) {} bar.classList.remove('on'); };
}

async function tick() {
  try {
    const s = DEMO ? demoState() : await (await fetch('/api/state', { cache: 'no-store' })).json();
    const pc = s.pc;
    if (s.license) { LIC = s.license; const lb = $('licOpen'); if (lb) lb.textContent = licText(); }
    applyFeatures(s.features); applyLayout(s.layout); applyFaceSkin(s.face_skin); applyFaceNy(s.face_ny); applyTheme(s.theme); if (window.PDPerm) PDPerm.update(s.perm || null); applyNeon(s.neon); applyGrad(s.grad); applyGarland(s.garland);
    showUpdate(DEMO ? null : s.update, s.game); handleFx(s); handleWotCard(s); handleBomb(s);
    if (!DEMO && window.PDFresh) PDFresh(s.web, s.game || fxBusy);
    $('status').textContent = T('оновлено ', 'updated ') + new Date().toLocaleTimeString() + '  · ' + PDLang.short(LANG) + '  ·  © 2026 bVd'
      + (LIC.mode === 'trial' && LIC.days_left <= 5 ? T('  ·  пробний Pro: днів — ', '  ·  Pro trial: days left — ') + LIC.days_left : '')
      + (s.update ? T('  ·  ⬆ є нова версія NexHUD для ПК', '  ·  ⬆ a new NexHUD for the PC is out') : '');

    $('cpu').textContent = Math.round(pc.cpu.load); bar('cpuBar', pc.cpu.load);
    $('cpuSub').textContent = pc.cpu.freq ? pc.cpu.freq + ' MHz' : ' ';
    $('ram').textContent = Math.round(pc.ram.percent); bar('ramBar', pc.ram.percent);
    $('ramSub').textContent = pc.ram.used + ' / ' + pc.ram.total + ' GB';
    if (pc.gpu) {
      $('gpu').textContent = pc.gpu.load; bar('gpuBar', pc.gpu.load);
      $('gpuSub').textContent = pc.gpu.name + (pc.gpu.power ? ' · ' + pc.gpu.power + ' W' : '');
      $('vram').textContent = pc.gpu.vram_used; const vp = pc.gpu.vram_used / pc.gpu.vram_total * 100; bar('vramBar', vp);
      $('vramSub').textContent = T('з ', 'of ') + pc.gpu.vram_total + ' GB';
      $('temps').textContent = pc.gpu.temp != null ? pc.gpu.temp + '°' : '–';
      $('tempsSub').textContent = 'GPU' + (pc.cpu.temp != null ? ' · CPU ' + Math.round(pc.cpu.temp) + '°' : T(' (CPU temp: потрібен LibreHardwareMonitor)', ' (CPU temp: needs LibreHardwareMonitor)'));
    } else {
      $('gpuSub').textContent = T('Відеокарту не знайдено', 'No graphics card found');
    }
    // KB/s from the server; from 1000 KB/s show MB/s (1 decimal below 100 MB/s)
    const speed = (id, kb) => {
      let v = kb, u = 'KB/s';
      if (kb >= 1000) { const mb = kb / 1024; v = mb < 100 ? mb.toFixed(1) : Math.round(mb); u = 'MB/s'; }
      $(id).textContent = v; $(id + 'U').textContent = u;
    };
    speed('down', pc.net.down); speed('up', pc.net.up);
    renderDisks(pc.disks || []);
    const g0 = pc.gpu || {};
    histPush({ cpu: pc.cpu.load, gpu: g0.load, vram: g0.vram_total ? g0.vram_used / g0.vram_total * 100 : null,
               ram: pc.ram.percent, gpu_temp: g0.temp, down: pc.net.down, up: pc.net.up });
    renderWeather(s.weather);

    const inDota = s.mode === 'dota' && s.dota;
    $('pc').classList.toggle('hidden', inDota || !features.pc);
    $('idle').classList.toggle('hidden', inDota || features.pc);
    $('dota').classList.toggle('hidden', !inDota);
    const pcShown = !inDota && features.pc, th = document.body.dataset.theme;
    if (window.PDHud) { PDHud.show(pcShown && th === 'hud'); if (pcShown && th === 'hud') PDHud.render(s, hist); }
    if (window.PDGlass) { PDGlass.show(pcShown && th === 'glass'); if (pcShown && th === 'glass') PDGlass.render(s, hist); }
    if (window.PDDeck) { PDDeck.show(th === 'deck', pcShown); if (pcShown && th === 'deck') PDDeck.render(s, hist); }
    document.body.classList.remove('nolink');
    drawSparks(true);
    if (inDota) {
      const d = s.dota;
      if (d.match_id !== base.match) { base.match = d.match_id; loadRosh(); }
      base.clock = d.clock + (d.paused ? 0 : (d.age || 0)); base.at = performance.now(); base.paused = !!d.paused;
      $('gpm').textContent = d.gpm; $('xpm').textContent = d.xpm;
      $('kda').textContent = d.kills + ' / ' + d.deaths + ' / ' + d.assists;
      $('lh').textContent = d.last_hits + ' / ' + d.denies;
      $('gold').textContent = (d.gold || 0).toLocaleString('uk-UA');
      const gc = $('goldCard');
      gc.classList.toggle('bb-ok', !!d.buyback_ready);
      gc.classList.toggle('bb-no', !d.buyback_ready);
      if (d.buyback_ready) $('bbSub').textContent = T('Викуп готовий', 'Buyback ready');
      else if (d.buyback_cd > 0) $('bbSub').textContent = T('Викуп: кд ', 'Buyback: cd ') + fmt(d.buyback_cd);
      else $('bbSub').textContent = T('Не вистачає ', 'Short by ') + Math.max(0, (d.buyback_cost || 0) - (d.gold || 0)).toLocaleString(T('uk-UA', 'en-US'));
      $('lvl').textContent = d.level; $('heroName').textContent = d.hero || T('Герой', 'Hero');
      $('clock').textContent = fmt(d.clock) + (d.paused ? T(' · пауза', ' · paused') : '');
    }
  } catch (e) {
    document.body.classList.add('nolink');
    $('status').textContent = T('немає зв\'язку з ПК…', 'no connection to the PC…');
  }
}
setInterval(tick, 1000); tick(); if (!DEMO) fxListen();

// ---------- Kill reactions: big title, flash, particles and shake (no sound) ----------
// Events come from the server (/api/state -> fx). Colours by kind / level (1..5).
const FX_COL = { kill: '#3fb950', death: '#8b949e', firstblood: '#ff2a2a',
  2: '#58a6ff', 3: '#a371f7', 4: '#ff7b72', 5: '#ffb000' };
let fxSeen = null, fxBoot = null, fxBusy = false;
const fxQueue = [];

// One request always waits on the PC for the next effect, so it plays right away instead of up to 1 s later.
async function fxListen() {
  for (;;) {
    try {
      const r = await fetch('/api/fx/wait?after=' + (fxSeen === null ? -1 : fxSeen) + '&boot=' + (fxBoot || ''), { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      handleFx(await r.json());
    } catch (e) { await new Promise(r => setTimeout(r, 2000)); }
  }
}
let fxCur = null;   // the effect playing now
function handleFx(s) {
  const list = s.fx || [];
  const maxId = list.reduce((m, e) => Math.max(m, e.id), 0);
  if (fxSeen === null || s.fx_boot !== fxBoot) {   // first load or server restart: don't replay old ones
    fxBoot = s.fx_boot; fxSeen = fxSeen === null ? maxId : 0;
    if (fxSeen === maxId) return;
  }
  for (const e of list) {
    if (e.id <= fxSeen) continue;
    fxSeen = e.id;
    if (!s.now || s.now - e.t < 8) {
      if (!WOT_SMALL.has(e.kind)) {
        // a kill (or anything big) must not wait behind "hit" / "-HP" reactions: drop the queued ones, cut the one playing
        for (let i = fxQueue.length - 1; i >= 0; i--) if (WOT_SMALL.has(fxQueue[i].kind)) fxQueue.splice(i, 1);
        if (fxCur && WOT_SMALL.has(fxCur.kind)) fxCur.cut = true;
      }
      fxQueue.push(e);
    }
  }
  playNextFx();
}

function fxColor(e) { return FX_COL[e.kind] && e.kind !== 'multi' && e.kind !== 'streak' ? FX_COL[e.kind] : FX_COL[Math.max(2, e.level)]; }

function playNextFx() {
  if (fxBusy || !fxQueue.length) return;
  const e = fxQueue.shift(); fxBusy = true; fxCur = e;
  if (e.kind && /^[wcl]_/.test(e.kind)) {
    // shot reactions are short; if several are waiting, skip the older ones (kills and results always play)
    if (WOT_SMALL.has(e.kind) && !e.demo && fxQueue.length >= 2) { fxBusy = false; return playNextFx(); }
    if (window.LOL_SCENE_KINDS && LOL_SCENE_KINDS.has(e.kind)) return playLol(e, () => { fxBusy = false; playNextFx(); });
    if (window.LOL_SLASH_KINDS && LOL_SLASH_KINDS.has(e.kind)) return playLolSlash(e, () => { fxBusy = false; playNextFx(); });
    if (window.PDBomb3D && PDBomb3D.can(e)) return PDBomb3D.play(e, () => { fxBusy = false; playNextFx(); });
    if (window.PDTank3D && PDTank3D.can(e)) return PDTank3D.play(e, () => { fxBusy = false; playNextFx(); });
    if (e.kind === 'c_hs' && window.playHeadshot) return playHeadshot(e, () => { fxBusy = false; playNextFx(); });
    if ((e.kind === 'c_kill' || e.kind === 'c_multi') && window.playKillArt) return playKillArt(e, () => { fxBusy = false; playNextFx(); });
    if (e.kind === 'c_hs' || (e.kind === 'c_multi' && (e.level || 0) >= 5)) return playSkullShot(e, () => { fxBusy = false; playNextFx(); });
    if (SKULL_KINDS.has(e.kind)) return playSkull(e, () => { fxBusy = false; playNextFx(); });
    return playWot(e, () => { fxBusy = false; playNextFx(); });
  }
  // the page has only just opened and the axe is still loading: wait for it a little instead of showing the old flat title
  if (window.PDAxe3D && PDAxe3D.loading && !e.waited) {
    e.waited = true;
    Promise.race([PDAxe3D.ready, new Promise(r => setTimeout(r, 5000))]).then(() => setTimeout(() => { fxQueue.unshift(e); fxBusy = false; playNextFx(); }, 250));
    return;
  }
  if (window.PDAxe3D && PDAxe3D.can(e)) return PDAxe3D.play(e, () => { fxBusy = false; playNextFx(); });   // Dota 2, the rune axe
  const L = e.level || 1, dur = e.kind === 'death' ? 2.2 : 1.8 + L * 0.35;
  const fx = $('fx'), col = fxColor(e);
  fx.style.setProperty('--fxc', col); fx.style.setProperty('--fxd', dur + 's'); fx.style.setProperty('--fxl', L);
  const title = fxTitle(e), sub = fxSub(e);
  $('fxTitle').textContent = title; $('fxSub').textContent = sub;
  fx.className = ''; void fx.offsetWidth;                       // restart CSS animations
  fx.className = 'on' + (title.startsWith('RAMPAGE') || title.includes('GODLIKE') ? ' rampage' : '') + (e.kind === 'death' ? ' death' : '');
  document.body.classList.remove('fx-shake', 'fx-shake2'); void document.body.offsetWidth;
  if (e.kind !== 'death' && L >= 3) document.body.classList.add(L >= 5 || e.kind === 'firstblood' ? 'fx-shake2' : 'fx-shake');
  burst(e, col, dur);
  setTimeout(() => { fx.className = ''; document.body.classList.remove('fx-shake', 'fx-shake2'); fxBusy = false; playNextFx(); }, dur * 1000);
}

// ---------- explosion: sparks and small blasts fly out of the title and leave the screen ----------
// More kills (higher level) = more sparks, more waves and more small blasts.
function burst(e, col, dur) {
  const c = $('fxCanvas'), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const L = e.level || 1, death = e.kind === 'death';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const cols = death ? ['#8b949e', '#6e7681', '#c9d1d9'] : e.kind === 'firstblood' ? ['#ff2a2a', '#b30000', '#ff7b72', '#ffd0c8', '#fff'] :
    L >= 5 ? ['#fff3b0', '#ffb000', '#ff6a00', '#ff3d00', '#fff'] : [col, '#ffffff', col, col];
  const pick = () => cols[Math.floor(Math.random() * cols.length)];
  const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
  const vmin = R / (dur * 0.65);            // fast enough to be off screen well before the end
  const P = [], B = [];                     // sparks, small blasts

  // start somewhere on the title (a flat ellipse around the centre), fly outwards
  const fromTitle = a => [cx + Math.cos(a) * rnd(0, W * 0.2), cy + Math.sin(a) * rnd(0, H * 0.07)];
  if (death) {
    for (let i = 0; i < 40; i++) {
      const a = rnd(0, 6.2832), v = 60 * rnd(0.3, 1.3);
      P.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1.5, 3.5), c: pick(), t0: 0, grav: 260, fade: rnd(0.6, dur) });
    }
  } else {
    const waves = 1 + Math.floor(L / 2), n = 60 + L * 35;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.2832), [x, y] = fromTitle(a), v = vmin * rnd(0.9, 2.8);
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1, 2 + L * 0.5), c: pick(), t0: (i % waves) * 0.2 + rnd(0, 0.06), grav: 40 });
    }
    const nb = 3 + L * 2;                   // small blasts: kill 5, double 7 … rampage 13
    for (let i = 0; i < nb; i++) {
      const a = rnd(0, 6.2832), [x, y] = fromTitle(a), v = vmin * rnd(0.7, 1.15);
      B.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(), t0: rnd(0, 0.15 + L * 0.08), fuse: rnd(0.12, 0.45), popped: 0 });
    }
  }
  const rings = death ? 0 : Math.max(0, L - 1);

  let prev = performance.now(), t = 0;
  (function step(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; t += dt;
    g.clearRect(0, 0, W, H);
    const endFade = Math.min(1, Math.max(0, (dur - t) / (dur * 0.15)));   // anything still visible fades at the very end
    g.globalCompositeOperation = 'lighter';
    // flash core on the title
    if (!death && t < 0.35) {
      const k = 1 - t / 0.35, rr = (0.15 + t * 1.2) * Math.min(W, H) * (0.6 + L * 0.12);
      const grd = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
      grd.addColorStop(0, 'rgba(255,255,255,' + 0.55 * k + ')'); grd.addColorStop(0.35, col); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.7 * k; g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, rr, 0, 6.2832); g.fill();
    }
    for (let k = 0; k < rings; k++) {                        // shock-wave rings
      const tt = t - k * 0.12; if (tt < 0 || tt > 0.9) continue;
      g.strokeStyle = col; g.globalAlpha = 1 - tt / 0.9; g.lineWidth = 6 * (1 - tt / 0.9) + 1;
      g.beginPath(); g.arc(cx, cy, tt * R * 1.4, 0, 6.2832); g.stroke();
    }
    // small blasts: a glowing ember flies out, then pops into its own ring of sparks
    for (const b of B) {
      const tt = t - b.t0; if (tt < 0) continue;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (!b.popped && tt >= b.fuse) {
        b.popped = t; const m = 12 + L * 2;
        for (let i = 0; i < m; i++) {
          const a = rnd(0, 6.2832), v = rnd(40, vmin * 0.55);
          P.push({ x: b.x, y: b.y, vx: b.vx + Math.cos(a) * v, vy: b.vy + Math.sin(a) * v, r: rnd(1, 2.4), c: i % 3 ? b.c : '#fff', t0: t, grav: 60 });
        }
      }
      if (!b.popped) {                                       // ember with a short trail
        g.globalAlpha = endFade; g.strokeStyle = b.c; g.lineWidth = 3 + L * 0.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05); g.lineTo(b.x, b.y); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, 2.5 + L * 0.4, 0, 6.2832); g.fill();
      } else {
        const pt = t - b.popped;                             // the pop: a quick ring + glow
        if (pt < 0.35) {
          const k = 1 - pt / 0.35, rr = 6 + pt * (90 + L * 25);
          g.globalAlpha = k * endFade; g.strokeStyle = b.c; g.lineWidth = 3 * k + 1;
          g.beginPath(); g.arc(b.x, b.y, rr, 0, 6.2832); g.stroke();
          g.globalAlpha = 0.5 * k * endFade; g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, rr * 0.35, 0, 6.2832); g.fill();
        }
      }
    }
    // sparks, drawn as short streaks so the speed is visible; dropped once off screen
    g.lineCap = 'round';
    for (const p of P) {
      if (p.dead || t < p.t0) continue;
      const ox = p.x, oy = p.y;
      p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) { p.dead = 1; continue; }
      const a = p.fade ? Math.max(0, 1 - t / p.fade) : 1;
      g.globalAlpha = a * endFade; g.strokeStyle = p.c; g.lineWidth = p.r;
      g.beginPath(); g.moveTo(ox - (p.x - ox) * 1.5, oy - (p.y - oy) * 1.5); g.lineTo(p.x, p.y); g.stroke();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (t < dur) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  })(prev);
}

// ---------- World of Tanks reactions: a shell meets the title ----------
// pen: the shell goes through the word and it shatters; ric: the shell glances off, the word barely cracks;
// nopen: the shell smashes flat on it and drops; hit / block: a shell flies at you (cracked glass / armor flash);
// kill: penetration + explosion; death, win, lose, draw: heavy end-of-life and end-of-battle titles.
const WOT_SMALL = new Set(['w_pen', 'w_ric', 'w_nopen', 'w_hit', 'w_block', 'c_dmg', 'c_hurt', 'c_flash', 'c_burn', 'l_assist']);
const WOT_FX = {
  w_pen:   { dur: 1.8, col: '#ff9a2e', text: ['#fff4dc', '#ff9a2e'], edge: '#3d1800' },
  w_ric:   { dur: 1.5, col: '#ffd76a', text: ['#ffffff', '#93a1b0'], edge: '#151b22' },
  w_nopen: { dur: 1.5, col: '#c9d1d9', text: ['#ffffff', '#7d8792'], edge: '#151b22' },
  w_hit:   { dur: 1.7, col: '#ff3b30', text: ['#ffe4e1', '#ff3b30'], edge: '#3a0000' },
  w_block: { dur: 1.6, col: '#4fa3ff', text: ['#eef6ff', '#4fa3ff'], edge: '#001a3a' },
  w_kill:  { dur: 2.5, col: '#ff6a00', text: ['#fff3b0', '#ff5a00'], edge: '#3a0f00' },
  w_death: { dur: 3.0, col: '#9aa4ae', text: ['#e6edf3', '#5c6670'], edge: '#000000' },
  w_win:   { dur: 3.2, col: '#ffc93c', text: ['#fffbe6', '#ffae00'], edge: '#4a2c00' },
  w_lose:  { dur: 3.0, col: '#d0443a', text: ['#eeeeee', '#8a2b20'], edge: '#000000' },
  w_draw:  { dur: 2.4, col: '#c9d1d9', text: ['#ffffff', '#8b949e'], edge: '#000000' },
  // Counter-Strike 2: the same engine (base = which script to run), bullets instead of shells, plus flash / fire / bomb
  c_kill:   { base: 'w_pen', dur: 1.6, col: '#ffb347', text: ['#ffffff', '#ffb347'], edge: '#2a1600', shellW: 3, shellCol: '#ffe9a8' },
  c_hs:     { base: 'w_pen', dur: 1.9, col: '#ff2a2a', text: ['#ffe4e1', '#ff2a2a'], edge: '#3a0000', shellW: 3, shellCol: '#ffd0c8', cross: true },
  c_multi:  { base: 'w_kill', dur: 2.3, col: '#ff6a00', text: ['#fff3b0', '#ff5a00'], edge: '#3a0f00', shellW: 3.5 },
  c_dmg:    { base: 'w_nopen', dur: 1.2, col: '#ff9a2e', text: ['#ffffff', '#ff9a2e'], edge: '#2a1600', shellW: 3 },
  c_hurt:   { base: 'w_hit', dur: 1.3, col: '#ff3b30', text: ['#ffe4e1', '#ff3b30'], edge: '#3a0000' },
  c_death:  { base: 'w_death', dur: 3.0, col: '#9aa4ae', text: ['#e6edf3', '#5c6670'], edge: '#000000' },
  c_flash:  { base: 'flash', dur: 2.0, col: '#ffffff', text: ['#20242a', '#4a5058'], edge: '#ffffff' },
  c_burn:   { base: 'burn', dur: 2.0, col: '#ff6a00', text: ['#fff1c2', '#ff5a00'], edge: '#3a0f00' },
  c_bomb:   { base: 'bomb', dur: 2.9, col: '#ff2a2a', text: ['#ffe4e1', '#ff2a2a'], edge: '#2a0000' },
  c_defuse: { base: 'defuse', dur: 2.4, col: '#3fd0ff', text: ['#e6faff', '#3fd0ff'], edge: '#00243a' },
  c_boom:   { base: 'boom', dur: 3.0, col: '#ff6a00', text: ['#fff3b0', '#ff5a00'], edge: '#3a0f00' },
  c_rwin:   { base: 'w_win', dur: 2.0, col: '#56d364', text: ['#eaffea', '#2ea043'], edge: '#002a0a' },
  c_rlose:  { base: 'w_lose', dur: 2.2, col: '#d0443a', text: ['#eeeeee', '#8a2b20'], edge: '#000000' },
  c_mvp:    { base: 'w_win', dur: 2.6, col: '#ffc93c', text: ['#fffbe6', '#ffae00'], edge: '#4a2c00' },
  c_win:    { base: 'w_win', dur: 3.2, col: '#ffc93c', text: ['#fffbe6', '#ffae00'], edge: '#4a2c00' },
  c_lose:   { base: 'w_lose', dur: 3.0, col: '#d0443a', text: ['#eeeeee', '#8a2b20'], edge: '#000000' },
  c_draw:   { base: 'w_draw', dur: 2.4, col: '#c9d1d9', text: ['#ffffff', '#8b949e'], edge: '#000000' },
  // League of Legends: hextech teal bolts and gold titles
  l_kill:     { base: 'w_pen', dur: 1.7, col: '#0ac8b9', text: ['#f0e6d2', '#c8aa6e'], edge: '#010a13', shellW: 3.5, shellCol: '#7df9ff' },
  l_first:    { base: 'w_kill', dur: 2.4, col: '#ff2a2a', text: ['#ffe4e1', '#ff2a2a'], edge: '#2a0000', shellW: 4, shellCol: '#ffd0c8' },
  l_multi:    { base: 'w_kill', dur: 2.3, col: '#c8aa6e', text: ['#f0e6d2', '#c8aa6e'], edge: '#1e2328', shellW: 4, shellCol: '#7df9ff' },
  l_streak:   { base: 'w_kill', dur: 2.3, col: '#a24dff', text: ['#f3e8ff', '#a24dff'], edge: '#14002a', shellW: 4, shellCol: '#e0c8ff' },
  l_assist:   { base: 'w_nopen', dur: 1.2, col: '#0ac8b9', text: ['#ffffff', '#0ac8b9'], edge: '#010a13', shellW: 3 },
  l_death:    { base: 'w_death', dur: 3.0, col: '#9aa4ae', text: ['#e6edf3', '#5c6670'], edge: '#000000' },
  l_ace:      { base: 'w_win', dur: 2.6, col: '#c8aa6e', text: ['#f0e6d2', '#c8aa6e'], edge: '#1e2328' },
  l_obj:      { base: 'w_pen', dur: 2.0, col: '#ff8a3d', text: ['#fff1e0', '#ff8a3d'], edge: '#2a1000', shellW: 4, shellCol: '#ffd27a' },
  l_baron:    { base: 'w_win', dur: 3.0, col: '#a24dff', text: ['#f3e8ff', '#a24dff'], edge: '#14002a' },
  l_objlost:  { base: 'w_nopen', dur: 1.5, col: '#9aa4ae', text: ['#ffffff', '#7d8792'], edge: '#151b22' },
  l_tower:    { base: 'w_pen', dur: 1.5, col: '#0ac8b9', text: ['#f0e6d2', '#0ac8b9'], edge: '#010a13', shellW: 3, shellCol: '#7df9ff' },
  l_towerlost:{ base: 'w_hit', dur: 1.4, col: '#d0443a', text: ['#eeeeee', '#d0443a'], edge: '#000000' },
  l_win:      { base: 'w_win', dur: 3.2, col: '#c8aa6e', text: ['#f0e6d2', '#c8aa6e'], edge: '#1e2328' },
  l_lose:     { base: 'w_lose', dur: 3.0, col: '#d0443a', text: ['#eeeeee', '#8a2b20'], edge: '#000000' },
};
const KILL_COL = { 1: ['#fff3b0', '#ff5a00'], 2: ['#e0f0ff', '#58a6ff'], 3: ['#f3e8ff', '#a371f7'],
                   4: ['#ffe8e6', '#ff2a2a'], 5: ['#fff3b0', '#ffb000'] };

const wr = (a, b) => a + Math.random() * (b - a);
const wpick = a => a[Math.floor(Math.random() * a.length)];

// the title as a bitmap (glow, dark edge, metal gradient), so it can be cracked and broken into pieces
function wTitle(str, W, H, spec, cols) {
  const fam = '"Segoe UI Black", "Arial Black", system-ui, Roboto, sans-serif';
  const m = document.createElement('canvas').getContext('2d');
  m.font = `900 100px ${fam}`;
  const k = m.measureText(str).width / 100 || 1;
  const sz = Math.round(Math.min(H * 0.21, (W * 0.84) / k));
  const font = `900 ${sz}px ${fam}`;
  m.font = font;
  const tw = Math.ceil(m.measureText(str).width), th = Math.ceil(sz * 1.0), pad = Math.ceil(sz * 0.3);
  const cv = document.createElement('canvas'); cv.width = tw + pad * 2; cv.height = th + pad * 2;
  const g = cv.getContext('2d'); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const x = cv.width / 2, y = cv.height / 2 + sz * 0.04;
  const c = cols || spec.text;
  g.lineJoin = 'round';
  g.shadowColor = spec.col; g.shadowBlur = sz * 0.22;
  g.lineWidth = Math.max(3, sz * 0.09); g.strokeStyle = spec.edge; g.strokeText(str, x, y);
  g.shadowBlur = 0;
  const gr = g.createLinearGradient(0, y - th / 2, 0, y + th / 2);
  gr.addColorStop(0, c[0]); gr.addColorStop(0.48, c[0]); gr.addColorStop(0.52, c[1]); gr.addColorStop(1, c[1]);
  g.fillStyle = gr; g.fillText(str, x, y);
  // a scratched-metal look: a few thin darker lines across the letters
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.18; g.strokeStyle = '#000'; g.lineWidth = 1;
  for (let i = 0; i < 14; i++) { const yy = wr(0, cv.height); g.beginPath(); g.moveTo(0, yy); g.lineTo(cv.width, yy + wr(-8, 8)); g.stroke(); }
  return { cv, w: cv.width, h: cv.height, tw, th, sz, pad };
}

// break the bitmap into triangles (a jittered grid, each cell split along a random diagonal)
function wShards(T, nx, ny) {
  const V = [];
  for (let j = 0; j <= ny; j++) {
    V.push([]);
    for (let i = 0; i <= nx; i++) {
      const edgeX = i === 0 || i === nx, edgeY = j === 0 || j === ny;
      V[j].push([i * T.w / nx + (edgeX ? 0 : wr(-0.35, 0.35) * T.w / nx), j * T.h / ny + (edgeY ? 0 : wr(-0.35, 0.35) * T.h / ny)]);
    }
  }
  const S = [];
  const add = pts => {
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    S.push({ p: pts.map(q => [q[0] - cx, q[1] - cy]), cx, cy, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, grav: 0, t0: 0, alpha: 1 });
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = V[j][i], b = V[j][i + 1], c = V[j + 1][i + 1], d = V[j + 1][i];
    if (Math.random() < 0.5) { add([a, b, c]); add([a, c, d]); } else { add([a, b, d]); add([b, c, d]); }
  }
  return S;
}

// crack lines from a point (in bitmap coordinates): a few jagged branches, some forking
function wCracks(px, py, n, len, spread) {
  const L = [];
  for (let i = 0; i < n; i++) {
    let a = (i / n) * 6.2832 + wr(-0.4, 0.4), x = px, y = py;
    const pts = [[x, y]], steps = 5 + Math.floor(Math.random() * 4), seg = len * wr(0.5, 1.1) / steps;
    for (let s = 0; s < steps; s++) {
      a += wr(-spread, spread); x += Math.cos(a) * seg; y += Math.sin(a) * seg; pts.push([x, y]);
      if (s > 1 && Math.random() < 0.18) {          // a short fork
        let fa = a + wr(0.5, 1.0) * (Math.random() < 0.5 ? -1 : 1), fx = x, fy = y; const fp = [[fx, fy]];
        for (let f = 0; f < 3; f++) { fa += wr(-0.3, 0.3); fx += Math.cos(fa) * seg * 0.7; fy += Math.sin(fa) * seg * 0.7; fp.push([fx, fy]); }
        L.push({ pts: fp, start: (s + 1) / steps });
      }
    }
    L.push({ pts, start: 0 });
  }
  return L;
}

function wPartial(g, pts, k) {            // draw the first k (0..1) of a polyline
  const n = pts.length - 1, upto = k * n;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= n; i++) {
    if (i <= upto) g.lineTo(pts[i][0], pts[i][1]);
    else { const f = upto - (i - 1); if (f > 0) g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f); break; }
  }
  g.stroke();
}

// glass cracks across the whole screen (for "they hit you" / "you died")
function wGlass(ix, iy, W, H, big) {
  const R = Math.hypot(W, H), rays = big ? 16 : 11, out = [];
  const ang = [];
  for (let i = 0; i < rays; i++) ang.push((i / rays) * 6.2832 + wr(-0.18, 0.18));
  const rayPts = ang.map(a => {
    const pts = [[ix, iy]]; let r = 0, aa = a;
    const maxR = R * (big ? wr(0.6, 1.1) : wr(0.25, 0.55));
    while (r < maxR) { r += wr(18, 55); aa += wr(-0.12, 0.12); pts.push([ix + Math.cos(aa) * r, iy + Math.sin(aa) * r]); }
    return pts;
  });
  rayPts.forEach(p => out.push({ pts: p, start: 0 }));
  // web rings between neighbouring rays
  const rings = big ? [0.06, 0.13, 0.24] : [0.05, 0.11];
  for (const rk of rings) {
    for (let i = 0; i < rays; i++) {
      if (Math.random() < 0.25) continue;
      const A = rayPts[i], B = rayPts[(i + 1) % rays];
      const ia = Math.min(A.length - 1, Math.max(1, Math.round(A.length * rk * 3))), ib = Math.min(B.length - 1, Math.max(1, Math.round(B.length * rk * 3)));
      const a = A[ia], b = B[ib];
      const mx = (a[0] + b[0]) / 2 + wr(-8, 8), my = (a[1] + b[1]) / 2 + wr(-8, 8);
      out.push({ pts: [a, [mx, my], b], start: rk * 2 });
    }
  }
  return out;
}

function wShell(g, x, y, ang, len, col, w) {   // tracer + glowing head
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const gr = g.createLinearGradient(x - dx * len, y - dy * len, x, y);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, col); gr.addColorStop(1, '#ffffff');
  g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - dx * len, y - dy * len); g.lineTo(x, y); g.stroke();
  g.save(); g.translate(x, y); g.rotate(ang);
  g.shadowColor = col; g.shadowBlur = w * 4; g.fillStyle = '#fff';
  g.beginPath(); g.ellipse(0, 0, w * 2.2, w * 0.95, 0, 0, 6.2832); g.fill();
  g.restore();
}

function playWot(e, done) {
  const spec = WOT_FX[e.kind] || WOT_FX.w_pen, kind = spec.base || e.kind, L = e.level || 1;
  const c = $('wfx'), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr; c.style.display = 'block';
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const title = fxTitle(e), sub = fxSub(e);
  const dur = spec.dur + (kind === 'w_kill' ? L * 0.25 : kind === 'flash' ? (L - 1) * 0.6 : 0);
  const T = wTitle(title, W, H, spec, kind === 'w_kill' ? KILL_COL[Math.min(5, L)] : null);
  const cx = W / 2, cy = H / 2 - (sub ? H * 0.04 : 0);
  const ox = cx - T.w / 2, oy = cy - T.h / 2;           // title bitmap top-left on screen
  const work = document.createElement('canvas'); work.width = T.w; work.height = T.h;
  const wg = work.getContext('2d');
  const P = [];                                          // particles: sparks, smoke, chunks, glass, embers
  let shards = null, cracks = null, crackT = 0, crackW = 2, glass = null, glassT = 0, glassPt = null;
  let shake = { t: -1, amp: 0, len: 0.3 };
  const flashes = [];                                    // {t, x, y, r, col, len}
  const rings = [];                                      // {t, x, y, col, speed, len, w}
  const st = { tx: 0, ty: 0, rot: 0, scale: 1, alpha: 1, shown: true };
  const col = kind === 'w_kill' ? KILL_COL[Math.min(5, L)][1] : spec.col;

  const sparks = (x, y, ang, spread, n, v0, v1, cols, grav = 300, life = 0.6, w = 2) => {
    for (let i = 0; i < n; i++) {
      const a = ang + wr(-spread, spread), v = wr(v0, v1);
      P.push({ k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: wpick(cols), life: wr(life * 0.5, life), age: 0, grav, w: wr(1, w) });
    }
  };
  const smoke = (x, y, n, r0, spread, cols = ['#2b2f35', '#3a3f46', '#1c1f24']) => {
    for (let i = 0; i < n; i++) {
      const a = wr(0, 6.2832), v = wr(20, spread);
      P.push({ k: 'm', x: x + Math.cos(a) * r0 * 0.6, y: y + Math.sin(a) * r0 * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: wpick(cols), life: wr(0.9, 1.7), age: -wr(0.12, 0.35), r: wr(r0 * 0.5, r0) });
    }
  };
  const chunks = (x, y, n, v0, v1, cols) => {
    for (let i = 0; i < n; i++) {
      const a = wr(0, 6.2832), v = wr(v0, v1);
      P.push({ k: 'c', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - wr(0, 200), c: wpick(cols), life: wr(0.8, 1.5), age: 0, grav: 900,
               r: wr(3, 8), a: wr(0, 6), va: wr(-14, 14) });
    }
  };
  const doShake = (t, amp, len) => { shake = { t, amp, len }; };
  const bodyShake = big => { document.body.classList.remove('fx-shake', 'fx-shake2'); void document.body.offsetWidth; document.body.classList.add(big ? 'fx-shake2' : 'fx-shake'); };
  const toScreen = (bx, by) => [ox + bx, oy + by];
  const breakTitle = (nx, ny, fn) => {
    // draw the current (maybe cracked) title into the pieces, then let fn give each piece its motion
    shards = wShards(T, nx, ny); shards.img = document.createElement('canvas');
    shards.img.width = T.w; shards.img.height = T.h; shards.img.getContext('2d').drawImage(work, 0, 0);
    for (const s of shards) fn(s, ox + s.cx, oy + s.cy);
  };

  // the per-effect script: what happens when (t in seconds)
  const ev = [];                                          // [time, fn] one-shot events
  const at = (t, fn) => ev.push({ t, fn, done: false });
  let shell = null;                                       // {x0,y0,ang,v,t0,tHit,after:{ang,v}|null|'stop'}
  let slam = { t: 0, from: 2.3, len: 0.16 }, dropIn = null;
  let subT = 0.05;
  let collapse = null;

  if (kind === 'w_pen' || kind === 'w_kill') {
    const tHit = kind === 'w_pen' ? 0.42 : 0.6;
    const ang = -0.5 + wr(-0.08, 0.08), ix = cx + T.tw * 0.14, iy = cy + T.th * 0.05;
    const D = Math.hypot(W, H) * 0.75, v = D / (tHit - 0.12);
    shell = { ix, iy, ang, v, t0: 0.12, tHit, after: { ang, v: v * 0.9 }, col: spec.shellCol || (kind === 'w_kill' ? '#ffd27a' : '#ffb347'), w: spec.shellW || 5 };
    if (spec.cross) st.cross = { x: ix, y: iy, t1: tHit };
    subT = tHit + 0.05;
    at(tHit, t => {
      flashes.push({ t, x: ix, y: iy, r: Math.min(W, H) * 0.35, col: '#fff1c2', len: 0.22 });
      flashes.push({ t, x: ix, y: iy, r: Math.min(W, H) * 0.12, col: '#ff7a00', len: 0.7, hole: true });
      sparks(ix, iy, ang, 0.35, 70, 500, 1500, ['#fff', '#ffe08a', '#ffb347', '#ff7a00'], 250, 0.7, 3);
      sparks(ix, iy, ang + Math.PI, 0.7, 25, 150, 600, ['#ffe08a', '#ff7a00'], 400, 0.5, 2);
      if (spec.cross) {                                                 // headshot: a red burst
        sparks(ix, iy, ang, 1.0, 70, 150, 900, ['#ff2a2a', '#b00000', '#ff6b5e', '#ffffff'], 800, 0.9, 4);
        flashes.push({ t, x: W / 2, y: H / 2, r: Math.hypot(W, H) * 0.6, col: '#ff1a1a', len: 0.6, vignette: true });
      }
      doShake(t, kind === 'w_kill' ? 12 : 10, 0.3);
      const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
      if (kind === 'w_pen') {
        // the word is torn apart along the shell's path: near pieces are blown out fast, far ones drift
        breakTitle(11, 4, (s, sx, sy) => {
          const rx = sx - ix, ry = sy - iy, perp = rx * nx + ry * ny, dist = Math.abs(perp);
          const kk = Math.exp(-dist / (T.th * 0.55));
          const side = perp >= 0 ? 1 : -1;
          s.vx = dx * (v * 0.22 * kk + 15) + nx * side * (420 * kk + 20) + wr(-25, 25);
          s.vy = dy * (v * 0.22 * kk + 15) + ny * side * (420 * kk + 20) + wr(-25, 25);
          s.va = wr(-1, 1) * (9 * kk + 0.8); s.grav = 300; s.t0 = t; s.glow = kk > 0.6 ? 1 : 0;
        });
      }
    });
    if (kind === 'w_kill') {
      const tB = tHit + 0.1;
      at(tB, t => {
        const R = Math.min(W, H);
        flashes.push({ t, x: cx, y: cy, r: R * (0.55 + L * 0.06), col: '#ffffff', len: 0.18 });
        flashes.push({ t, x: cx, y: cy, r: R * (0.45 + L * 0.07), col: '#ff8a00', len: 0.75, fire: true });
        for (let k = 0; k < 1 + Math.min(4, L); k++) rings.push({ t: t + k * 0.1, x: cx, y: cy, col: k ? col : '#ffd27a', speed: Math.hypot(W, H) * 1.3, len: 0.7, w: 10 - k });
        sparks(cx, cy, 0, Math.PI, 130 + L * 40, 300, 1600, ['#fff', '#ffe08a', '#ffb347', '#ff5a00', col], 500, 1.0, 3.5);
        chunks(cx, cy, 18 + L * 8, 250, 900, ['#2a2d31', '#3d4248', '#5a3a20', '#1a1a1a']);
        smoke(cx, cy, 12 + L * 3, R * 0.16, 160);
        doShake(t, 16 + L * 4, 0.7); bodyShake(L >= 3);
        breakTitle(13, 5, (s, sx, sy) => {
          const rx = sx - ix, ry = sy - iy, d = Math.hypot(rx, ry) || 1;
          const v2 = wr(500, 1300) * (1 + L * 0.12);
          s.vx = rx / d * v2 + wr(-80, 80); s.vy = ry / d * v2 - wr(100, 350);
          s.va = wr(-16, 16); s.grav = 1100; s.t0 = t; s.glow = 1;
        });
      });
    }
  } else if (kind === 'w_ric' || kind === 'w_nopen') {
    const tHit = 0.38, ric = kind === 'w_ric';
    const ang = ric ? 0.16 + wr(-0.05, 0.05) : Math.PI + 0.22;          // ricochet: from the left; no pen: from the upper right
    const bx = T.pad + T.tw * (ric ? 0.6 : 0.5), by = T.pad + T.th * (ric ? 0.36 : 0.45);
    const [ix, iy] = toScreen(bx, by);
    const D = Math.hypot(W, H) * 0.7, v = D / (tHit - 0.1);
    shell = { ix, iy, ang, v, t0: 0.1, tHit, after: ric ? { ang: -0.72 + wr(-0.1, 0.1), v: v * 0.55, wobble: 1 } : 'stop', col: '#ffe9a8', w: spec.shellW || 4.5 };
    subT = tHit;
    at(tHit, t => {
      flashes.push({ t, x: ix, y: iy, r: Math.min(W, H) * 0.16, col: '#ffffff', len: 0.18 });
      if (ric) {
        sparks(ix, iy, -0.72, 0.45, 45, 350, 1100, ['#fff', '#ffe08a', '#ffd76a'], 500, 0.55, 2.5);
        sparks(ix, iy, Math.PI * 0.5 + 0.3, 0.5, 12, 80, 300, ['#ffe08a', '#c9d1d9'], 600, 0.5, 2);
        cracks = wCracks(bx, by, 5, T.th * 0.5, 0.45); crackW = 2.6;              // barely: thin and short
        doShake(t, 6, 0.25);
        st.kick = { t, x: Math.cos(ang) * 10, y: Math.sin(ang) * 10 + 4, rot: 0.025 };
      } else {
        sparks(ix, iy, ang + Math.PI, 1.0, 55, 200, 900, ['#fff', '#ffe08a', '#ffb347', '#c9d1d9'], 500, 0.55, 2.5);
        cracks = wCracks(bx, by, 8, T.th * 0.5, 0.3); crackW = 3.4;               // a dent with short radial cracks
        cracks.crater = { x: bx, y: by, r: T.th * 0.13 };
        doShake(t, 9, 0.3);
        st.kick = { t, x: Math.cos(ang) * 14, y: Math.sin(ang) * 14, rot: -0.02 };
        // the flattened shell: glows, cools down and falls off
        P.push({ k: 'f', x: ix, y: iy, vx: -60, vy: -120, grav: 1400, a: 0, va: 7, life: 1.2, age: 0, r: T.th * 0.09 });
      }
    });
  } else if (kind === 'w_hit' || kind === 'w_block' || kind === 'w_death') {
    const tHit = kind === 'w_death' ? 0.14 : 0.22;
    const ix = cx + wr(-0.22, 0.22) * W, iy = H / 2 + wr(-0.2, 0.15) * H;
    shell = { incoming: true, ix, iy, t0: 0, tHit, col: kind === 'w_block' ? '#bfe0ff' : '#ffd0c8' };
    slam = { t: tHit + 0.02, from: kind === 'w_death' ? 2.8 : 2.0, len: 0.16 };
    subT = tHit + 0.1;
    at(tHit, t => {
      if (kind === 'w_block') {
        flashes.push({ t, x: ix, y: iy, r: Math.min(W, H) * 0.45, col: '#4fa3ff', len: 0.5, shield: true });
        rings.push({ t, x: ix, y: iy, col: '#9fd0ff', speed: Math.hypot(W, H) * 0.9, len: 0.6, w: 6 });
        const away = wr(0, 6.2832);
        P.push({ k: 'b', x: ix, y: iy, vx: Math.cos(away) * 1500, vy: Math.sin(away) * 1500, life: 0.6, age: 0 });
        sparks(ix, iy, away, 0.6, 50, 300, 1100, ['#fff', '#bfe0ff', '#4fa3ff'], 300, 0.5, 2.5);
        doShake(t, 8, 0.3);
      } else {
        glass = wGlass(ix, iy, W, H, kind === 'w_death'); glassT = t; glassPt = [ix, iy];
        flashes.push({ t, x: ix, y: iy, r: Math.min(W, H) * 0.25, col: '#ffffff', len: 0.15 });
        flashes.push({ t, x: W / 2, y: H / 2, r: Math.hypot(W, H) * 0.6, col: '#ff1a1a', len: 0.8, vignette: true });
        sparks(ix, iy, 0, Math.PI, 40, 100, 700, ['#ffffff', '#ffd0c8', '#ff6b5e'], 700, 0.6, 2.5);
        for (let i = 0; i < 22; i++) P.push({ k: 'g', x: ix + wr(-30, 30), y: iy + wr(-30, 30), vx: wr(-160, 160), vy: wr(-200, 50), grav: 1300,
                                              life: wr(0.7, 1.3), age: 0, r: wr(4, 11), a: wr(0, 6), va: wr(-10, 10) });
        doShake(t, kind === 'w_death' ? 24 : 18, kind === 'w_death' ? 0.7 : 0.45); bodyShake(kind === 'w_death');
      }
    });
    if (kind === 'w_death') {
      at(1.35, t => {                                  // the title gives way and falls apart
        breakTitle(12, 5, (s, sx, sy) => {
          s.t0 = t + (sy - oy) / T.h * 0.15 + wr(0, 0.35); s.vx = wr(-90, 90); s.vy = wr(-60, 40); s.va = wr(-5, 5); s.grav = 1500;
        });
        collapse = true;
        for (let i = 0; i < 40; i++) P.push({ k: 'a', x: cx + wr(-T.tw / 2, T.tw / 2), y: cy + wr(-T.th / 3, T.th / 3), vx: wr(-20, 20), vy: wr(-90, -30),
                                              life: wr(1.0, 1.7), age: -wr(0, 0.6), r: wr(1, 2.5) });
      });
    }
  } else if (kind === 'w_win') {
    slam = { t: 0, from: 3.2, len: 0.22 };
    subT = 0.3;
    at(0.22, t => {
      doShake(t, 18, 0.55); bodyShake(true);
      rings.push({ t, x: cx, y: cy, col: '#ffe08a', speed: Math.hypot(W, H) * 1.1, len: 0.8, w: 9 });
      rings.push({ t: t + 0.12, x: cx, y: cy, col: '#ffae00', speed: Math.hypot(W, H) * 0.9, len: 0.8, w: 5 });
      flashes.push({ t, x: cx, y: cy, r: Math.min(W, H) * 0.6, col: '#fff1c2', len: 0.3 });
      const by = cy + T.th * 0.45;
      sparks(cx - T.tw * 0.45, by, Math.PI, 0.25, 30, 300, 900, ['#ffe08a', '#c9a34a', '#fff'], 200, 0.6, 2.5);
      sparks(cx + T.tw * 0.45, by, 0, 0.25, 30, 300, 900, ['#ffe08a', '#c9a34a', '#fff'], 200, 0.6, 2.5);
      smoke(cx - T.tw * 0.4, by, 6, T.th * 0.4, 120, ['#5a4a2a', '#3a3020']); smoke(cx + T.tw * 0.4, by, 6, T.th * 0.4, 120, ['#5a4a2a', '#3a3020']);
      st.embers = t;
    });
    st.sheen = [0.55, 1.7];
  } else if (kind === 'w_lose' || kind === 'w_draw') {
    slam = null; dropIn = { t: 0, len: 0.34 };
    subT = 0.45;
    at(0.34, t => {
      doShake(t, kind === 'w_lose' ? 16 : 10, 0.5); bodyShake(kind === 'w_lose');
      const by = cy + T.th * 0.45;
      smoke(cx - T.tw * 0.35, by, 8, T.th * 0.45, 140, ['#3a3a3a', '#2a2a2a', '#4a4440']);
      smoke(cx + T.tw * 0.35, by, 8, T.th * 0.45, 140, ['#3a3a3a', '#2a2a2a', '#4a4440']);
      sparks(cx, by, -Math.PI / 2, 1.3, 30, 100, 400, ['#8b949e', '#5c6670'], 900, 0.7, 3);
      cracks = []; crackW = kind === 'w_lose' ? 3 : 2;
      const n = kind === 'w_lose' ? 3 : 1;
      for (let i = 0; i < n; i++) cracks.push(...wCracks(T.pad + T.tw * wr(0.15, 0.85), T.pad + T.th * wr(0.2, 0.8), 5, T.th * 0.9, 0.35));
    });
    if (kind === 'w_lose') {
      at(1.5, t => {
        breakTitle(12, 5, (s, sx, sy) => {
          s.t0 = t + wr(0, 0.6) + (1 - (sy - oy) / T.h) * 0.25; s.vx = wr(-70, 70); s.vy = wr(-40, 30); s.va = wr(-4, 4); s.grav = 1400;
        });
        collapse = true;
        smoke(cx, cy + T.th * 0.5, 10, T.th * 0.5, 160, ['#3a3a3a', '#2a2a2a', '#4a4440']);
      });
    }
  } else if (kind === 'flash') {
    // flashbang: the screen goes white, the title shows through dark, then the white slowly fades
    slam = { t: 0.04, from: 1.3, len: 0.2 }; subT = 0.3;
    st.white = { hold: 0.55 + (L - 1) * 0.6, fade: 0.9 };
    at(0.04, t => { doShake(t, 7, 0.35); });
  } else if (kind === 'burn') {
    // standing in a molotov: flames climb from the bottom edge, orange glow around the screen
    slam = { t: 0, from: 1.8, len: 0.16 }; subT = 0.2;
    st.fire = true;
    flashes.push({ t: 0, x: W / 2, y: H / 2, r: Math.hypot(W, H) * 0.6, col: '#ff5a00', len: dur, vignette: true });
    at(0.16, t => { doShake(t, 7, 0.4); sparks(cx, cy + T.th * 0.4, -Math.PI / 2, 0.8, 40, 200, 600, ['#ffe08a', '#ffb000', '#ff5a00'], -100, 0.8, 3); });
  } else if (kind === 'bomb') {
    // C4 planted: the title slams down, a red light blinks with every beep
    slam = { t: 0, from: 2.4, len: 0.16 }; subT = 0.25;
    at(0.16, t => { doShake(t, 12, 0.35); flashes.push({ t, x: cx, y: cy, r: Math.min(W, H) * 0.5, col: '#ffd0c8', len: 0.2 }); });
    for (let i = 0; i < 6; i++) at(0.35 + i * 0.42, t => {
      st.led = t;
      flashes.push({ t, x: W / 2, y: H / 2, r: Math.hypot(W, H) * 0.6, col: '#ff1a1a', len: 0.3, vignette: true });
      rings.push({ t, x: cx, y: cy - T.th * 0.85, col: '#ff3b30', speed: Math.hypot(W, H) * 0.7, len: 0.45, w: 4 });
    });
  } else if (kind === 'defuse') {
    // bomb defused: a cold blue pulse, the red light turns off
    slam = { t: 0, from: 2.2, len: 0.16 }; subT = 0.25;
    st.led = -1; st.ledOff = 0.16;
    at(0.16, t => {
      doShake(t, 9, 0.3);
      rings.push({ t, x: cx, y: cy, col: '#9fe6ff', speed: Math.hypot(W, H) * 1.0, len: 0.7, w: 7 });
      rings.push({ t: t + 0.12, x: cx, y: cy, col: '#3fd0ff', speed: Math.hypot(W, H) * 0.8, len: 0.7, w: 4 });
      flashes.push({ t, x: cx, y: cy, r: Math.min(W, H) * 0.6, col: '#bff0ff', len: 0.3 });
      sparks(cx - T.tw * 0.45, cy, Math.PI, 0.3, 30, 300, 900, ['#ffffff', '#9fe6ff', '#3fd0ff'], 200, 0.6, 2.5);
      sparks(cx + T.tw * 0.45, cy, 0, 0.3, 30, 300, 900, ['#ffffff', '#9fe6ff', '#3fd0ff'], 200, 0.6, 2.5);
    });
    st.sheen = [0.55];
  } else if (kind === 'boom') {
    // the bomb went off: beeps get faster, then everything blows apart
    slam = { t: 0, from: 1.6, len: 0.12 }; subT = 0.3;
    [0.0, 0.2, 0.36, 0.48, 0.57, 0.64, 0.69].forEach(b => at(b, t => {
      st.led = t; flashes.push({ t, x: W / 2, y: H / 2, r: Math.hypot(W, H) * 0.6, col: '#ff1a1a', len: 0.12, vignette: true });
    }));
    at(0.76, t => {
      const R = Math.min(W, H);
      flashes.push({ t, x: cx, y: cy, r: Math.hypot(W, H), col: '#ffffff', len: 0.25 });
      flashes.push({ t, x: cx, y: cy, r: R * 0.9, col: '#ff8a00', len: 0.9, fire: true });
      for (let k = 0; k < 5; k++) rings.push({ t: t + k * 0.09, x: cx, y: cy, col: k ? '#ff8a00' : '#ffe08a', speed: Math.hypot(W, H) * 1.4, len: 0.7, w: 12 - k * 2 });
      sparks(cx, cy, 0, Math.PI, 260, 300, 1800, ['#fff', '#ffe08a', '#ffb347', '#ff5a00'], 500, 1.1, 4);
      chunks(cx, cy, 50, 300, 1000, ['#2a2d31', '#3d4248', '#5a3a20', '#1a1a1a']);
      smoke(cx, cy, 30, R * 0.2, 200);
      doShake(t, 32, 0.9); bodyShake(true);
      breakTitle(14, 5, (s, sx, sy) => {
        const rx = sx - cx, ry = sy - cy, d = Math.hypot(rx, ry) || 1, v2 = wr(700, 1600);
        s.vx = rx / d * v2 + wr(-80, 80); s.vy = ry / d * v2 - wr(100, 350); s.va = wr(-18, 18); s.grav = 1100; s.t0 = t; s.glow = 1;
      });
      st.led = null;
    });
  }

  let prev = performance.now(), t = 0, emberAcc = 0;
  (function step(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; t += dt;
    for (const x of ev) if (!x.done && t >= x.t) { x.done = true; x.fn(x.t); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const endK = Math.min(1, Math.max(0, (dur - t) / 0.35));            // everything fades over the last 0.35 s

    // dim the dashboard behind (darker and greyer when you die)
    // (not for Counter-Strike and World of Tanks: those play on the dashboard itself)
    if (!/^[wc]_/.test(e.kind)) { const dimMax = kind === 'w_death' ? 0.78 : WOT_SMALL.has(e.kind) ? 0.5 : 0.66; g.globalAlpha = dimMax * Math.min(1, t / 0.12) * endK; g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); }
    if (st.white) {                                                      // flashbang whiteout
      const wk = t < st.white.hold ? 1 : Math.max(0, 1 - (t - st.white.hold) / st.white.fade);
      g.globalAlpha = Math.min(1, t / 0.05) * wk * wk * endK; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    }
    g.globalAlpha = 1;

    // camera shake
    let sx = 0, sy = 0;
    if (shake.t >= 0 && t >= shake.t && t < shake.t + shake.len) {
      const k = 1 - (t - shake.t) / shake.len, a = shake.amp * k * k;
      sx = wr(-a, a); sy = wr(-a, a);
    }
    g.translate(sx, sy);

    // smoke behind everything else
    for (const p of P) {
      if (p.k !== 'm') continue;
      p.age += dt; if (p.age < 0 || p.age > p.life) continue;
      const k = 1 - p.age / p.life, r = p.r * (1 + p.age * 1.4);
      p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx * dt; p.y += p.vy * dt;
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gr.addColorStop(0, p.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.5 * k * Math.min(1, p.age * 6) * endK; g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;

    // the title bitmap for this frame: the clean title, then cracks cut into it
    wg.clearRect(0, 0, T.w, T.h); wg.globalCompositeOperation = 'source-over'; wg.globalAlpha = 1; wg.drawImage(T.cv, 0, 0);
    if (st.sheen) for (const s0 of st.sheen) {                           // a bright band sweeps over the gold letters
      const k = (t - s0) / 0.6;
      if (k > 0 && k < 1) {
        const x = -T.w * 0.3 + k * T.w * 1.6;
        const gr = wg.createLinearGradient(x - T.h * 0.6, 0, x + T.h * 0.6, T.h);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        wg.globalCompositeOperation = 'source-atop'; wg.fillStyle = gr; wg.fillRect(0, 0, T.w, T.h); wg.globalCompositeOperation = 'source-over';
      }
    }
    if (cracks) {
      if (!crackT) crackT = t;
      const k = Math.min(1, (t - crackT) / 0.18);
      wg.lineCap = 'round'; wg.lineJoin = 'round';
      wg.globalCompositeOperation = 'destination-out'; wg.lineWidth = crackW;
      for (const cr of cracks) if (k > cr.start) wPartial(wg, cr.pts, Math.min(1, (k - cr.start) / (1 - cr.start || 1)));
      if (cracks.crater) { wg.beginPath(); wg.arc(cracks.crater.x, cracks.crater.y, cracks.crater.r * k, 0, 6.2832); wg.fill(); }
      wg.globalCompositeOperation = 'source-atop'; wg.lineWidth = Math.max(1, crackW * 0.5); wg.strokeStyle = 'rgba(255,255,255,.55)';
      wg.save(); wg.translate(1, 1);
      for (const cr of cracks) if (k > cr.start) wPartial(wg, cr.pts, Math.min(1, (k - cr.start) / (1 - cr.start || 1)));
      wg.restore();
      if (cracks.crater) {                                               // a hot dent that cools
        const hk = Math.max(0, 1 - (t - crackT) / 0.6);
        const gr = wg.createRadialGradient(cracks.crater.x, cracks.crater.y, 0, cracks.crater.x, cracks.crater.y, cracks.crater.r * 2.4);
        gr.addColorStop(0, `rgba(255,170,60,${0.9 * hk})`); gr.addColorStop(1, 'rgba(255,120,0,0)');
        wg.fillStyle = gr; wg.fillRect(0, 0, T.w, T.h);
      }
      wg.globalCompositeOperation = 'source-over';
    }

    // the title: slam in / drop in, small kick when hit, then either whole or in pieces
    let sc = 1, ty = 0, alpha = 1;
    if (slam) {
      const k = (t - slam.t) / slam.len;
      if (k < 0) alpha = 0;
      else if (k < 1) { sc = slam.from + (0.93 - slam.from) * (1 - Math.pow(1 - k, 3)); alpha = Math.min(1, k * 2.2); }
      else if (k < 1.7) sc = 0.93 + 0.07 * ((k - 1) / 0.7);
    }
    if (dropIn) {
      const k = Math.min(1, (t - dropIn.t) / dropIn.len);
      ty = -(cy + T.h) * (1 - k * k);
    }
    let kx = 0, ky = 0, kr = 0;
    if (st.kick && t >= st.kick.t) {
      const k = Math.max(0, 1 - (t - st.kick.t) / 0.35), osc = Math.cos((t - st.kick.t) * 40) * k * k;
      kx = st.kick.x * osc; ky = st.kick.y * osc; kr = st.kick.rot * osc;
    }
    if (kind === 'w_win' && t > 0.4) sc *= 1 + 0.015 * Math.sin(t * 6);
    g.globalAlpha = alpha * endK;
    if (!shards || t < (collapse ? 0 : 0)) {
      g.save(); g.translate(cx + kx, cy + ty + ky); g.rotate(kr); g.scale(sc, sc);
      g.drawImage(work, -T.w / 2, -T.h / 2); g.restore();
    }
    if (shards) {
      for (const s of shards) {
        const tt = t - s.t0;
        if (tt > 0) { s.vy += s.grav * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; }
        const fade = Math.max(0, Math.min(1, 1.2 - Math.max(0, tt) / (dur - s.t0 + 0.01) * 1.1));
        if (s.y > H + 200) continue;
        g.save(); g.globalAlpha = fade * endK;
        g.translate(ox + s.cx + s.x, oy + s.cy + s.y); g.rotate(s.a);
        g.beginPath(); g.moveTo(s.p[0][0], s.p[0][1]); g.lineTo(s.p[1][0], s.p[1][1]); g.lineTo(s.p[2][0], s.p[2][1]); g.closePath();
        g.save(); g.clip(); g.drawImage(shards.img, -s.cx, -s.cy); g.restore();
        if (s.glow && tt > 0 && tt < 0.5) {                               // hot torn edges
          g.globalAlpha = (1 - tt / 0.5) * 0.9 * endK; g.strokeStyle = '#ffb347'; g.lineWidth = 1.5; g.stroke();
        }
        g.restore();
      }
    }
    g.globalAlpha = 1;

    g.globalCompositeOperation = 'lighter';
    // flashes
    for (const f of flashes) {
      const k = (t - f.t) / f.len; if (k < 0 || k > 1) continue;
      const a = (1 - k) * endK;
      if (f.vignette) {
        const gr = g.createRadialGradient(f.x, f.y, f.r * 0.35, f.x, f.y, f.r);
        gr.addColorStop(0, 'rgba(255,0,0,0)'); gr.addColorStop(1, f.col);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.75 * a; g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
        g.globalCompositeOperation = 'lighter'; continue;
      }
      const rr = f.fire ? f.r * (0.35 + 0.65 * Math.sqrt(k)) : f.hole ? f.r * (0.6 + 0.4 * k) : f.r * (0.5 + 0.5 * k);
      const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
      if (f.fire) {
        gr.addColorStop(0, `rgba(255,255,230,${a})`); gr.addColorStop(0.25, `rgba(255,210,90,${a})`);
        gr.addColorStop(0.55, `rgba(255,100,0,${0.8 * a})`); gr.addColorStop(1, 'rgba(120,20,0,0)');
      } else { gr.addColorStop(0, f.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
      g.globalAlpha = f.fire ? 1 : a; g.fillStyle = gr;
      g.beginPath(); g.arc(f.x, f.y, rr, 0, 6.2832); g.fill();
      if (f.shield) {                                                    // honeycomb armor flash
        g.globalAlpha = a * 0.8; g.strokeStyle = '#9fd0ff'; g.lineWidth = 2;
        const hs = Math.min(W, H) * 0.05, R2 = f.r * (0.4 + 0.6 * k);
        for (let yy = -R2; yy < R2; yy += hs * 1.5) for (let xx = -R2; xx < R2; xx += hs * 1.732) {
          const ox2 = xx + ((Math.round(yy / (hs * 1.5)) & 1) ? hs * 0.866 : 0);
          if (ox2 * ox2 + yy * yy > R2 * R2) continue;
          g.beginPath();
          for (let q = 0; q < 6; q++) { const aa = q * 1.0472 + 0.5236; g.lineTo(f.x + ox2 + Math.cos(aa) * hs * 0.95, f.y + yy + Math.sin(aa) * hs * 0.95); }
          g.closePath(); g.stroke();
        }
      }
    }
    // shock-wave rings
    for (const r of rings) {
      const k = (t - r.t) / r.len; if (k < 0 || k > 1) continue;
      g.globalAlpha = (1 - k) * endK; g.strokeStyle = r.col; g.lineWidth = r.w * (1 - k) + 1;
      g.beginPath(); g.arc(r.x, r.y, k * r.speed * r.len, 0, 6.2832); g.stroke();
    }
    // the shell
    if (shell) {
      if (shell.incoming) {                                              // flying at you: grows from a dot
        const k = (t - shell.t0) / (shell.tHit - shell.t0);
        if (k >= 0 && k < 1) {
          const r = 2 + 30 * k * k;
          g.globalAlpha = endK;
          for (let i = 0; i < 10; i++) {                                 // speed lines rushing past
            const a = i * 0.628 + t * 3, r1 = r * 3 + (1 - k) * 200, r2 = r1 + 60 + 260 * k;
            g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(shell.ix + Math.cos(a) * r1, shell.iy + Math.sin(a) * r1); g.lineTo(shell.ix + Math.cos(a) * r2, shell.iy + Math.sin(a) * r2); g.stroke();
          }
          const gr = g.createRadialGradient(shell.ix, shell.iy, 0, shell.ix, shell.iy, r * 2.5);
          gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, shell.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(shell.ix, shell.iy, r * 2.5, 0, 6.2832); g.fill();
        }
      } else if (t >= shell.t0) {
        let x, y, ang = shell.ang;
        if (t < shell.tHit) { const d = (t - shell.tHit) * shell.v; x = shell.ix + Math.cos(ang) * d; y = shell.iy + Math.sin(ang) * d; }
        else if (shell.after && shell.after !== 'stop') {
          const d = (t - shell.tHit) * shell.after.v; ang = shell.after.ang;
          if (shell.after.wobble) ang += Math.sin((t - shell.tHit) * 40) * 0.12;
          x = shell.ix + Math.cos(shell.after.ang) * d; y = shell.iy + Math.sin(shell.after.ang) * d;
        }
        if (x !== undefined && x > -300 && x < W + 300 && y > -300 && y < H + 300) {
          g.globalAlpha = endK; wShell(g, x, y, ang, Math.min(W, H) * 0.35, shell.col, shell.w);
        }
      }
    }
    // headshot: a red crosshair closes in on the target, then fades
    if (st.cross && t < st.cross.t1 + 0.45) {
      const k = Math.min(1, t / st.cross.t1), fade = t < st.cross.t1 ? 1 : 1 - (t - st.cross.t1) / 0.45;
      const gap = 8 + (1 - k * k) * Math.min(W, H) * 0.35, arm = Math.min(W, H) * 0.06, { x, y } = st.cross;
      g.globalAlpha = fade * endK; g.strokeStyle = '#ff2a2a'; g.lineWidth = 3; g.lineCap = 'butt';
      g.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + dx * gap, y + dy * gap); g.lineTo(x + dx * (gap + arm), y + dy * (gap + arm)); }
      g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(x, y, gap + arm * 0.5, 0, 6.2832); g.stroke();
    }
    // the bomb's red light
    if (st.led !== undefined && st.led !== null) {
      const off = st.ledOff !== undefined && t >= st.ledOff;
      const k = st.led < 0 ? (off ? 0 : 0.5 + 0.5 * Math.sin(t * 40)) : Math.max(0, 1 - (t - st.led) / 0.3);
      const lx = cx, ly = cy - T.th * 0.85, lr = Math.max(5, T.th * 0.07);
      g.globalAlpha = endK; g.fillStyle = '#3a0a0a'; g.beginPath(); g.arc(lx, ly, lr, 0, 6.2832); g.fill();
      if (k > 0) {
        const gr = g.createRadialGradient(lx, ly, 0, lx, ly, lr * 5);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, '#ff3b30'); gr.addColorStop(1, 'rgba(255,0,0,0)');
        g.globalAlpha = k * endK; g.fillStyle = gr; g.beginPath(); g.arc(lx, ly, lr * 5, 0, 6.2832); g.fill();
      }
    }
    // flames climbing from the bottom edge (molotov)
    if (st.fire && t < dur - 0.45) {
      emberAcc += dt * 260;
      while (emberAcc > 1) { emberAcc--; P.push({ k: 'e', x: wr(-20, W + 20), y: H + 10, vx: wr(-25, 25), vy: -wr(120, 460) * (0.6 + 0.4 * Math.random()), life: wr(0.35, 0.9), age: 0, r: wr(3, 11), c: wpick(['#ffb000', '#ff6a00', '#ff3d00', '#ffe08a']) }); }
    }
    // gold embers rising after a victory
    if (st.embers && t > st.embers && t < dur - 0.5) {
      emberAcc += dt * 140;
      while (emberAcc > 1) { emberAcc--; P.push({ k: 'e', x: wr(0, W), y: H + 10, vx: wr(-30, 30), vy: -wr(200, 520), life: wr(1.0, 2.0), age: 0, r: wr(1.2, 3.2), c: wpick(['#ffe08a', '#ffb000', '#fff3c4', '#ff8a00']) }); }
    }
    // particles
    for (const p of P) {
      if (p.k === 'm') continue;
      p.age += dt; if (p.age < 0 || p.age > p.life) continue;
      const k = 1 - p.age / p.life;
      if (p.grav) p.vy += p.grav * dt;
      const px = p.x, py = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 's') {
        g.globalAlpha = k * endK; g.strokeStyle = p.c; g.lineWidth = p.w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px - (p.x - px) * 1.8, py - (p.y - py) * 1.8); g.lineTo(p.x, p.y); g.stroke();
      } else if (p.k === 'e') {
        g.globalAlpha = k * endK * (0.6 + 0.4 * Math.sin(p.age * 25)); g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
      } else if (p.k === 'b') {                                          // the bounced shell
        g.globalAlpha = k * endK; wShell(g, p.x, p.y, Math.atan2(p.vy, p.vx), 120, '#bfe0ff', 4);
      } else {
        g.globalCompositeOperation = 'source-over';
        if (p.k === 'c' || p.k === 'g') {                          // metal debris / glass
          p.a += p.va * dt;
          g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = Math.min(1, k * 2) * endK;
          if (p.k === 'g') { g.fillStyle = 'rgba(220,235,255,.35)'; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1;
            g.beginPath(); g.moveTo(-p.r, -p.r * 0.4); g.lineTo(p.r, -p.r * 0.7); g.lineTo(p.r * 0.2, p.r * 0.8); g.closePath(); g.fill(); g.stroke(); }
          else { g.fillStyle = p.c; g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); g.strokeStyle = '#ff8a3a'; g.globalAlpha *= k; g.strokeRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); }
          g.restore();
        } else if (p.k === 'f') {                                        // the flattened shell cooling and falling
          p.a += p.va * dt;
          g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = endK;
          const heat = Math.max(0, 1 - p.age / 0.5);
          g.fillStyle = `rgb(${Math.round(90 + 165 * heat)},${Math.round(80 + 110 * heat)},${Math.round(70 + 20 * heat)})`;
          g.beginPath(); g.ellipse(0, 0, p.r * 1.6, p.r * 0.55, 0, 0, 6.2832); g.fill(); g.restore();
        } else if (p.k === 'a') {                                        // ash drifting up
          g.globalAlpha = 0.7 * k * endK; g.fillStyle = '#9aa4ae'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
        }
        g.globalCompositeOperation = 'lighter';
      }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // subtitle: damage / tank name, stays readable while the title breaks
    if (sub && t > subT) {
      const k = Math.min(1, (t - subT) / 0.15), s2 = 1.5 - 0.5 * k;
      const fs = Math.round(Math.min(H * 0.08, T.sz * 0.36));
      g.save(); g.globalAlpha = k * endK; g.translate(cx, cy + T.th * 0.72 + fs * 0.3); g.scale(s2, s2);
      g.font = `800 ${fs}px "Segoe UI", system-ui, Roboto, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = Math.max(3, fs * 0.14); g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(sub, 0, 0);
      g.fillStyle = col; g.fillText(sub, 0, 0); g.restore();
    }

    // cracked glass over everything
    if (glass) {
      const k = Math.min(1, (t - glassT) / 0.14);
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const pass of [0, 1]) {
        g.globalAlpha = (pass ? 0.85 : 0.6) * endK; g.strokeStyle = pass ? 'rgba(235,245,255,1)' : 'rgba(0,0,0,1)'; g.lineWidth = pass ? 1.3 : 3.2;
        for (const cr of glass) if (k > cr.start * 0.5) wPartial(g, cr.pts, Math.min(1, (k - cr.start * 0.5) / (1 - cr.start * 0.5)));
      }
      const gr = g.createRadialGradient(glassPt[0], glassPt[1], 0, glassPt[0], glassPt[1], 40);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = 0.8 * endK; g.fillStyle = gr; g.beginPath(); g.arc(glassPt[0], glassPt[1], 40, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;

    if (t < dur && !e.cut) requestAnimationFrame(step);
    else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); c.style.display = 'none';
           document.body.classList.remove('fx-shake', 'fx-shake2'); done(); }
  })(prev);
}

// preview: open /?wotfx to see every World of Tanks reaction once (or /?wotfx=w_pen for one)
if (new URLSearchParams(location.search).has('wotfx')) {
  const only = new URLSearchParams(location.search).get('wotfx');
  const demo = [['w_pen', T('ПРОБИТТЯ!', 'PENETRATION!'), '−340 · T-34-85', 1], ['w_ric', T('РИКОШЕТ', 'RICOCHET'), 'Tiger II', 1],
    ['w_nopen', T('НЕ ПРОБИВ', 'NO PEN'), 'Maus', 1], ['w_hit', T('ПРОБИЛИ!', 'PENETRATED!'), '−420 HP · IS-7', 1],
    ['w_block', T('ЗАБЛОКОВАНО', 'BLOCKED'), 'Leopard 1', 1], ['w_kill', T('ЗНИЩЕНО!', 'DESTROYED!'), 'Object 140', 1],
    ['w_kill', 'DOUBLE KILL', T('2 фраги', '2 frags'), 2], ['w_kill', 'RAMPAGE!', T('5 фрагів', '5 frags'), 5],
    ['w_death', T('ТЕБЕ ЗНИЩЕНО', 'YOU WERE DESTROYED'), 'E 100', 1], ['w_win', T('ПЕРЕМОГА!', 'VICTORY!'), '', 4],
    ['w_lose', T('ПОРАЗКА', 'DEFEAT'), '', 2], ['w_draw', T('НІЧИЯ', 'DRAW'), '', 1]];
  // queued only once the 3D tank is loaded: the page starts the queue by itself on every update, and tank3d.js comes after this file
  window.addEventListener('load', () => Promise.resolve(window.PDTank3D && PDTank3D.ready).then(() => {
    demo.filter(d => !only || d[0] === only).forEach(d => fxQueue.push({ id: 0, kind: d[0], title: d[1], title_en: d[1], sub: d[2], sub_en: d[2], level: d[3], demo: true }));
    if (!fxBusy) playNextFx();
  }));
}

// ---------- Counter-Strike 2 kills: neon crosshair style ----------
// A star flare lights up, four glowing lines and a ring form a crosshair, a flash reveals a skull, sparks fly, it fades.
// Colour per kill: white kill, gold HEADSHOT, cyan double, purple triple (lightning), red quadra (smoke wave), gold ACE.
const SKULL_TIERS = {
  kill: { color: '#cfe3ff', hi: '#ffffff', dark: '#1b2633', dur: 1300, sparks: 40, tone: 1100, pips: 0 },
  hs:   { color: '#ffae22', hi: '#fff1c2', dark: '#3a1a00', dur: 1500, sparks: 70, tone: 1250, pips: 0, gold: true },
  2:    { color: '#22d3ff', hi: '#d9f8ff', dark: '#00222e', dur: 1400, sparks: 60, tone: 1400, pips: 2 },
  3:    { color: '#b84dff', hi: '#f1d9ff', dark: '#1e0033', dur: 1500, sparks: 70, tone: 1570, pips: 3, bolts: 6 },
  4:    { color: '#ff2a2a', hi: '#ffd6d6', dark: '#2e0000', dur: 1600, sparks: 80, tone: 1760, pips: 4, smoke: true },
  5:    { color: '#ffb800', hi: '#fff4cc', dark: '#3a2200', dur: 2000, sparks: 120, tone: 1980, pips: 5, gold: true, ace: true, bolts: 5 },
};
const SKULL_KINDS = new Set(['c_kill', 'c_hs', 'c_multi']);
const SKULL_FONT = '"Chakra Petch", "Roboto Condensed", "Arial Narrow", "Segoe UI", system-ui, sans-serif';
const sClamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eOutC = p => 1 - Math.pow(1 - p, 3);
const eOutBack = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const sRgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${Math.max(0, a)})`; };

// skull sprite: the silhouette filled with a gradient (metal for gold tiers, neon for the rest), eyes and nose cut out
function makeSkull(T) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const poly = pts => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
  g.translate(128, 120);
  const gr = g.createLinearGradient(0, -102, 0, 110);
  if (T.gold) { gr.addColorStop(0, '#fff6d0'); gr.addColorStop(.28, '#ffcf5a'); gr.addColorStop(.55, '#c47a10'); gr.addColorStop(.8, '#6a3600'); gr.addColorStop(1, '#2a1200'); }
  else { gr.addColorStop(0, T.hi); gr.addColorStop(.45, T.color); gr.addColorStop(1, T.dark); }
  g.fillStyle = gr;
  g.beginPath(); g.arc(0, -10, 92, 0, Math.PI * 2); g.fill();
  rr(-56, 36, 112, 72, 14);
  g.globalCompositeOperation = 'source-atop';                       // a shine on the dome
  const sh = g.createRadialGradient(-30, -62, 4, -30, -62, 70); sh.addColorStop(0, 'rgba(255,255,255,.75)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fillRect(-128, -128, 256, 256);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  poly([[-66, -2], [-12, 16], [-18, 46], [-56, 42]]);
  poly([[66, -2], [12, 16], [18, 46], [56, 42]]);
  poly([[0, 50], [-11, 70], [11, 70]]);
  for (const x of [-28, -9.5, 9.5, 28]) g.fillRect(x - 3, 84, 6, 26);
  return c;
}

function playSkull(e, done) {
  const T = SKULL_TIERS[e.kind === 'c_multi' ? Math.max(2, Math.min(5, e.level || 2)) : e.kind === 'c_hs' ? 'hs' : 'kill'];
  T.spr = T.spr || makeSkull(T);
  const label = fxTitle(e).toUpperCase().replace(/!$/, ''), sub = fxSub(e).toUpperCase();
  const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
  c.width = W * DPR; c.height = H * DPR; c.style.display = 'block';
  const g = c.getContext('2d'), u = Math.min(W, H) / 360;
  const R = Math.min(W, H) * (T.ace ? .27 : .25), cx = W / 2, cy = H * .38;
  const tB = 470, tB2 = T.ace ? 1020 : null, dur = T.dur;
  const parts = [], puffs = [], spawned = {};
  let bolts = [], boltT = -1e9;

  // a tapered streak of light: transparent ends, white-hot middle, coloured glow around it
  function streak(x, y, ang, len, w, a) {
    if (a <= 0 || len <= 0) return;
    g.save(); g.translate(x, y); g.rotate(ang);
    for (const [ww, col, aa] of [[w * 5, T.color, .28], [w * 2, T.color, .7], [w * .7, '#ffffff', 1]]) {
      const gr = g.createLinearGradient(-len / 2, 0, len / 2, 0);
      gr.addColorStop(0, sRgba(col, 0)); gr.addColorStop(.5, sRgba(col, aa * a)); gr.addColorStop(1, sRgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, -ww / 2, len / 2, 0); g.quadraticCurveTo(0, ww / 2, -len / 2, 0); g.fill();
    }
    g.restore();
  }
  function glowDot(x, y, r, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.25, sRgba(T.hi, a * .8)); gr.addColorStop(.6, sRgba(T.color, a * .35)); gr.addColorStop(1, sRgba(T.color, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  }
  function burst(n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, v = (0.25 + Math.pow(Math.random(), 1.5) * 1.1) * speed * u;
      parts.push({ x: cx + Math.cos(a) * R * .6, y: cy + Math.sin(a) * R * .6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 350 + Math.random() * 600, age: 0, w: .8 + Math.random() * 1.8, hot: Math.random() < .4 });
    }
    if (T.smoke) for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.2832, r0 = R * (.9 + Math.random() * .3);
      puffs.push({ x: cx + Math.cos(a) * r0, y: cy + Math.sin(a) * r0, vx: Math.cos(a) * (.12 + Math.random() * .2) * u, vy: Math.sin(a) * (.12 + Math.random() * .2) * u,
                   r: R * (.25 + Math.random() * .35), life: 700 + Math.random() * 500, age: -Math.random() * 80 });
    }
  }
  function newBolts(n) {
    return Array.from({ length: n }, () => {
      const a = Math.random() * 6.2832, pts = [];
      for (let k = 0; k <= 7; k++) { const r = R * (.95 + k / 7 * (.6 + Math.random() * .5)); const j = k ? (Math.random() - .5) * .35 : 0; pts.push([cx + Math.cos(a + j) * r, cy + Math.sin(a + j) * r]); }
      return pts;
    });
  }
  function title(t, A, y) {
    if (!label) return 0;
    const p = sClamp((t - 520) / 220); if (p <= 0) return 0;
    let size = (T.ace ? 54 : T.gold ? 44 : 36) * u;
    const font = s => `${T.gold ? 'italic 900' : '700'} ${s}px ${SKULL_FONT}`;
    g.font = font(size);
    const spacing = T.gold ? 0 : size * .12;
    const chars = [...label]; let ws = chars.map(ch => g.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    if (total > W * .8) { const k = W * .8 / total; size *= k; g.font = font(size); ws = chars.map(ch => g.measureText(ch).width); total = ws.reduce((a, b) => a + b, 0) + spacing * k * (chars.length - 1); }
    const sc = 1 + (1 - eOutBack(p)) * .35;
    g.save(); g.translate(cx, y); g.scale(sc, sc); g.globalAlpha = p * A; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if (T.gold) {                                                          // wings: three slanted gold blades on each side
      const wy = -size * .42, wx = total / 2 + size * .25;
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
        const x0 = side * (wx + k * size * .28), len = size * (.95 - k * .2), hgt = size * .13;
        const gr = g.createLinearGradient(0, wy - size * .6, 0, wy + size * .3); gr.addColorStop(0, '#fff2b8'); gr.addColorStop(.5, '#ffae22'); gr.addColorStop(1, '#6a3600');
        g.fillStyle = gr; g.shadowColor = T.color; g.shadowBlur = 10 * u;
        g.beginPath(); g.moveTo(x0, wy + k * hgt * 1.1); g.lineTo(x0 + side * len, wy - size * .35 + k * hgt * 1.4); g.lineTo(x0 + side * len, wy - size * .35 + k * hgt * 1.4 + hgt); g.lineTo(x0, wy + k * hgt * 1.1 + hgt * 1.4); g.closePath(); g.fill();
      }
      g.shadowBlur = 0;
    }
    let x = -total / 2;
    const gr = g.createLinearGradient(0, -size * .8, 0, 0);
    if (T.gold) { gr.addColorStop(0, '#fff7d6'); gr.addColorStop(.45, '#ffc23a'); gr.addColorStop(.55, '#c46a00'); gr.addColorStop(1, '#ffd36a'); }
    else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, T.hi); }
    chars.forEach((ch, i) => {
      g.lineWidth = Math.max(2, size * .1); g.lineJoin = 'round'; g.strokeStyle = T.gold ? '#2a1200' : sRgba(T.dark, .9); g.strokeText(ch, x, 0);
      g.shadowColor = T.color; g.shadowBlur = (T.gold ? 14 : 22) * u; g.fillStyle = gr; g.fillText(ch, x, 0); g.shadowBlur = 0;
      x += ws[i] + spacing;
    });
    g.restore();
    return size;
  }

  function draw(t, dt) {
    const fadeStart = dur - 380, A = t > fadeStart ? 1 - eOutC((t - fadeStart) / 380) : 1;
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
    let sx = 0, sy = 0;                                                    // a short shake on the flash
    for (const tb of [tB, tB2]) if (tb !== null && t > tb && t < tb + 260) { const k = Math.pow(1 - (t - tb) / 260, 2) * (T.ace ? 14 : 8) * u; sx += (Math.random() - .5) * k; sy += (Math.random() - .5) * k; }
    g.save(); g.translate(sx, sy);

    // red tier: a smoky shock wave rolls out behind everything
    for (const p of puffs) {
      p.age += dt; if (p.age < 0 || p.age > p.life) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; const k = p.age / p.life, r = p.r * (1 + k * 1.2);
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); gr.addColorStop(0, sRgba(T.color, .32 * (1 - k) * A)); gr.addColorStop(1, sRgba(T.dark, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.2832); g.fill();
    }
    g.globalCompositeOperation = 'lighter';

    // 1) the star flare in the centre
    if (t < tB + 120) {
      const p = sClamp(t / 200), k = t < tB ? p : 1 - (t - tB) / 120;
      glowDot(cx, cy, R * (.25 + .25 * p), k);
      streak(cx, cy, 0, R * (1.6 * eOutC(p) + .2), 2.2 * u, k);
      streak(cx, cy, Math.PI / 2, R * (1.1 * eOutC(p) + .15), 2 * u, k);
      if (t > tB - 120) glowDot(cx, cy, R * (.5 + 1.2 * (t - tB + 120) / 240), sClamp((t - tB + 120) / 120) * k * .8);   // charging up
    }
    // 2) four crosshair lines slide out
    const lp = eOutC(sClamp((t - 110) / 280));
    if (lp > 0) {
      const a = sClamp((t - 110) / 120) * A * (t > tB && t < tB + 200 ? 1.5 : 1.15);
      for (let q = 0; q < 4; q++) {
        const ang = q * Math.PI / 2, mid = R * (.45 + .55 * lp) + R * .25, len = R * (.35 + .4 * lp);
        streak(cx + Math.cos(ang) * mid, cy + Math.sin(ang) * mid, ang, len, 2.4 * u, a);
      }
    }
    // 3) the ring draws itself in four arcs (gaps where the lines cross)
    const rp = sClamp((t - 250) / 260);
    if (rp > 0) {
      const gap = .16, a = A * (t > tB && t < tB + 300 ? 1 + 1.2 * (1 - (t - tB) / 300) : 1);
      for (const [w, col, aa] of [[7 * u, T.color, .25], [2.6 * u, T.color, .8], [1 * u, '#ffffff', .9]]) {
        g.strokeStyle = sRgba(col, aa * a); g.lineWidth = w; g.lineCap = 'round';
        for (let q = 0; q < 4; q++) {
          const a0 = q * Math.PI / 2 + gap, a1 = (q + 1) * Math.PI / 2 - gap;
          g.beginPath(); g.arc(cx, cy, R, a0, a0 + (a1 - a0) * eOutC(rp)); g.stroke();
        }
      }
    }
    // 4) the flash: bloom, shock ring, sparks (ACE flashes twice)
    for (const tb of [tB, tB2]) {
      if (tb === null || t < tb) continue;
      if (!spawned[tb]) { spawned[tb] = 1; burst(tb === tB ? T.sparks : Math.round(T.sparks * .7), T.ace ? 1.4 : 1); }
      const k = (t - tb) / 420;
      if (k < 1) {
        glowDot(cx, cy, R * (1.2 + 1.6 * eOutC(k)), (1 - k) * (tb === tB ? 1 : .8));
        g.strokeStyle = sRgba(T.hi, (1 - k) * .9); g.lineWidth = (1 - k) * 8 * u + 1;
        g.beginPath(); g.arc(cx, cy, R * (1 + 1.8 * eOutC(k)), 0, 6.2832); g.stroke();
      }
      if (T.gold && t - tb < 700) {                                        // gold: rays turning slowly behind the skull
        const ra = (1 - (t - tb) / 700) * .5 * A;
        g.save(); g.translate(cx, cy); g.rotate((t - tb) * .0004);
        for (let k2 = 0; k2 < 12; k2++) {
          const a = k2 / 12 * 6.2832, w = k2 % 2 ? .04 : .07, L = R * 2.6;
          const gr = g.createRadialGradient(0, 0, R * .4, 0, 0, L); gr.addColorStop(0, sRgba(T.hi, ra)); gr.addColorStop(1, sRgba(T.color, 0));
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill();
        }
        g.restore();
      }
    }
    // purple / ACE: lightning crackles off the ring
    if (T.bolts && t > tB && t < tB + 650) {
      if (t - boltT > 55) { boltT = t; bolts = newBolts(T.bolts); }
      const a = (1 - (t - tB) / 650) * A;
      for (const [w, col, aa] of [[5 * u, T.color, .35], [1.6 * u, T.hi, 1]]) {
        g.strokeStyle = sRgba(col, aa * a); g.lineWidth = w; g.lineJoin = 'miter';
        for (const pts of bolts) { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
      }
    }
    // sparks
    const drag = Math.exp(-dt / 260);
    for (const p of parts) {
      p.age += dt; if (p.age > p.life) continue;
      p.vx *= drag; p.vy = p.vy * drag + .0006 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.age / p.life;
      g.strokeStyle = (p.hot && k < .4) ? `rgba(255,255,255,${(1 - k) * A})` : sRgba(k < .3 ? T.hi : T.color, (1 - k) * A);
      g.lineWidth = p.w * u * (1 - k * .6); g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 26, p.y - p.vy * 26); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';

    // 5) the skull appears in the flash and fades out last
    if (t > tB - 20) {
      const p = sClamp((t - tB + 20) / 200), s = 1.18 - .18 * eOutBack(p);
      const sa = p * (t > fadeStart ? 1 - eOutC((t - fadeStart) / 380) * .95 : 1);
      const pulse = T.ace && t > tB2 && t < tB2 + 300 ? .1 * Math.sin((t - tB2) / 300 * Math.PI) : 0;
      const sz = R * 1.25 * (s + pulse);
      g.save(); g.globalAlpha = sa;
      g.shadowColor = T.color; g.shadowBlur = 28 * u; g.drawImage(T.spr, cx - sz / 2, cy - sz * .47, sz, sz);
      g.shadowBlur = 10 * u; g.drawImage(T.spr, cx - sz / 2, cy - sz * .47, sz, sz);
      if (t < tB + 160) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - (t - tB) / 160) * .9; g.drawImage(T.spr, cx - sz / 2, cy - sz * .47, sz, sz); }
      g.restore();
    }
    // 6) title, weapon, one small skull per kill
    const ly = cy + R + (T.gold ? 62 : 52) * u;
    const size = title(t, A, ly);
    if (sub && t > 640) {
      const a = sClamp((t - 640) / 200) * A;
      g.font = `600 ${12 * u}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = sRgba(T.hi, .85 * a); g.fillText(sub.split('').join(' '), cx, ly + 22 * u);
    }
    for (let k = 0; k < T.pips; k++) {
      const pt = 700 + k * 80; if (t < pt) continue;
      const p = sClamp((t - pt) / 180), gap = 22 * u, x = cx + (k - (T.pips - 1) / 2) * gap, y = ly + (sub ? 40 : 24) * u, sz = 18 * u * eOutBack(p);
      g.save(); g.globalAlpha = A * sClamp(p * 2); g.shadowColor = T.color; g.shadowBlur = 8 * u; g.drawImage(T.spr, x - sz / 2, y - sz / 2, sz, sz); g.restore();
    }
    g.restore();
  }

  let prev = performance.now(), t = 0;
  (function step(now) {
    const dt = Math.min(50, now - prev); prev = now; t += dt;
    draw(t, dt);
    if (t < dur && !e.cut) requestAnimationFrame(step);
    else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; done(); }
  })(prev);
}

// ---------- HEADSHOT / ACE: a bullet flies into the skull and it shatters (particles like the WoT reactions) ----------
// HEADSHOT: one skull, a laser dot finds the forehead, the bullet goes through, the skull bursts into pieces.
// ACE: five skulls are shot one after another, the pieces are pulled together into a big golden skull,
// which slams in with shock waves, lightning, turning rays and falling gold.
function playSkullShot(e, done) {
  const ace = e.kind === 'c_multi';
  const c = $('wfx'), DPR = Math.min(window.devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight;
  c.width = W * DPR; c.height = H * DPR; c.style.display = 'block';
  const g = c.getContext('2d'), u = Math.min(W, H) / 360, D = Math.hypot(W, H);
  const TIER = ace ? SKULL_TIERS[5] : SKULL_TIERS.hs;
  TIER.spr = TIER.spr || makeSkull(TIER);
  const dur = ace ? 3.9 : 2.5;
  const cx = W / 2, cy = H * (ace ? 0.4 : 0.38);
  const title = fxTitle(e).toUpperCase(), sub = fxSub(e).toUpperCase();
  const P = [], groups = [], skulls = [], shots = [], flashes = [], rings = [], ev = [];
  const at = (t, fn) => ev.push({ t, fn, done: false });
  let shake = { t: -1, amp: 0, len: 0 }, pull = null, big = null, bolts = [], boltT = -1;

  const spark = (x, y, ang, spread, n, v0, v1, cols, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = ang + wr(-spread, spread), v = wr(v0, v1) * u;
      P.push({ k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: wpick(cols), life: wr(.35, o.life || .8), age: 0,
               grav: (o.grav ?? 500) * u, w: wr(1, o.w || 2.6) * u, drag: o.drag ?? 1.6 });
    }
  };
  const bone = (x, y, ang, spread, n, v0, v1) => {
    for (let i = 0; i < n; i++) {
      const a = ang + wr(-spread, spread), v = wr(v0, v1) * u;
      P.push({ k: 'c', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - wr(0, 120) * u, c: wpick(['#fff3d6', '#e8d3a8', '#cbb07a', '#ffffff']),
               life: wr(.7, 1.4), age: 0, grav: 1100 * u, r: wr(1.5, 4) * u, a: wr(0, 6), va: wr(-16, 16) });
    }
  };
  const mist = (x, y, n, r0, v, cols) => {
    for (let i = 0; i < n; i++) {
      const a = wr(0, 6.2832), s = wr(.2, 1) * v * u;
      P.push({ k: 'm', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: wpick(cols), life: wr(.6, 1.2), age: -wr(0, .08), r: wr(.5, 1) * r0 });
    }
  };
  // a skull on screen: born (pops in), hit (cracks), broken (pieces)
  const addSkull = (x, y, size, born, tier) => { const s = { x, y, size, born, tier, img: tier.spr, broken: false }; skulls.push(s); return s; };
  // forehead point in sprite coordinates (the sprite is 256 px, its centre is translated to 128,120)
  const FX = 138, FY = 70;
  const spot = s => [s.x + (FX - 128) * s.size / 256, s.y + (FY - 128) * s.size / 256];
  const crack = s => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cg = cv.getContext('2d');
    cg.drawImage(s.img, 0, 0); cg.globalCompositeOperation = 'source-atop';
    const L = wCracks(FX, FY, 9, 110, .35);
    for (const [w, col] of [[7, 'rgba(20,4,0,.85)'], [2.2, '#fff1c2']]) { cg.strokeStyle = col; cg.lineWidth = w; cg.lineCap = 'round'; for (const l of L) wPartial(cg, l.pts, 1); }
    const hole = cg.createRadialGradient(FX, FY, 0, FX, FY, 20); hole.addColorStop(0, '#000'); hole.addColorStop(.6, 'rgba(40,6,0,.9)'); hole.addColorStop(1, 'rgba(0,0,0,0)');
    cg.fillStyle = hole; cg.beginPath(); cg.arc(FX, FY, 20, 0, 6.2832); cg.fill();
    s.img = cv;
  };
  const shatter = (s, t, ang, power, n) => {
    s.broken = true;
    const k = s.size / 256, [ix, iy] = spot(s), dx = Math.cos(ang), dy = Math.sin(ang);
    const sh = wShards({ w: 256, h: 256 }, n, n);
    for (const q of sh) {
      const qx = s.x + (q.cx - 128) * k, qy = s.y + (q.cy - 128) * k, rx = qx - ix, ry = qy - iy, d = Math.hypot(rx, ry) || 1;
      const near = Math.exp(-d / (s.size * .35)), v = (wr(250, 700) * near + wr(80, 260)) * power * u;
      q.x = 0; q.y = 0; q.vx = rx / d * v + dx * v * .9; q.vy = ry / d * v + dy * v * .9 - wr(60, 220) * u;
      q.va = wr(-1, 1) * (6 + 14 * near); q.grav = 1200 * u; q.t0 = t; q.hot = near > .45;
    }
    groups.push({ img: s.img, x: s.x, y: s.y, k, sh, t0: t });
  };
  // a bullet: tracer from off screen to the forehead, then on through it
  const shoot = (s, t0, tHit, ang, power, n, big) => {
    const [ix, iy] = spot(s), v = D * .9 / (tHit - t0);
    shots.push({ ix, iy, ang, v, t0, tHit, w: (big ? 3.6 : 3) * u });
    at(tHit - .3, t => { s.aim = t; });
    at(tHit, t => {
      crack(s); s.hit = t;
      flashes.push({ t, x: ix, y: iy, r: s.size * 1.1, col: '#fff1c2', len: .2 });
      flashes.push({ t, x: ix, y: iy, r: s.size * .5, col: '#ff3a1a', len: .5 });
      rings.push({ t, x: ix, y: iy, col: '#ffd6a0', speed: s.size * 3.2, len: .45, w: 4 * u });
      spark(ix, iy, ang, .35, big ? 90 : 40, 400, 1500, ['#ffffff', '#ffe08a', '#ffb347', '#ff7a00']);
      spark(ix, iy, ang + Math.PI, .8, big ? 40 : 18, 150, 600, ['#ffe08a', '#ff5a00']);
      shake = { t, amp: (big ? 12 : 7) * u, len: .3 };
    });
    at(tHit + (big ? .09 : .05), t => {
      shatter(s, t, ang, power, n);
      spark(ix, iy, ang, 1.2, big ? 80 : 35, 150, 900, ['#ff2a2a', '#b00000', '#ff6b5e', '#ffffff'], { grav: 800, life: .9, w: 3.5 });
      bone(ix, iy, ang, 1.4, big ? 45 : 18, 150, 750);
      mist(ix, iy, big ? 16 : 7, s.size * .35, 260, ['#ff2a2a', '#9a0000', '#ff5a3a']);
      if (big) flashes.push({ t, x: W / 2, y: H / 2, r: D * .6, col: '#ff1a1a', len: .6, vignette: true });
    });
  };

  if (!ace) {
    const s = addSkull(cx, cy, Math.min(W, H) * .52, .05, TIER);
    shoot(s, .5, .78, -.32 + wr(-.06, .06), 1, 9, true);
    at(.86, t => { big = { t, title: true }; });
  } else {
    // five skulls in a row, shot one after another (each from a different side), each in a new colour
    const n = 5, ring = Math.min(W, H) * .3, size = Math.min(W, H) * .23;   // a pentagon around the centre
    const tiers = [SKULL_TIERS.kill, SKULL_TIERS[2], SKULL_TIERS[3], SKULL_TIERS[4], SKULL_TIERS.hs];
    tiers.forEach(tt => { tt.spr = tt.spr || makeSkull(tt); });
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * 6.2832 / n;
      const s = addSkull(cx + Math.cos(a) * ring, cy + Math.sin(a) * ring, size, .1 + i * .07, tiers[i]);
      const from = [-.35, Math.PI + .3, -1.2, Math.PI + 1.1, -.05][i];
      shoot(s, .45 + i * .2, .62 + i * .2, from, 1.15, 5, false);
      at(.62 + i * .2, t => { s.pip = t; });
    }
    // the pieces are pulled into the centre, gold streaks fly in from the edges
    at(1.75, t => {
      pull = t;
      for (let i = 0; i < 140; i++) {
        const a = wr(0, 6.2832), r = D * wr(.45, .7), tt = wr(.3, .5);
        P.push({ k: 'i', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, tx: cx, ty: cy, t0: t + wr(0, .15), len: tt, c: wpick(['#fff3b0', '#ffcf5a', '#ffb800', '#ffffff']), w: wr(1.2, 3) * u, age: 0, life: 1 });
      }
    });
    at(2.25, t => {
      big = { t, title: true, ace: true };
      const R = Math.min(W, H);
      flashes.push({ t, x: cx, y: cy, r: D, col: '#ffffff', len: .3 });
      flashes.push({ t, x: cx, y: cy, r: R * .8, col: '#ffb800', len: 1.0 });
      for (let k = 0; k < 5; k++) rings.push({ t: t + k * .1, x: cx, y: cy, col: k % 2 ? '#ffb800' : '#fff3b0', speed: D * 1.3, len: .8, w: (12 - k * 2) * u });
      spark(cx, cy, 0, Math.PI, 260, 300, 1800, ['#ffffff', '#fff3b0', '#ffcf5a', '#ffb800', '#ff7a00'], { grav: 300, life: 1.2, w: 3.5, drag: .9 });
      for (let i = 0; i < 120; i++) P.push({ k: 'f', x: wr(0, W), y: wr(-H * .6, -10), vx: wr(-40, 40) * u, vy: wr(60, 200) * u, a: wr(0, 6), va: wr(-8, 8),
                                            w: wr(3, 7) * u, h: wr(2, 4) * u, c: wpick(['#fff3b0', '#ffcf5a', '#ffb800', '#c47a10', '#ffffff']), life: 9, age: -wr(0, .4) });
      shake = { t, amp: 26 * u, len: .8 };
      document.body.classList.remove('fx-shake', 'fx-shake2'); void document.body.offsetWidth; document.body.classList.add('fx-shake2');
    });
  }
  const T = wTitle(title || (ace ? 'ACE' : 'HEADSHOT'), W, H, { col: ace ? '#ffb800' : '#ff2a2a', edge: ace ? '#3a2200' : '#3a0000' },
                   ace ? ['#fff7d6', '#ffae22'] : ['#ffe4e1', '#ff2a2a']);

  function draw(t, dt) {
    for (const x of ev) if (!x.done && t >= x.t) { x.done = true; x.fn(x.t); }
    const endK = Math.min(1, Math.max(0, (dur - t) / .4));
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
    let sx = 0, sy = 0;
    if (shake.t >= 0 && t > shake.t && t < shake.t + shake.len) { const k = 1 - (t - shake.t) / shake.len, a = shake.amp * k * k; sx = wr(-a, a); sy = wr(-a, a); }
    g.translate(sx, sy);

    // the big golden skull (ACE): turning rays behind it
    if (big && big.ace) {
      const bt = t - big.t, ra = Math.min(1, bt / .15) * endK * .4;
      g.save(); g.translate(cx, cy); g.rotate(bt * .5); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * 6.2832, w = k % 2 ? .05 : .09, L = D * .7;
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, L); gr.addColorStop(0, sRgba('#fff3b0', ra)); gr.addColorStop(1, sRgba('#ffb800', 0));
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill();
      }
      g.restore();
    }

    // skulls still in one piece
    for (const s of skulls) {
      if (s.broken || t < s.born) continue;
      const p = sClamp((t - s.born) / .25), sc = (1.35 - .35 * eOutBack(p)) * (s.hit ? 1 + .06 * Math.sin((t - s.hit) * 90) : 1);
      const sz = s.size * sc;
      g.save(); g.globalAlpha = p * endK; g.shadowColor = s.tier.color; g.shadowBlur = Math.min(22 * u, s.size * .12);
      g.drawImage(s.img, s.x - sz / 2, s.y - sz * .5, sz, sz); g.restore();
      // the laser dot finds the forehead, a thin ring closes on it
      if (s.aim !== undefined && !s.hit) {
        const k = sClamp((t - s.aim) / .3), [ix, iy] = spot(s), r = s.size * (.6 - .5 * eOutC(k));
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = sRgba('#ff2a2a', .9 * endK); g.lineWidth = 1.6 * u;
        g.beginPath(); g.arc(ix, iy, r, 0, 6.2832); g.stroke();
        for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; g.beginPath(); g.moveTo(ix + Math.cos(a) * r * .6, iy + Math.sin(a) * r * .6); g.lineTo(ix + Math.cos(a) * r * 1.3, iy + Math.sin(a) * r * 1.3); g.stroke(); }
        const dot = g.createRadialGradient(ix, iy, 0, ix, iy, 7 * u); dot.addColorStop(0, '#ffffff'); dot.addColorStop(.3, '#ff2a2a'); dot.addColorStop(1, 'rgba(255,0,0,0)');
        g.fillStyle = dot; g.beginPath(); g.arc(ix, iy, 7 * u, 0, 6.2832); g.fill(); g.restore();
      }
    }
    // pieces: fly apart; for the ACE they are pulled into the centre and vanish there
    for (const gp of groups) {
      for (const q of gp.sh) {
        const tt = t - q.t0; if (tt < 0) continue;
        let px = gp.x + (q.cx - 128) * gp.k + q.x, py = gp.y + (q.cy - 128) * gp.k + q.y, a = 1, sc = 1;
        if (pull !== null && t > pull) {
          const k = sClamp((t - pull) / .45), e2 = k * k;
          if (q.px === undefined) { q.px = px; q.py = py; }
          px = q.px + (cx - q.px) * e2; py = q.py + (cy - q.py) * e2; q.a += q.va * dt * 3; sc = 1 - k * .8; a = 1 - k * .5;
          if (k >= 1) continue;
        } else {
          q.vy += q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.vx *= Math.exp(-dt * .8);
          a = Math.max(0, 1 - tt / (ace ? 2 : 1.5));
          if (py > H + 100) continue;
        }
        g.save(); g.globalAlpha = a * endK; g.translate(px, py); g.rotate(q.a); g.scale(sc * gp.k, sc * gp.k);
        g.beginPath(); g.moveTo(q.p[0][0], q.p[0][1]); g.lineTo(q.p[1][0], q.p[1][1]); g.lineTo(q.p[2][0], q.p[2][1]); g.closePath();
        g.save(); g.clip(); g.drawImage(gp.img, -q.cx, -q.cy); g.restore();
        if (q.hot && tt < .4) { g.globalAlpha = (1 - tt / .4) * endK; g.strokeStyle = '#ffb347'; g.lineWidth = 2 / gp.k; g.stroke(); }
        g.restore();
      }
    }
    // the big golden skull slams in
    if (big && big.ace) {
      const bt = t - big.t, p = sClamp(bt / .22), sz = Math.min(W, H) * .58 * (2.2 - 1.2 * eOutBack(p)) * (1 + .05 * Math.sin(bt * 7));
      g.save(); g.globalAlpha = Math.min(1, p * 1.5) * endK; g.shadowColor = '#ffb800'; g.shadowBlur = 40 * u;
      g.drawImage(TIER.spr, cx - sz / 2, cy - sz * .5, sz, sz); g.shadowBlur = 0;
      if (bt < .25) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - bt / .25) * endK; g.drawImage(TIER.spr, cx - sz / 2, cy - sz * .5, sz, sz); }
      g.restore();
      if (bt < .9) {                                                    // lightning off the skull
        if (t - boltT > .05) { boltT = t; bolts = Array.from({ length: 7 }, () => { const a = wr(0, 6.2832), pts = []; for (let k = 0; k <= 8; k++) { const r = sz * (.42 + k * .09); const j = k ? wr(-.2, .2) : 0; pts.push([cx + Math.cos(a + j) * r, cy + Math.sin(a + j) * r]); } return pts; }); }
        g.save(); g.globalCompositeOperation = 'lighter';
        for (const [w, col, aa] of [[6 * u, '#ffb800', .35], [1.8 * u, '#fff7d6', 1]]) { g.strokeStyle = sRgba(col, aa * (1 - bt / .9) * endK); g.lineWidth = w; for (const pts of bolts) { g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } }
        g.restore();
      }
    }

    g.globalCompositeOperation = 'lighter';
    for (const f of flashes) {
      const k = (t - f.t) / f.len; if (k < 0 || k > 1) continue;
      const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      if (f.vignette) { gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, sRgba(f.col, .55 * (1 - k) * endK)); }
      else { gr.addColorStop(0, sRgba('#ffffff', (1 - k) * endK)); gr.addColorStop(.3, sRgba(f.col, .7 * (1 - k) * endK)); gr.addColorStop(1, sRgba(f.col, 0)); }
      g.fillStyle = gr; g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    for (const r of rings) {
      const k = (t - r.t) / r.len; if (k < 0 || k > 1) continue;
      g.strokeStyle = sRgba(r.col, (1 - k) * endK); g.lineWidth = r.w * (1 - k) + 1;
      g.beginPath(); g.arc(r.x, r.y, r.speed * eOutC(k) * r.len, 0, 6.2832); g.stroke();
    }
    // bullets: a tracer to the forehead, then on through and off the screen
    for (const b of shots) {
      if (t < b.t0) continue;
      const d = (b.tHit - t) * b.v, x = b.ix - Math.cos(b.ang) * d, y = b.iy - Math.sin(b.ang) * d;
      if (x < -D || x > W + D || y < -D || y > H + D) continue;
      g.globalAlpha = endK; wShell(g, x, y, b.ang, Math.min(D * .35, b.v * .07), '#ffd27a', b.w);
    }
    g.globalAlpha = 1;
    // particles
    for (const p of P) {
      p.age += dt; if (p.age < 0) continue;
      if (p.k === 'i') {                                               // streaks pulled into the centre
        const k = sClamp((t - p.t0) / p.len); if (k <= 0 || k >= 1) continue;
        const e2 = k * k, x = p.x + (p.tx - p.x) * e2, y = p.y + (p.ty - p.y) * e2, x0 = p.x + (p.tx - p.x) * Math.max(0, e2 - .12), y0 = p.y + (p.ty - p.y) * Math.max(0, e2 - .12);
        g.strokeStyle = sRgba(p.c, k * endK); g.lineWidth = p.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
        continue;
      }
      if (p.age > p.life) continue;
      const k = p.age / p.life;
      if (p.k === 's') {
        const ox = p.x, oy = p.y; p.vx *= Math.exp(-dt * p.drag); p.vy = p.vy * Math.exp(-dt * p.drag) + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        g.strokeStyle = sRgba(p.c, (1 - k) * endK); g.lineWidth = p.w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(ox - (p.x - ox) * 1.6, oy - (p.y - oy) * 1.6); g.lineTo(p.x, p.y); g.stroke();
      } else if (p.k === 'm') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 3); p.vy *= Math.exp(-dt * 3);
        const r = p.r * (1 + k * 1.5), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, sRgba(p.c, .35 * (1 - k) * endK)); gr.addColorStop(1, sRgba(p.c, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.2832); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
    for (const p of P) {                                               // solid bits: bone chips and gold confetti
      if (p.age < 0 || p.age > p.life || (p.k !== 'c' && p.k !== 'f')) continue;
      p.vy += (p.k === 'c' ? p.grav : 0) * dt; p.x += p.vx * dt + (p.k === 'f' ? Math.sin(p.age * 4 + p.a) * 30 * u * dt : 0); p.y += p.vy * dt; p.a += p.va * dt;
      if (p.y > H + 20) continue;
      g.save(); g.globalAlpha = (p.k === 'c' ? 1 - p.age / p.life : 1) * endK; g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c;
      if (p.k === 'c') { g.beginPath(); g.moveTo(-p.r, -p.r * .6); g.lineTo(p.r, -p.r * .3); g.lineTo(p.r * .2, p.r); g.closePath(); g.fill(); }
      else g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.age * 6 + p.a)), p.w, p.h * Math.abs(Math.cos(p.age * 6 + p.a)) + .5);
      g.restore();
    }
    // ACE: the five skulls as pips (each lights up when its shot lands)
    if (ace && H > W * 1.2) {                                         // portrait only: no room under the title in landscape
      skulls.forEach((s, i) => {
        if (s.pip === undefined || !big) return;
        const p = sClamp((t - big.t - .35 - i * .07) / .2), gap = 30 * u, x = cx + (i - 2) * gap, sz = 24 * u * eOutBack(p);
        if (p <= 0) return;
        g.save(); g.globalAlpha = endK; g.shadowColor = s.tier.color; g.shadowBlur = 10 * u; g.drawImage(s.tier.spr, x - sz / 2, H * .9 - sz / 2, sz, sz); g.restore();
      });
    }
    // title slams in under the skull, then the weapon / subtitle
    if (big && big.title) {
      const bt = t - big.t - (ace ? .18 : 0); if (bt > 0) {
        const p = sClamp(bt / .16), sc = (2.4 - 1.4 * eOutC(p)) * (ace ? 1 : .8) * Math.min(1, W * .86 / T.w);
        const ty = ace ? cy + Math.min(W, H) * .29 + T.h * sc * .38 : cy + Math.min(W, H) * .32;
        g.save(); g.globalAlpha = Math.min(1, p * 1.4) * endK; g.translate(cx, Math.min(H * .86, ty)); g.scale(sc, sc);
        g.drawImage(T.cv, -T.w / 2, -T.h / 2); g.restore();
        if (sub && bt > .25) {
          g.globalAlpha = sClamp((bt - .25) / .2) * endK; g.font = `700 ${13 * u}px ${SKULL_FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          g.fillStyle = ace ? '#ffe8a8' : '#ffd6d6'; g.fillText(sub.split('').join(' '), cx, Math.min(H * .86, ty) + T.th * sc * .62 + 8 * u);
          g.globalAlpha = 1;
        }
      }
    }
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  let prev = performance.now(), t = 0;
  (function step(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now; t += dt;
    draw(t, dt);
    if (t < dur && !e.cut) requestAnimationFrame(step);
    else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); c.style.display = 'none'; document.body.classList.remove('fx-shake', 'fx-shake2'); done(); }
  })(prev);
}

// preview: /?csfx shows every Counter-Strike 2 reaction (or /?csfx=c_hs for one)
if (new URLSearchParams(location.search).has('csfx')) {
  const only = new URLSearchParams(location.search).get('csfx');
  const demo = [['c_kill', T('ВБИВСТВО!', 'KILL!'), 'AK-47', 1], ['c_hs', 'HEADSHOT!', 'AWP', 1], ['c_dmg', T('ПОПАВ', 'HIT'), '−27 HP', 1],
    ['c_hurt', '−42 HP', '', 1], ['c_flash', T('ЗАСЛІПИЛО!', 'FLASHED!'), '', 2], ['c_burn', T('ГОРИШ!', 'BURNING!'), '', 1],
    ['c_multi', 'DOUBLE KILL', 'M4A1-S', 2], ['c_multi', 'TRIPLE KILL', T('у голову', 'headshot'), 3], ['c_multi', 'QUADRA KILL', 'AK-47', 4],
    ['c_multi', 'ACE!', T('5 вбивств за раунд', '5 kills in one round'), 5], ['c_bomb', T('БОМБУ ЗАКЛАДЕНО', 'BOMB PLANTED'), T('40 секунд', '40 seconds'), 2],
    ['c_defuse', T('РОЗМІНОВАНО', 'BOMB DEFUSED'), '', 2], ['c_boom', T('ВИБУХ!', 'BOOM!'), '', 5], ['c_death', T('ТЕБЕ ВБИЛИ', 'YOU DIED'), '', 1],
    ['c_rwin', T('РАУНД ВИГРАНО', 'ROUND WON'), '7 : 5', 2], ['c_rlose', T('РАУНД ПРОГРАНО', 'ROUND LOST'), '7 : 6', 1],
    ['c_mvp', 'MVP', T('найкращий гравець раунду', 'most valuable player'), 4], ['c_win', T('ПЕРЕМОГА!', 'VICTORY!'), '13 : 9', 4],
    ['c_lose', T('ПОРАЗКА', 'DEFEAT'), '10 : 13', 2], ['c_draw', T('НІЧИЯ', 'DRAW'), '12 : 12', 1]];
  demo.filter(d => !only || d[0] === only).forEach(d => fxQueue.push({ id: 0, kind: d[0], title: d[1], title_en: d[1], sub: d[2], sub_en: d[2], level: d[3], demo: true }));
  setTimeout(playNextFx, 600);
}

// preview: /?csbomb plays a whole bomb: plant, countdown, explosion. /?csbomb=kit|nokit|t says who I am, &left=22 starts later (without the plant), &defuse=6 defuses it then
if (new URLSearchParams(location.search).has('csbomb')) {
  const q = new URLSearchParams(location.search), from = parseFloat(q.get('left') || 0), stop = parseFloat(q.get('defuse') || 0);
  const fx = (kind, uk, en, sub, sub_en) => { fxQueue.push({ id: 0, kind, title: uk, title_en: en, sub, sub_en, level: 2, demo: true }); playNextFx(); };
  Promise.race([window.PDBomb3D ? PDBomb3D.ready : 0, new Promise(ok => setTimeout(ok, 8000))]).then(() => {
    bombTest = true; bombWho = q.get('csbomb') || 'nokit'; bombKit = bombWho === 'kit'; bombEnd = performance.now() / 1000 + (from || 40);
    if (!from) fx('c_bomb', 'БОМБУ ЗАКЛАДЕНО', 'BOMB PLANTED', '40 секунд', '40 seconds');
    bombRaf = requestAnimationFrame(bombFrame);
    (function wait() {
      const v = bombEnd - performance.now() / 1000; if (v > stop) return requestAnimationFrame(wait);
      if (stop) fx('c_defuse', 'РОЗМІНОВАНО', 'BOMB DEFUSED', '', ''); else fx('c_boom', 'ВИБУХ!', 'BOOM!', '', '');
      window.bombWas = { left: Math.max(0, v), at: performance.now() / 1000 }; bombEnd = null; bombTest = false;
    })();
  });
}

// preview: /?lolfx shows every League of Legends reaction (or /?lolfx=l_multi for one)
if (new URLSearchParams(location.search).has('lolfx')) {
  const only = new URLSearchParams(location.search).get('lolfx');
  const demo = [['l_kill', T('ВБИВСТВО!', 'KILL!'), 'Ahri', 1], ['l_first', 'FIRST BLOOD!', T('перша кров матчу твоя · Zed', 'first blood is yours · Zed'), 4],
    ['l_assist', T('ДОПОМОГА', 'ASSIST'), 'Lux', 1], ['l_multi', 'DOUBLE KILL', '', 2], ['l_multi', 'TRIPLE KILL', '', 3], ['l_multi', 'QUADRA KILL', '', 4],
    ['l_multi', 'PENTAKILL!', T('5 вбивств поспіль', '5 kills in a row'), 5], ['l_streak', 'KILLING SPREE', T('серія: 3 вбивств', 'streak: 3 kills'), 2],
    ['l_ace', 'ACE!', T('уся команда суперників загинула', 'the whole enemy team is down'), 4],
    ['l_tower', T('ВЕЖУ ЗНИЩЕНО', 'TURRET DESTROYED'), '', 1], ['l_towerlost', T('ВТРАТИЛИ ВЕЖУ', 'TURRET LOST'), '', 1],
    ['l_inhib', T('ІНГІБІТОР ЗНИЩЕНО', 'INHIBITOR DESTROYED'), '', 2], ['l_inhiblost', T('ВТРАТИЛИ ІНГІБІТОР', 'INHIBITOR LOST'), '', 1],
    ['l_obj', 'INFERNAL DRAKE', T('Вогняний дракон', 'Infernal Drake'), 2, 'Fire'], ['l_obj', 'OCEAN DRAKE', T('Океанський дракон', 'Ocean Drake'), 2, 'Water'],
    ['l_obj', 'MOUNTAIN DRAKE', T('Гірський дракон', 'Mountain Drake'), 2, 'Earth'], ['l_obj', 'CLOUD DRAKE', T('Хмарний дракон', 'Cloud Drake'), 2, 'Air'],
    ['l_obj', 'HEXTECH DRAKE', T('Хекстековий дракон', 'Hextech Drake'), 2, 'Hextech'], ['l_obj', 'CHEMTECH DRAKE', T('Хемтековий дракон', 'Chemtech Drake'), 2, 'Chemtech'],
    ['l_obj', T('ВКРАДЕНО!', 'STOLEN!'), T('Гірський дракон', 'Mountain Drake'), 2, 'Earth'], ['l_baron', 'ELDER DRAGON', T('Старійшина', 'Elder Dragon'), 4, 'Elder'],
    ['l_baron', 'BARON NASHOR', T('Барон Нашор', 'Baron Nashor'), 4, 'baron'], ['l_obj', 'RIFT HERALD', T('Герольд', 'Rift Herald'), 2, 'herald'],
    ['l_objlost', T('ВОРОГ УЗЯВ', 'ENEMY TOOK'), T('Океанський дракон', 'Ocean Drake'), 1, 'Water'], ['l_objlost', T('ВОРОГ УЗЯВ', 'ENEMY TOOK'), T('Барон Нашор', 'Baron Nashor'), 1, 'baron'],
    ['l_death', T('ТЕБЕ ВБИЛИ', 'YOU DIED'), 'Darius', 1],
    ['l_win', T('ПЕРЕМОГА!', 'VICTORY!'), '', 4], ['l_lose', T('ПОРАЗКА', 'DEFEAT'), '', 2]];
  demo.filter(d => !only || d[0] === only || d[4] === only).forEach(d => fxQueue.push({ id: 0, kind: d[0], title: d[1], title_en: d[1], sub: d[2], sub_en: d[2], level: d[3], v: d[4], demo: true }));
  setTimeout(playNextFx, 600);
}

// tap the status line to switch the language (the Android app sets it from its settings instead)
$('status').addEventListener('click', () => { if (DEMO) return; location.search = '?lang=' + PDLang.LANGS[(PDLang.LANGS.indexOf(LANG) + 1) % PDLang.LANGS.length]; });

// preview: open /?fxdemo to see every reaction once
window.testFx = (title, kind = 'multi', level = 3, sub = '') => { fxQueue.push({ id: 0, title, kind, level, sub, title_en: title, sub_en: sub }); playNextFx(); };
if (new URLSearchParams(location.search).has('fxdemo')) {
  [[T('ВБИВСТВО!', 'KILL!'), 'kill', 1], ['FIRST BLOOD!', 'firstblood', 4, T('перша кров матчу твоя', 'first blood is yours')], ['DOUBLE KILL', 'multi', 2],
   ['TRIPLE KILL', 'multi', 3, 'killing spree'], ['ULTRA KILL', 'multi', 4, 'dominating'], ['RAMPAGE!', 'multi', 5, 'mega kill'],
   ['GODLIKE', 'streak', 5, T('серія: 9 вбивств', 'streak: 9 kills')], [T('ТЕБЕ ВБИЛИ', 'YOU DIED'), 'death', 1]].forEach(d => testFx(d[0], d[1], d[2], d[3] || ''));
}

// ---------- World of Tanks: post-battle card (shown once per battle, after the kill effects) ----------
let wotCardSeen = null;
try { wotCardSeen = localStorage.getItem('wotCardSeen'); } catch (e) {}
let wotCardPending = null, wotCardTimer = null;
function handleWotCard(s) {
  const c = [s.wot_card, s.lol_card && Object.assign({ lol: true }, s.lol_card)].find(x => x && x.id !== wotCardSeen);
  if (!c || c.id === wotCardSeen) return;
  wotCardSeen = c.id; try { localStorage.setItem('wotCardSeen', c.id); } catch (e) {}
  if (s.now && s.now - c.t > 90) return;          // too old: the phone was off when it arrived
  wotCardPending = c;
}
function showWotCardWhenFree() {
  if (!wotCardPending || fxBusy || fxQueue.length) return;
  const c = wotCardPending; wotCardPending = null;
  const col = c.result === 'win' ? 'var(--ok)' : c.result === 'lose' ? 'var(--bad)' : 'var(--warn)';
  const res = c.result === 'win' ? T('ПЕРЕМОГА', 'VICTORY') : c.result === 'lose' ? T('ПОРАЗКА', 'DEFEAT') : T('НІЧИЯ', 'DRAW');
  const n = v => (v || 0).toLocaleString(T('uk-UA', 'en-US'));
  const el = $('wotCard'); el.innerHTML = '';
  if (c.lol) return showLolCard(c, el, col, res);
  const box = document.createElement('div'); box.className = 'wc'; box.style.setProperty('--wc', col);
  const head = document.createElement('div'); head.className = 'wcHead';
  [['wcRes', res], ['wcVeh', (c.tier ? ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][c.tier - 1] + ' · ' : '') + (c.vehicle || '')], ['wcMap', c.map || '']]
    .forEach(([cls, txt]) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; head.appendChild(d); });
  box.appendChild(head);
  const grid = document.createElement('div'); grid.className = 'wcGrid';
  [[T('Шкода', 'Damage'), n(c.damageDealt)], [T('Асист', 'Assist'), n(c.assist)], [T('Заблоковано', 'Blocked'), n(c.damageBlockedByArmor)],
   [T('Фраги', 'Kills'), c.kills || 0], [T('Засвічено', 'Spotted'), c.spotted || 0], [T('Досвід', 'XP'), n(c.xp)]]
    .forEach(([l, v]) => { const d = document.createElement('div'); d.className = 'wcCell';
      d.innerHTML = '<div class="l"></div><div class="v"></div>'; d.children[0].textContent = l; d.children[1].textContent = v; grid.appendChild(d); });
  box.appendChild(grid);
  const line = (parts) => { const d = document.createElement('div'); d.className = 'wcLine';
    parts.forEach(([l, v], i) => { const sp = document.createElement('span'); sp.textContent = (i ? '  ·  ' : '') + l + ' ';
      const b = document.createElement('b'); b.textContent = v; d.appendChild(sp); d.appendChild(b); }); box.appendChild(d); };
  line([[T('Твої постріли', 'Your shots'), c.shots || 0], [T('влучань', 'hits'), c.directHits || 0], [T('пробиттів', 'pens'), c.piercings || 0],
        [T('непробиттів', 'no pen'), Math.max(0, (c.directHits || 0) - (c.piercings || 0))]]);
  line([[T('По тобі: влучань', 'Hits on you'), c.directHitsReceived || 0], [T('пробили', 'pens'), c.piercingsReceived || 0],
        [T('непробиття й рикошети', 'no pen & ricochets'), c.noDamageDirectHitsReceived || 0]]);
  el.appendChild(box);
  el.classList.add('on');
  clearTimeout(wotCardTimer); wotCardTimer = setTimeout(() => el.classList.remove('on'), 15000);
}
function showLolCard(c, el, col, res) {
  const box = document.createElement('div'); box.className = 'wc'; box.style.setProperty('--wc', col);
  const head = document.createElement('div'); head.className = 'wcHead';
  const mm = Math.floor((c.duration || 0) / 60), ss = String((c.duration || 0) % 60).padStart(2, '0');
  const mode = ({ CLASSIC: T('Ущелина', "Summoner's Rift"), ARAM: 'ARAM', CHERRY: T('Арена', 'Arena'), PRACTICETOOL: T('Тренування', 'Practice') })[c.mode] || (/^TUTORIAL/.test(c.mode || '') ? T('Навчання', 'Tutorial') : c.mode) || '';
  [['wcRes', res], ['wcVeh', (c.champion || '') + (c.level ? T(' · рів. ', ' · lvl ') + c.level : '')], ['wcMap', mode + ' · ' + mm + ':' + ss]]
    .forEach(([cls, txt]) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; head.appendChild(d); });
  box.appendChild(head);
  const kda = ((c.kills || 0) + (c.assists || 0)) / Math.max(1, c.deaths || 0);
  const grid = document.createElement('div'); grid.className = 'wcGrid';
  [['K/D/A', (c.kills || 0) + '/' + (c.deaths || 0) + '/' + (c.assists || 0)], ['KDA', kda.toFixed(2)],
   [T('Міньйони', 'CS'), c.cs || 0], [T('Мін./хв', 'CS/min'), c.csMin || 0], [T('Участь у вбивствах', 'Kill participation'), c.kp == null ? '–' : c.kp + '%'],
   [T('Огляд', 'Vision'), c.ward || 0]]
    .forEach(([l, v]) => { const d = document.createElement('div'); d.className = 'wcCell';
      d.innerHTML = '<div class="l"></div><div class="v"></div>'; d.children[0].textContent = l; d.children[1].textContent = v; grid.appendChild(d); });
  box.appendChild(grid);
  if ((c.multi || 0) >= 2) {
    const d = document.createElement('div'); d.className = 'wcLine';
    const sp = document.createElement('span'); sp.textContent = T('Найкраще: ', 'Best: ');
    const b = document.createElement('b'); b.textContent = ({ 2: 'DOUBLE KILL', 3: 'TRIPLE KILL', 4: 'QUADRA KILL' })[c.multi] || 'PENTAKILL';
    d.appendChild(sp); d.appendChild(b); box.appendChild(d);
  }
  el.appendChild(box);
  el.classList.add('on');
  clearTimeout(wotCardTimer); wotCardTimer = setTimeout(() => el.classList.remove('on'), 15000);
}
$('wotCard').addEventListener('click', () => $('wotCard').classList.remove('on'));
setInterval(showWotCardWhenFree, 500);

// keep the screen on
async function keepAwake() { try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) {} }
keepAwake(); document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
document.addEventListener('click', () => { if (!DEMO && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); });
