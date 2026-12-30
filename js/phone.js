// The phone: pick a name, a onesie and a team (upright), then a sideways controller that changes shape with every round.
// Messages are explained in net.js. Left thumb moves, right thumb acts, and nothing may ever stay pressed by itself.
import { TEAMS, ANIMALS, SKINS, clamp } from './data.js?v=b82e1a0f';
import { GuestLink, cleanCode } from './link.js?v=b82e1a0f';
import { icon, teamIcon, has, ARROW } from './icons.js?v=b82e1a0f';

const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), now = () => performance.now(), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } }, cls = (el, c, on) => el.classList.toggle(c, !!on), cap = s => s[0].toUpperCase() + s.slice(1), NTH = ['1st', '2nd', '3rd', '4th'], rank = (a, i) => a.filter(v => v > a[i]).length;
const LAN = /^(\d+\.){3}\d+$/.test(location.hostname) && location.hostname !== '127.0.0.1', DROID = /Android/i.test(navigator.userAgent), KEY = 'partypad' + (Q.get('u') || ''), AGAIN = 5 * 3600e3; // LAN: page opened from the Mac's own address, no code needed. AGAIN: how long coming back is automatic
const token = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
const me = { token: token(), name: '', animal: ANIMALS[Math.floor(Math.random() * 12)], skin: 1, team: null, code: '', at: 0, pin: '', pinFor: '', flip: 0 }; try { Object.assign(me, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {} if (!ANIMALS.includes(me.animal)) me.animal = 'panda'; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch {} }; save();
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };

let code = LAN ? 'LAN' : location.hash.length > 5 ? cleanCode(location.hash) : '', view = '', S = null, want = false, asked = null, joinAt = 0, open = null, sheet = null, sure = 0, pend = null;

// ---------- pictures: one per onesie and team, plus a sheet that says where the face is so the skin tone can be mixed in ----------
const pics = new Map(), load = src => { let p = pics.get(src); if (!p) pics.set(src, p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pics.delete(src); no(); }; i.src = src; })); return p; };
const FACE = [170, 140, 124, 104], HEAD = [118, 50, 214, 214], hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), TONE = SKINS.map(s => `rgb(${hex(s).map((v, i) => Math.round(v / hex(SKINS[0])[i] * 255)).join()})`), tmp = Object.assign(document.createElement('canvas'), { width: FACE[2], height: FACE[3] });
async function paint(cv, animal, team, skin, head) {
  const k = [animal, team, skin, head].join(); if (!cv || cv._k === k) return; cv._k = k;
  try {
    const im = await load(`./img/${animal}-${team}.webp`), sk = skin ? await load('./img/skin.webp') : null; if (cv._k !== k) return; const c = cv.getContext('2d'), [sx, sy, sw, sh] = head ? HEAD : [0, 0, 400, 400], z = cv.width / sw; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high'; c.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    if (sk) { const t = tmp.getContext('2d'), [fx, fy, fw, fh] = FACE; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, fw, fh); t.drawImage(sk, ANIMALS.indexOf(animal) * fw, team * fh, fw, fh, 0, 0, fw, fh); t.globalCompositeOperation = 'source-in'; t.fillStyle = TONE[skin]; t.fillRect(0, 0, fw, fh); c.globalCompositeOperation = 'multiply'; c.drawImage(tmp, (fx - sx) * z, (fy - sy) * z, fw * z, fh * z); c.globalCompositeOperation = 'source-over'; }
  } catch { if (cv._k === k) { cv._k = ''; setTimeout(() => cv.isConnected && !cv._k && paint(cv, animal, team, skin, head), 1500); } }
}

// ---------- which way is up. When the page is taller than wide the controller is drawn turned, so a phone with rotation lock can just be held sideways ----------
const F = { W: 0, H: 0, rot: 0, w: 0, h: 0 }, turn = $('turn'), root = document.documentElement.style, typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
function frame() {
  const w = innerWidth, h = innerHeight; if (typing()) return; const rot = h > w ? (me.flip ? 2 : 1) : 0, W = rot ? h : w, H = rot ? w : h; document.body.classList.toggle('wide', w > h * 1.05); document.body.classList.toggle('low', (w > h ? h : h * .62) < 345); root.setProperty('--fw', w + 'px'); root.setProperty('--fh', h + 'px');
  if (F.w === w && F.h === h && F.rot === rot) return; Object.assign(F, { W, H, rot, w, h }); const u = clamp(Math.min(W / 100, H / 47), 4, 10.500), s = turn.style; s.setProperty('--W', W + 'px'); s.setProperty('--H', H + 'px'); s.setProperty('--u', u.toFixed(3) + 'px'); F.u = u; turn.classList.toggle('r1', rot === 1); turn.classList.toggle('r2', rot === 2);
  s.transform = rot === 1 ? `translate(${w}px,0) rotate(90deg)` : rot === 2 ? `translate(0,${h}px) rotate(-90deg)` : 'none'; if (!rot) unhint(); letGo(); measure(); fitHow(); for (const c of cars) c.size();
}
const loc = e => F.rot === 1 ? { x: e.clientY, y: F.w - e.clientX } : F.rot === 2 ? { x: F.h - e.clientY, y: e.clientX } : { x: e.clientX, y: e.clientY }; // a finger on the glass, in the controller's own directions
const settle = () => { frame(); setTimeout(frame, 120); setTimeout(frame, 400); }; addEventListener('resize', settle); addEventListener('orientationchange', settle); addEventListener('focusout', () => setTimeout(() => { scrollTo(0, 0); frame(); }, 60));

// ---------- the onesie wheel: swipe, flick, or use the arrows ----------
const cars = [], mod = (a, n) => ((a % n) + n) % n, N = 12;
class Wheel {
  constructor(el, { team, pick }) {
    this.el = el; this.team = team; this.pick = pick; this.pos = this.to = ANIMALS.indexOf(me.animal); this.cv = ANIMALS.map(() => { const c = document.createElement('canvas'); c.width = c.height = 400; el.append(c); return c; }); cars.push(this);
    el.addEventListener('pointerdown', e => { if (this.id != null) return; this.id = e.pointerId; this.d0 = this.last = this.ax(e); this.p0 = this.pos; this.v = 0; this.t = now(); this.moved = false; cancelAnimationFrame(this.raf); this.raf = 0; });
    this.mv = e => { if (e.pointerId !== this.id) return; const x = this.ax(e), t = now(), dx = x - this.d0; if (Math.abs(dx) > 8) this.moved = true; this.v = this.v * .6 + (x - this.last) / Math.max(4, t - this.t) * .4; this.last = x; this.t = t; this.pos = this.p0 - dx / this.gap; this.draw(); };
    this.up = e => { if (e.pointerId !== this.id) return; this.id = null; if (!this.moved) { const q = this.el.getBoundingClientRect(), a = this.vert ? (this.ax(e) - (F.rot === 1 ? q.top : F.h - q.bottom)) / q.height : (e.clientX - q.left) / q.width; if (a < .32) this.step(-1); else if (a > .68) this.step(1); else this.go(Math.round(this.pos)); return; } if (now() - this.t > 90) this.v = 0; this.go(Math.round(clamp(this.pos - this.v * 130 / this.gap, this.pos - 3, this.pos + 3))); };
    document.addEventListener('pointermove', this.mv); document.addEventListener('pointerup', this.up); document.addEventListener('pointercancel', this.up);
  }
  get vert() { return this.el.closest('#turn') && F.rot; } ax(e) { return this.vert ? loc(e).x : e.clientX; }
  kill() { document.removeEventListener('pointermove', this.mv); document.removeEventListener('pointerup', this.up); document.removeEventListener('pointercancel', this.up); cancelAnimationFrame(this.raf); cars.splice(cars.indexOf(this), 1); }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.s = Math.min(h * 1.04, w * .82, 480); this.gap = Math.max(this.s * .56, w * .34); for (const c of this.cv) c.style.width = c.style.height = this.s + 'px'; this.draw(); }
  step(d) { this.go(Math.round(this.to + d)); } show(a) { const i = ANIMALS.indexOf(a), d = mod(i - this.to + 6, N) - 6; if (d) this.go(this.to + d); }
  go(to) { this.to = to; const a = ANIMALS[mod(to, N)]; if (a !== me.animal) { buzz(8); me.animal = a; save(); this.pick(a); } if (!this.raf) { this.lt = now(); this.raf = requestAnimationFrame(() => this.tick()); } }
  tick() { const t = now(), dt = Math.min(.05, (t - this.lt) / 1000); this.lt = t; this.pos += (this.to - this.pos) * (1 - Math.exp(-15 * dt)); if (Math.abs(this.to - this.pos) < .004) { this.to = this.pos = mod(this.to, N); this.raf = 0; } else this.raf = requestAnimationFrame(() => this.tick()); this.draw(); }
  draw() { if (!this.s) return; this.cv.forEach((c, i) => { const d = mod(i - this.pos + 6, N) - 6, a = Math.abs(d); if (a < 2.300) paint(c, ANIMALS[i], this.team(i), me.skin); if (a > 1.700) { c.style.visibility = 'hidden'; return; } const k = 1 - .47 * Math.min(1, a); c.style.visibility = ''; c.style.zIndex = 10 - Math.round(a * 4); c.style.opacity = a > 1.200 ? (1.700 - a) * 2 : 1; c.style.transform = `translate(-50%,-50%) translate(${(d * this.gap).toFixed(1)}px,${(Math.min(1, a) * this.s * .13).toFixed(1)}px) scale(${k.toFixed(3)})`; }); }
  redo() { this.draw(); }
}

// ---------- the join form ----------
document.querySelectorAll('.ar.l').forEach(b => b.innerHTML = icon('prev')); document.querySelectorAll('.ar.r').forEach(b => b.innerHTML = icon('next'));
const teamBtn = (i, act, sub = '', c = '') => `<button class="tb t${i} ${c}" data-act="${act}" data-v="${i}"><canvas width="152" height="152"></canvas><span>${TEAMS[i].name}<small>${sub}</small></span></button>`, skinDots = () => SKINS.map((s, i) => `<button data-act="skin" data-v="${i}" class="${i === me.skin ? 'sel' : ''}" aria-label="Skin tone ${i + 1}"><i style="--k:${s}"></i></button>`).join('');
const car1 = new Wheel($('car1'), { team: i => me.team ?? i % 4, pick: () => form() }); $('nm').value = me.name;
function form() {
  html($('onz'), cap(me.animal)); html($('skins'), skinDots()); const o = open || [1, 1, 1, 1]; html($('tg'), TEAMS.map((_, i) => teamBtn(i, 'join', o[i] ? '' : 'Full for now', (o[i] ? '' : 'full ') + (want && asked === i ? 'wait' : ''))).join('')); $('tg').querySelectorAll('canvas').forEach((c, i) => paint(c, me.animal, i, me.skin, 1)); cls($('nm'), 'ask', !$('nm').value.trim());
  const st = $('stat'), bad = net === 'nohost', up = net === 'open'; st.className = bad ? 'bad' : up ? '' : 'wait'; html(st, `<i></i><span>${want ? 'Jumping in...' : bad ? 'Can’t find the TV yet. Still looking' : up ? (LAN ? 'Connected' : `Party ${code}. Connected`) : 'Looking for the TV...'}</span>${!LAN && bad ? '<u data-act="code">Other code</u>' : ''}`);
}
const tidy = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 10);
$('nm').addEventListener('input', () => { me.name = tidy($('nm').value); save(); cls($('nm'), 'ask', !me.name); }); $('nm').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('nm').blur(); if (pend != null && me.name) enter(pend); } });
function enter(t) {
  me.name = tidy($('nm').value); if (!me.name) { pend = t; const n = $('nm'); n.classList.remove('nope'); void n.offsetWidth; n.classList.add('nope'); n.focus(); toast('Type your name first'); return; } $('nm').blur(); pend = null; if (open && !open[t]) { toast(`${TEAMS[t].name} are full for now. Try another team`); return; }
  asked = me.team = t; me.code = code; want = true; fresh = true; save(); big(); awake(); if (up) join(); form();
}
/** Android can go full screen and hold the page sideways. iPhones cannot, there the page is simply drawn turned */
function big() { if (!DROID || document.fullscreenElement) return; try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); p && p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch {} }

// ---------- party code ----------
function drawCode() { const v = cleanCode($('cd').value); document.querySelectorAll('.cbs i').forEach((e, k) => { e.textContent = v[k] || ''; cls(e, 'at', k === Math.min(4, v.length)); }); const l = $('last'); l.hidden = !me.code || me.code === 'LAN'; html(l, `Back to party ${esc(me.code)}`); }
$('cd').addEventListener('input', () => { const v = cleanCode($('cd').value); $('cd').value = v; drawCode(); if (v.length === 5) { $('cd').blur(); setCode(v); } });
function setCode(c) { hangUp(); code = c; try { history.replaceState(null, '', '#' + c); } catch {} start(); }
addEventListener('hashchange', () => { const c = cleanCode(location.hash); if (!LAN && c.length === 5 && c !== code) { want = false; S = null; setCode(c); } });
function start() { if (!code) { show('code'); drawCode(); return; } want = !!(me.name && me.team != null && me.code === code && Date.now() - me.at < AGAIN); asked = null; connect(); show(want ? 'pad' : 'form'); }

// ---------- the line to the TV ----------
let ws = null, up = false, net = 'finding', slow = false, heard = 0, tries = 0, lostAt = 0, fresh = false; const send = o => { if (up && ws) try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch {} };
function connect() {
  clearTimeout(connect.t); if (!code || ws) return; let w; try { w = ws = new GuestLink(code); } catch (e) { ws = null; connect.t = setTimeout(connect, 2000); return; } lostAt ||= now();
  w.onstatus = s => { if (w !== ws) return; if (s === 'slow') slow = true; if (s === 'open') slow = false; if (s === 'slow' || s === 'open') s = 'open'; else if ((s === 'finding' || s === 'connecting') && net === 'nohost') return; if (s === 'lost') s = 'finding'; net = s; draw(); };
  w.onopen = () => { if (w !== ws) return; up = true; net = 'open'; heard = now(); tries = 0; lastKey = ''; clk.list.length = 0; for (let i = 0; i < 6; i++) setTimeout(() => w === ws && sync(), i * 170); if (want) join(); draw(); };
  w.onmessage = e => { if (w !== ws || typeof e.data !== 'string') return; heard = now(); let m; try { m = JSON.parse(e.data); } catch { return; } hear(m); };
  w.onclose = () => { if (w !== ws) return; drop(); connect.t = setTimeout(connect, Math.min(2500, 500 + 400 * tries++)); };
}
const stale = () => { up = false; if (S) S.live = false; };
function drop() { ws = null; if (up) lostAt = now(); stale(); if (net !== 'nohost') net = 'finding'; letGo(true); draw(); }
function hangUp() { const w = ws; ws = null; clearTimeout(connect.t); try { w && w.close(); } catch {} stale(); net = 'finding'; slow = false; lostAt = 0; letGo(true); }
const redial = () => { hangUp(); lostAt = now(); connect(); draw(); };
function join() { joinAt = now(); send({ t: 'join', token: me.token, name: me.name || 'Player', animal: me.animal, skin: me.skin, team: me.team }); }
const refresh = () => send({ t: 'team', team: -1 }); // asks the TV to send my screen again (for lines that can lose a message)

// one clock for everyone: the TV's. Keep the trip that was quickest, it is the most honest one
const clk = { off: null, list: [] }, tv = (t = now()) => clk.off == null ? null : t + clk.off, sync = () => send({ t: 'sync', a: +now().toFixed(1) });
function synced(m) { const n = now(), rt = n - m.a; if (!(rt >= 0 && rt < 5000)) return; clk.list.push({ rt, off: m.b - (m.a + n) / 2, n }); while (clk.list.length > 1 && (clk.list.length > 24 || n - clk.list[0].n > 90000)) clk.list.shift(); const b = clk.list.reduce((x, y) => y.rt < x.rt ? y : x); clk.off = b.off; clk.rt = b.rt; }
setInterval(() => { if (!up) return; sync(); if (view === 'form' || view === 'code') send({ t: 'hi' }); if (slow && S && want) refresh(); }, 2200);
setInterval(() => { if (got && up && S && S.wait && !S.rdy && now() - gotAt > 1500) { gotAt = now(); send({ t: 'ready' }); } if (want && up && !S?.live && now() - joinAt > (slow ? 3500 : 2500)) join(); if (up && !document.hidden && now() - heard > (slow ? 10000 : 5500)) redial(); if (view === 'pad' && !up) drawNet(); }, 700);

function hear(m) {
  if (m.t === 'sync') return synced(m);
  if (m.t === 'hi') { open = m.open || open; if (!want) { form(); if (sheet === 'team') drawSheet(); } return; }
  if (m.t === 's') return state(m);
  if (m.t === 'beats') { for (const b of m.list || []) if (!beats.some(o => o.at === b.at && o.k === String(b.k))) beats.push({ at: +b.at, k: String(b.k) }); beats.sort((a, b) => a.at - b.at); return; }
  if (m.t === 'say') { if (hostTry && /host/i.test(m.text)) { me.pin = ''; save(); hostTry = false; return; } toast(m.text, m.ms || 2600); return; }
  if (m.t === 'buzz') { flash(m.k); buzz(m.k === 'bad' ? [90, 50, 90] : m.k === 'big' ? [70, 40, 70, 40, 200] : 45); if (m.k === 'bad') { turn.classList.remove('jolt'); void turn.offsetWidth; turn.classList.add('jolt'); } }
}
let hostTry = false, savedAt = 0;
function state(m) {
  if (!want) return; const was = S; S = m; S.live = true; lostAt = 0; if (!was || !was.live) lastKey = '';
  let hello = 'You’re in! Find yourself on the TV'; if (asked != null && asked !== m.team) { hello = `${TEAMS[asked].name} filled up, so you’re on ${TEAMS[m.team].name}`; if (!fresh) toast(hello, 4500); } else if (!was && fresh && m.animal !== me.animal) hello = `The ${me.animal} was taken, so you’re the ${m.animal}`; else if (was && was.team !== m.team && !was.live) toast(`You're on ${TEAMS[m.team].name} now`, 3500); asked = null; me.team = m.team; if (ANIMALS.includes(m.animal) && !lookT && sheet !== 'look') me.animal = m.animal; if (m.name) me.name = m.name; me.code = code; if (Date.now() - savedAt > 20000 || (was && was.team !== m.team) || !was) { me.at = savedAt = Date.now(); save(); }
  if (view !== 'pad' && view !== 'ren') { show('pad'); if (fresh) { fresh = false; if (F.rot) hint(hello); else toast(hello, 3800); } }
  if (!was && me.pin && me.pinFor === code && !m.host) { hostTry = true; send({ t: 'host', pin: me.pin }); setTimeout(() => hostTry = false, 3000); } if (m.host && !(was && was.host)) { hostTry = false; me.pinFor = code; save(); if (sheet === 'host') drawSheet(); }
  if (!(m.ph === 'intro' && m.wait)) got = false; if (m.paused && !(was && was.paused)) beats.length = 0; // the TV sends them again with new times
  if (was && was.ph !== m.ph) { if ($('toast').textContent.startsWith('You’re in!')) $('toast').classList.remove('on'); if (sheet && sheet !== 'host') close(); if (m.ph === 'lobby' || m.ph === 'result') beats.length = 0; } if (sheet) drawSheet(); draw();
}

// ---------- what is on the screen ----------
let pad = { mode: 'none' }, padKey = '';
const BOTTOM = { result: 1, end: 1, wait: 1, none: 1 };
function padFor() {
  if (!S) return { mode: 'none' }; if (S.ph === 'lobby') return { mode: 'stick', btn: 'JUMP', lobby: true }; if (S.ph === 'result' || S.ph === 'end') return { mode: S.ph };
  const p = S.pad; if (!p || !p.mode) return { mode: 'wait', text: 'Look at the TV!' }; if (p.mode === 'tiles') return { ...p, tiles: (p.tiles || []).filter(t => t && t.k != null).slice(0, 6) }; if (p.mode === 'beat') return { ...p, keys: (p.keys && p.keys.length ? p.keys : ['a']).map(String) }; return p;
}
// a back swipe near the thumbs must not throw anyone out of the game
const guard = () => { try { if (!history.state || !history.state.g) history.pushState({ g: 1 }, ''); } catch {} }; addEventListener('popstate', () => { if (view === 'pad' || view === 'ren') { guard(); if (view === 'ren') show('pad'); else if (sheet) { close(); draw(); } } });
function show(v) { if (view !== v) { if (v === 'pad') guard(); view = v; document.body.className = document.body.className.replace(/\bv-\w+/g, '').trim() + ' v-' + v; cls(document.body, 'playing', v === 'pad'); if (v !== 'pad') letGo(); frame(); if (v === 'form') { car1.size(); setTimeout(() => car1.size(), 60); } measure(); } draw(); }
const mixDark = c => '#' + hex(c).map(v => Math.round(v * .62).toString(16).padStart(2, '0')).join('');
function draw() {
  if (view === 'form') return form(); if (view !== 'pad') return; const T = S ? S.team : me.team ?? 0, was = pad; pad = padFor(); const m = pad.mode, group = m === 'hold' || m === 'tap' ? 'big' : BOTTOM[m] ? 'wait' : m, key = m + '|' + (pad.btn || '') + '|' + (m === 'beat' ? pad.keys.join() : '') + '|' + reading();
  if (key !== padKey) { padKey = key; const keep = was.mode === 'stick' && m === 'stick'; keep ? freeBtns() : letGo(); } // the controls changed under the thumbs: nothing may stay pressed
  const c = `t${T} m-${group} p-${m} ph-${S ? S.ph : 'none'}${pad.lobby ? ' lobby' : ''}${m === 'stick' && !pad.btn ? ' nobtn' : ''}${F.rot === 1 ? ' r1' : F.rot === 2 ? ' r2' : ''}${turn.classList.contains('jolt') ? ' jolt' : ''}`; if (turn.className !== c) { turn.className = c; measure(); }
  if (pad.color && /^#[0-9a-f]{6}$/i.test(pad.color)) { area.style.setProperty('--bc', pad.color); area.style.setProperty('--bs', mixDark(pad.color)); } else { area.style.removeProperty('--bc'); area.style.removeProperty('--bs'); }
  const nm = S ? S.name : me.name, an = S && !lookT ? S.animal : me.animal, sk = S && !lookT ? S.skin : me.skin; paint($('fc'), an, T, sk, 1); html($('wn'), esc(nm)); html($('wt'), `<span class="chip"><i>${teamIcon(T)}</i>${TEAMS[T].name}</span>`);
  $('hostb').hidden = !(S && S.host); cenDraw(T);
  if (m === 'stick') { const L = pad.btn || '', g = $('go'); g.hidden = !L; $('thr').hidden = !pad.lobby; html(g.firstElementChild, esc(L)); html(g.lastElementChild, esc(pad.sub || '')); cls(g, 'w6', L.length === 5 || L.length === 6); cls(g, 'w8', L.length > 6); }
  if (group === 'big') { const L = pad.label || (m === 'hold' ? 'HOLD' : 'TAP'), b = $('bigb'); html(b.querySelector('b'), esc(L)); html(b.querySelector('small'), esc(pad.sub || (m === 'hold' ? 'Press and hold' : 'Tap as fast as you can'))); cls(b, 'w8', L.length > 5); }
  if (m === 'tiles') drawTiles(); if (m === 'beat') beatOn(); if (group === 'wait') drawWait(T, an, sk);
  if (S && S.ph === 'intro') html($('card'), S.wait ? 'Practice while the others get ready' : 'Tap! Your character jumps on the TV'); drawHow(); drawNet();
}
/** how to play, before every round: read it, tap Got it, then practice with the real controls. It can only cover the controls while the TV is waiting */
const CORNER = ['top left', 'top right', 'bottom left', 'bottom right']; let got = false, gotAt = 0, howAt = 0; const reading = () => !!(S && S.live && S.ph === 'intro' && S.wait && !S.rdy && !got && !S.paused && S.game);
function drawHow() {
  const on = reading(), e = $('how'); if (!on) { if (howAt) { howAt = 0; e.classList.remove('on', 'ok'); } return; } const g = S.game, st = (g.steps && g.steps.length ? g.steps : [g.how]).slice(0, 3);
  html(e, `<div class="hw"><div class="hf"><small>${g.split ? `Your team plays in the <u>${CORNER[S.team]}</u> of the TV` : `Round ${S.round} of ${S.rounds}`}</small><h1>${esc(g.title)}</h1><ol>${st.map((t, i) => `<li><i>${i + 1}</i><span>${esc(t)}</span></li>`).join('')}</ol></div></div><div class="hb">${S.host ? `<button class="b pill gold" data-act="host">${icon('host')}Host</button>` : ''}<button class="rnd" data-act="ready"><b>Got it!</b></button></div>`);
  if (!howAt) { const t = howAt = now(); e.classList.add('on'); setTimeout(() => { if (howAt === t) e.classList.add('ok'); }, 1300); } fitHow(); // the button wakes up a moment later, so a thumb that was still jumping cannot skip the card
}
function fitHow() { const e = $('how').querySelector('.hw'); if (!e || !reading()) return; const f = e.firstElementChild; for (const k of [1.450, 1.350, 1.250, 1.150, 1.070, 1, .93, .86, .79, .72, .65, .58]) { const z = F.u * k; f.style.fontSize = z.toFixed(2) + 'px'; if (f.offsetHeight <= e.clientHeight && f.scrollWidth <= e.clientWidth + 1 && f.querySelector('h1').offsetHeight < z * 8 && [...f.querySelectorAll('span')].every(t => t.offsetHeight < z * 10.500)) break; } } // as big as it goes: title on one line, each step on two at most
function ready() { if (!$('how').classList.contains('ok')) return; got = true; gotAt = now(); send({ t: 'ready' }); draw(); }
function cenDraw(T) {
  let h = ''; if (!S) h = ''; else if (S.paused) h = '<span class="ttl">Paused</span>'; else if (S.ph === 'lobby') h = `<button class="b pill" data-act="look">${icon('look')}Onesie</button><button class="b pill" data-act="team">${icon('team')}Team</button>`;
  else if (S.ph === 'end') h = '<span class="ttl">That’s the show!</span>'; else if (S.note && S.ph === 'play') h = `<span class="note ${S.note.length > 26 ? 'long' : ''}">${esc(S.note)}</span>`; else if (S.game && (S.ph === 'play' || S.ph === 'intro')) h = `<span class="rem ${S.game.how.length > 44 ? 'long' : ''}">${esc(S.game.how)}</span>`; else h = `<span class="ttl"><small>Round ${S.round} of ${S.rounds}</small>${esc(S.game ? S.game.title : '')}</span>`; html($('cen'), h);
}
// how a round went: a wink, not a lecture. Picked by round so it does not change while you read it
const WINK = [['Easy. Almost rude.', 'Somebody practiced.', 'Save some points for the others!', 'Who let them be this good?'], ['So close it hurts.', 'Second is just shy first.', 'One more snack and you had it.'], ['Bronze is a warm color.', 'It’s called a comeback story.', 'Blame the phone.'], ['The onesie looked great though.', 'Saving energy, very smart.', 'Everyone loves an underdog.', 'It was the lag. Sure.']];
function drawWait(T, an, sk) {
  const w = $('pwait'), m = pad.mode; let k, h, crown = false, win = false;
  if (m === 'result' || m === 'end') {
    const sc = S.sc || [0, 0, 0, 0], pts = S.pts, pl = pts ? rank(pts, T) : 0, over = rank(sc, T), ord = [0, 1, 2, 3].sort((a, b) => sc[b] - sc[a]); crown = over === 0 && sc[T] > 0; win = m === 'end' ? over === 0 : !!(S.won && S.won[T]);
    const board = `<div class="lb">${ord.map(i => `<div class="lr t${i} ${i === T ? 'me' : ''}"><span>${NTH[rank(sc, i)]}</span><i>${teamIcon(i)}</i><div class="nm">${TEAMS[i].name}${rank(sc, i) === 0 && sc[i] > 0 ? icon('crown') : ''}</div><strong>${sc[i]}</strong></div>`).join('')}</div>`;
    h = m === 'end' ? `<div class="wt"><b class="${win ? 'big' : ''}">${win ? 'Champions!' : `${NTH[over]} place`}</b><p>${win ? 'Take a bow, then look up for the awards' : 'Look up, the silly awards are next'}</p>${board}</div>` : `<div class="wt"><b>${win ? 'You won it!' : `${NTH[pl]} place`} <em>+${pts ? pts[T] : 0}</em></b><p>${WINK[pl][(S.round || 0) % WINK[pl].length]}</p>${board}</div>`;
  } else if (m === 'wait') { const t = pad.text || 'Hang on'; h = `<div class="wt ${t.length > 22 ? 'lg' : ''}"><b>${esc(t)}</b>${pad.sub ? `<p>${esc(pad.sub)}</p>` : ''}</div>`; } else h = '';
  const conf = win ? `<div class="cf">${Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;background:${TEAMS[T][i % 2 ? 'light' : 'color']};animation-delay:${(i * .13 % .9).toFixed(2)}s"></i>`).join('')}</div>` : ''; k = m === 'none' ? '' : `<div class="panel">${conf}<div class="pic ${win ? 'win' : ''}" style="--cy:${T === 0 ? 8 : { bunny: 1, reindeer: 6, dragon: 14, shark: 14, dino: 15 }[an] ?? 17}">${crown ? `<span class="crw">${icon('crown')}</span>` : ''}<canvas width="400" height="400"></canvas></div>`;
  if (w._k !== k) { w._k = k; w.innerHTML = k && k + '<div class="tx"></div></div>'; }
  if (k) { html(w.querySelector('.tx'), h); paint(w.querySelector('canvas'), an, T, sk); }
}
function drawNet() {
  const n = $('net'), gone = view === 'pad' && (!up || !S || !S.live), pz = S && S.live && S.paused && !gone; cls(n, 'on', gone || pz); cls(n, 'pz', pz); if (!gone && !pz) { n._h = ''; n.innerHTML = ''; return; } let h; const long = lostAt && now() - lostAt > 9000;
  if (pz) h = `<h1>Paused</h1><p>Snack break. We’ll keep your spot.</p>${S.host ? '<div class="bs"><button class="b go" data-act="cmd" data-v="pause">Keep going</button></div>' : ''}`;
  else if (up) h = '<h1>Jumping in...</h1><p>Finding your spot on the TV</p>'; else if (!long) h = `<h1>${S ? 'Coming back...' : 'Finding the TV...'}</h1><p>Hold on, this fixes itself in a few seconds</p>`;
  else h = `<h1>Can’t find the TV</h1><p>Still trying. Check that your phone has internet.</p><div class="bs"><button class="b go" data-act="retry">Try now</button>${LAN ? '' : '<button class="b" data-act="code">Other code</button>'}</div>`;
  if (n._h !== h) { n._h = h; n.innerHTML = `<div><canvas width="400" height="400"></canvas><div>${h}</div></div>`; paint(n.querySelector('canvas'), me.animal, me.team ?? 0, me.skin); }
}
let toastT; function toast(t, ms = 1800) { if ($('how')?.classList.contains('on')) return; for (const e of [$('toast'), $('toast1')]) { e.textContent = t; e.classList.add('on'); } clearTimeout(toastT); toastT = setTimeout(() => { $('toast').classList.remove('on'); $('toast1').classList.remove('on'); }, ms); }
function flash(k) { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = ['ok', 'bad', 'big'].includes(k) ? k : 'ok'; }
document.querySelector('#hint .ph').innerHTML = icon('phone'); let hintT, after = ''; function hint(t) { after = t; cls($('hint'), 'on', true); clearTimeout(hintT); hintT = setTimeout(unhint, 4200); } function unhint() { if (!$('hint').classList.contains('on')) return; clearTimeout(hintT); cls($('hint'), 'on', false); toast(after, 3800); } $('hint').addEventListener('pointerup', unhint);

// ---------- picture buttons. Changed in place, so a tile never disappears from under a finger for no reason ----------
const FALL = ['#ff6b7f', '#4fa9ff', '#ffb52e', '#41c481', '#a77be8', '#ff8a4f'], box = $('ptiles');
function drawTiles() {
  const L = pad.tiles, key = L.map(t => t.k).join('|'); if (box._k !== key) { box._k = key; box.className = 'pd n' + L.length; box.innerHTML = L.length ? L.map(() => '<div class="tl"></div>').join('') : '<p class="none">Get ready!</p>'; }
  L.forEach((t, i) => { const e = box.children[i], pic = ANIMALS.includes(t.icon) ? 'an' : has(t.icon) ? 'ic' : '', col = t.color || (pic === 'ic' ? '' : FALL[i % 6]); e.dataset.k = t.k; html(e, (pic === 'ic' ? icon(t.icon) : pic ? '<canvas class="ic" width="200" height="200"></canvas>' : '') + (t.label ? `<b>${esc(t.label)}</b>` : '')); if (pic === 'an') paint(e.querySelector('canvas'), t.icon, S.team, 0, 1); cls(e, 'tx', !pic || !!t.color); cls(e, 'lg', (t.label || '').length > 16); cls(e, 'off', t.off); cls(e, 'hot', t.hot && !t.off); if (col) { e.style.setProperty('--c', col); e.style.setProperty('--s', /^#[0-9a-f]{6}$/i.test(col) ? mixDark(col) : '#33264d'); } else { e.style.removeProperty('--c'); e.style.removeProperty('--s'); } });
  const a = box.children[0]; if (L.length && a) { box.style.setProperty('--th', a.clientHeight + 'px'); for (const e of box.children) cls(e, 'rw', L.length > 3 && e.clientWidth > e.clientHeight * 1.7); }
}

// ---------- fingers ----------
const area = $('area'), base = $('base'), knob = $('knob'), glow = $('glow'), st = { id: null, cx: 0, cy: 0, r: 75, px: 0, py: 0, x: 0, y: 0 }, held = new Map(), alive = new Set(), DEAD = .1, FULL = .55; let raf = 0, lastKey = '', lastSend = 0, sendT = 0, presses = 0;
html(knob, '<svg viewBox="0 0 100 100"><circle cx="34" cy="50" r="6.500" fill="#33264d"/><circle cx="66" cy="50" r="6.500" fill="#33264d"/><circle cx="36.500" cy="47.500" r="2.300" fill="#fff"/><circle cx="68.500" cy="47.500" r="2.300" fill="#fff"/><ellipse cx="23" cy="60" rx="6.500" ry="4" fill="#ff5f7d" opacity=".55"/><ellipse cx="77" cy="60" rx="6.500" ry="4" fill="#ff5f7d" opacity=".55"/><path d="M42 60c2 4 6 4 8 0 2 4 6 4 8 0" fill="none" stroke="#33264d" stroke-width="3.400" stroke-linecap="round"/></svg>'); html($('thr').firstElementChild, icon('snow')); html($('fm'), icon('menu')); html($('find'), icon('find') + 'Where am I?'); html($('hostb'), icon('host') + 'Host');
const stamp = e => { const n = now(), t = e.timeStamp; return t > n - 400 && t <= n ? t : n; }; // when the finger really landed
function flush(force) {
  const a = [...held.values()].includes('a') ? 1 : 0, x = +st.x.toFixed(2), y = +st.y.toFixed(2), k = x + ',' + y + ',' + a, n = now(); if (k === lastKey && !force) return; const [, , pa] = lastKey.split(','), edge = force || +(pa || 0) !== a || (!x && !y); clearTimeout(sendT); const gap = slow ? 125 : 40;
  if (!edge && n - lastSend < gap) { sendT = setTimeout(flush, gap - (n - lastSend) + 1); return; } if (!up || !S) return; lastKey = k; lastSend = n; send(`{"t":"i","x":${x},"y":${y},"a":${a},"n":${presses}}`);
  if (slow && +(pa || 0) !== a) send('{"t":"-"}'); // the slow road only keeps the newest stick message: this keeps a quick tap from being folded away
  if (edge && !force) { clearTimeout(flush.r); flush.r = setTimeout(() => flush(true), slow ? 400 : a ? 45 : 160); } // say it once more, in case the air swallowed it
}
setInterval(() => { if (st.x || st.y || held.size) flush(true); }, 1000);
function measure() { const q = base.getBoundingClientRect(); if (!q.width) return; st.cx = q.x + q.width / 2; st.cy = q.y + q.height / 2; st.r = base.offsetWidth / 2; if (st.id != null) aim(); }
/** the base never moves: the direction is always "thumb minus the middle of the base" */
function aim() {
  raf = 0; if (st.id == null) return; let dx = st.px - st.cx, dy = st.py - st.cy; if (F.rot === 1) [dx, dy] = [dy, -dx]; else if (F.rot === 2) [dx, dy] = [-dy, dx];
  const d = Math.hypot(dx, dy), n = Math.min(1, d / st.r), t = clamp((n - DEAD) / (FULL - DEAD), 0, 1), v = t * (.7 + .3 * t), ux = d ? dx / d : 0, uy = d ? dy / d : 0; st.x = ux * v; st.y = -uy * v; knob.style.transform = `translate(${(ux * n * st.r * .8).toFixed(1)}px,${(uy * n * st.r * .8).toFixed(1)}px)`; glow.style.transform = `rotate(${Math.atan2(uy, ux).toFixed(3)}rad)`; glow.style.opacity = v.toFixed(2); flush();
}
function stickOff() { st.id = null; st.x = st.y = 0; if (raf) cancelAnimationFrame(raf); raf = 0; knob.style.transform = 'translate(0px,0px)'; glow.style.opacity = 0; flush(); }
const freeBtns = () => { held.clear(); for (const b of area.querySelectorAll('.on')) b.classList.remove('on'); flush(); };
function letGo(quiet) { alive.clear(); acts.clear(); held.clear(); for (const b of turn.querySelectorAll('.on:not(.toast,#net,#sheet,#how)')) b.classList.remove('on'); if (quiet) { lastKey = '0,0,0'; clearTimeout(sendT); clearTimeout(flush.r); } stickOff(); }
const press = (k, t) => { const at = tv(t); send(at == null ? { t: 'b', k } : { t: 'b', k, at: Math.round(at) }); }, off = (el, q) => { const b = el.offsetWidth / 2, x = el.offsetLeft + b, y = el.offsetTop + b + area.offsetTop; return Math.hypot(q.x - x, q.y - y) - b; };
area.addEventListener('pointerdown', e => {
  if (e.target.closest('[data-act]') || view !== 'pad' || !S) return; const q = loc(e), m = pad.mode, t = stamp(e); alive.add(e.pointerId);
  if (m === 'stick') {
    if (st.id != null && !alive.has(st.id)) stickOff(); if (q.x < F.W * (pad.btn ? .46 : .6)) { if (st.id != null) return; if (!st.r) measure(); st.id = e.pointerId; st.px = e.clientX; st.py = e.clientY; measure(); aim(); return; }
    if (!pad.btn) return; if (pad.lobby && off($('thr'), q) < off($('go'), q)) { held.set(e.pointerId, 'throw'); $('thr').classList.add('on'); buzz(10); press('throw', t); return; } held.set(e.pointerId, 'a'); presses++; $('go').classList.add('on'); buzz(10); flush();
  } else if (m === 'hold') { held.set(e.pointerId, 'a'); presses++; $('bigb').classList.add('on'); buzz(10); flush(); }
  else if (m === 'tap') { held.set(e.pointerId, 't'); const b = $('bigb'); b.classList.add('on'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); buzz(12); press('a', t); ripple(q); }
  else if (m === 'tiles') { const el = e.target.closest('.tl'); if (!el) return; if (el.classList.contains('off')) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; } held.set(e.pointerId, el); el.classList.add('on'); buzz(12); press(el.dataset.k, t); }
  else if (m === 'beat') { const z = zone(q.x); held.set(e.pointerId, 'z' + z.k); z.at = now(); hit(z, t); }
});
function ripple(q) { const b = $('bigb'), u = document.createElement('u'); u.style.left = q.x - b.offsetLeft + 'px'; u.style.top = q.y - area.offsetTop - b.offsetTop + 'px'; b.append(u); setTimeout(() => u.remove(), 460); while (b.querySelectorAll('u').length > 8) b.querySelector('u').remove(); }
document.addEventListener('pointermove', e => { if (e.pointerId !== st.id) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents().pop() || e : e; st.px = l.clientX; st.py = l.clientY; if (!raf) raf = requestAnimationFrame(aim); });
function lift(e) {
  alive.delete(e.pointerId); if (e.pointerId === st.id) stickOff(); const k = held.get(e.pointerId); if (k === undefined) return; held.delete(e.pointerId); const left = [...held.values()].includes(k);
  if (k === 'throw') $('thr').classList.remove('on'); else if (k === 'a') { if (!left) { $('go').classList.remove('on'); $('bigb').classList.remove('on'); } flush(); } else if (k === 't') { if (!left) $('bigb').classList.remove('on'); } else if (k.classList && !left) k.classList.remove('on');
}
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, lift);
document.addEventListener('touchend', e => { if (!e.touches.length && (st.id != null || held.size)) setTimeout(() => { if (!alive.size && (st.id != null || held.size)) letGo(); }, 80); }, { passive: true }); // no fingers on the glass means nothing is held
document.addEventListener('touchcancel', () => letGo(), { passive: true });

// ---------- moves to the beat, judged right here so the answer comes at once ----------
const beats = [], cv = $('pbeat'), HUE = { 0: '#ff6b9d', 1: '#ffb52e', 2: '#41c481', 3: '#4fa9ff' }, ROT = { 0: 0, 1: 180, 2: 90, 3: -90 }, AP = new Path2D(ARROW), LEAD = 1600, PERFECT = 160, GOOD = 340; let braf = 0, zones = [], pops = [];
function zoneSet() { const k = pad.keys || ['a'], four = k.length === 4 && ['0', '1', '2', '3'].every(v => k.includes(v)), ord = four ? ['0', '3', '2', '1'] : k; if (zones.map(z => z.k).join() !== ord.join()) { zones = ord.map(v => ({ k: v, at: 0, ok: 0 })); } }
const zone = x => { zoneSet(); return zones[clamp(Math.floor(x / F.W * zones.length), 0, zones.length - 1)]; };
function hit(z, t) {
  const T = tv(t); press(z.k, t); if (T == null) return; let b = null, bd = 1e9; for (const o of beats) if (!o.r && o.k === z.k && Math.abs(o.at - T) < bd) { b = o; bd = Math.abs(o.at - T); }
  if (bd <= GOOD) { b.r = bd <= PERFECT ? 'perfect' : 'good'; z.ok = now(); buzz(b.r === 'perfect' ? 28 : 12); say(z, b.r === 'perfect' ? 'PERFECT!' : 'GOOD', b.r === 'perfect' ? '#ffdf5e' : '#fff', b.r); } else if (b && b.at - T < 750 && b.at > T) say(z, 'TOO SOON', '#ffd6e4');
}
const say = (z, text, c, kind) => { for (const p of pops) p.text = ''; pops.push({ z, text, c, kind, t: now() }); if (pops.length > 8) pops.shift(); };
function beatOn() { zoneSet(); if (!braf) braf = requestAnimationFrame(beatDraw); }
function beatDraw() {
  braf = 0; if (pad.mode !== 'beat' || view !== 'pad') return; braf = requestAnimationFrame(beatDraw); const d = Math.min(2, devicePixelRatio || 1), w = area.clientWidth, h = area.clientHeight, u = F.u, W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const c = cv.getContext('2d'), n = now(), T = tv(n); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  while (beats.length && T != null && beats[0].at < T - 1500) beats.shift(); const intro = S && S.ph === 'intro';
  for (const b of beats) if (!b.r && T != null && b.at < T - GOOD) { b.r = 'miss'; const z = zones.find(z => z.k === b.k); z && say(z, 'MISS', '#d9c8ec'); }
  const txt = (s, x, y, z, col) => { c.font = `800 ${z}px "Baloo 2",system-ui`; c.lineWidth = z * .24; c.strokeStyle = '#33264d'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }, ring = (x, y, r, lw, col) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 6.2832); c.lineWidth = lw; c.strokeStyle = col; c.stroke(); }, disc = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = col; c.fill(); }, arrow = (k, x, y, r, col) => { c.save(); c.translate(x, y); c.rotate(ROT[k] * Math.PI / 180); c.scale(r / 32, r / 32); c.translate(-32, -32); c.fillStyle = col; c.fill(AP); c.restore(); };
  const one = zones.length === 1, tc = TEAMS[S ? S.team : 0], pop = (z, x, y) => { for (const p of pops) if (p.z === z) { const a = (n - p.t) / 620; if (a > 1) continue; if (p.kind) { c.globalAlpha = 1 - a; ring(x, y, z.R * (1 + a * .9), u * 1.600 * (1 - a) + 1, p.c); c.globalAlpha = 1; } } };
  if (one) {
    // one key: rings close in on the big button. Press when a ring touches it
    const z = zones[0], x = w / 2, y = h * (intro ? .62 : .52), R = z.R = Math.min(h * .29, w * .2), down = held.size && n - z.at < 160 ? .95 : 1, far = Math.min(w * .52, R * 3.300);
    for (const b of beats) { if (b.r || T == null) continue; const e = (b.at - T) / LEAD; if (e > 1 || e < -.22) continue; const q = Math.max(0, e), near = clamp(1 - Math.abs(b.at - T) / PERFECT, 0, 1); c.globalAlpha = e > .8 ? (1 - e) * 5 : e < 0 ? 1 + e * 4 : 1; ring(x, y, R + q * (far - R) + u * .8, u * 2.600, '#33264d'); ring(x, y, R + q * (far - R) + u * .8, u * 1.700, near > 0 ? '#ffdf5e' : '#fff'); c.globalAlpha = 1; }
    const ok = n - z.ok < 220; disc(x, y + u * 1.600, R * down, tc.dark); disc(x, y, R * down, ok ? '#ffdf5e' : area.style.getPropertyValue('--bc') || tc.color); ring(x, y, R * down - u * .7, u * 1.100, 'rgba(255,255,255,.7)'); txt(pad.label || 'TAP', x, y + u * .6, Math.min(R * .62, R * 2.700 / (pad.label || 'TAP').length), '#fff'); pop(z, x, y); if (intro) return; for (const p of pops) if (n - p.t < 620) txt(p.text, x + (w * .33), y - u * 4 - (n - p.t) / 60, u * (p.kind ? 5.200 : 4), p.c); return;
  }
  // four keys: moves fall down four wide lanes. Anywhere in the lane counts
  const m = u * 1.400, lw = w / zones.length, ty = h * (intro ? .72 : .62), R = Math.min(lw * .33, h * .17), top = -R; zones.forEach((z, i) => {
    const x = lw * (i + .5), col = HUE[z.k] || tc.color; z.R = R; const lit = Math.max(0, 1 - (n - z.at) / 260); c.beginPath(); c.roundRect ? c.roundRect(i * lw + m / 2, u * 1.200, lw - m, h - u * 3.600, u * 3.500) : c.rect(i * lw + m / 2, u * 1.200, lw - m, h - u * 3.600); c.fillStyle = 'rgba(255,250,243,.9)'; c.fill(); if (lit) { c.globalAlpha = lit * .55; c.fillStyle = col; c.fill(); c.globalAlpha = 1; }
    disc(x, ty, R, '#fff'); ring(x, ty, R, u * 1.100, col); arrow(z.k, x, ty, R * .82, col); if (n - z.ok < 200) { disc(x, ty, R * 1.120, '#ffdf5e'); arrow(z.k, x, ty, R * .9, '#fff'); }
    for (const b of beats) { if (b.k !== z.k || T == null || (b.r && b.r !== 'miss')) continue; const e = (b.at - T) / LEAD; if (e > 1.050 || e < -.3) continue; const yy = ty - e * (ty - top); c.globalAlpha = b.r === 'miss' ? .25 : 1; disc(x, yy + u * .9, R * .96, mixDark(col)); disc(x, yy, R * .96, col); ring(x, yy, R * .82, u * .6, 'rgba(255,255,255,.75)'); arrow(z.k, x, yy, R * .8, '#fff'); c.globalAlpha = 1; }
    pop(z, x, ty); for (const p of pops) if (p.z === z && n - p.t < 620) txt(p.text, clamp(x, w * .13, w * .87), ty - R - u * 3 - (n - p.t) / 50, Math.min(u * 4.400, lw * .24), p.c);
  });
}

// ---------- sheets over the controller ----------
let car2 = null, lookT = 0, pin = '';
function openSheet(k) { letGo(); $('toast').classList.remove('on'); sheet = k; pin = ''; sure = 0; drawSheet(true); $('sheet').classList.add('on'); if (k === 'look') { car2 = new Wheel($('car2'), { team: () => S ? S.team : 0, pick: looked }); car2.size(); heads(); } }
function close() { if (!sheet) return; if (car2) { car2.kill(); car2 = null; } if (lookT) sendLook(); if (S && twin(me.animal)) { me.animal = S.animal; save(); } sheet = null; $('sheet').classList.remove('on'); $('sheet').innerHTML = ''; $('sheet')._h = ''; }
const head = (t, b = '') => `<header><h1>${t}</h1>${b}<button class="b red" data-act="close">${sheet === 'look' ? 'Done' : 'Close'}</button></header>`, mb = (ic, label, act, v = '', c = '') => `<button class="b ${c}" data-act="${act}" data-v="${v}">${icon(ic)}<span>${label}</span></button>`;
function drawSheet(first) {
  const s = $('sheet'), T = S ? S.team : 0, ph = S ? S.ph : 'lobby', still = ph === 'lobby' || ph === 'end'; let h = '';
  if (sheet === 'menu') { const L = [mb('pen', 'Change name', 'ren')]; if (still) L.push(mb('look', 'Onesie', 'look'), mb('team', 'Team', 'team')); if (F.rot) L.push(mb('flip', 'Flip screen', 'flip')); L.push(mb('host', 'Host', 'host'), mb('leave', sure ? 'Really leave?' : 'Leave', 'leave', '', sure ? 'gold' : '')); h = head(S ? esc(S.name) : 'Menu') + `<div class="mg" style="--n:${L.length}">${L.join('')}${slow ? '<div class="slow">Slow connection. Switching between Wi-Fi and cell data can help. <u data-act="reload">Try again</u></div>' : ''}</div>`; }
  if (sheet === 'team') { const o = (S && S.open) || [1, 1, 1, 1]; h = head('Pick a team') + `<div class="tg4">${TEAMS.map((_, i) => teamBtn(i, 'setteam', i === T ? 'Your team' : o[i] ? '' : 'Full for now', i === T ? 'mine' : o[i] ? '' : 'full')).join('')}</div>`; }
  if (sheet === 'look') { if (!first) return heads(); h = head('Pick your onesie') + `<div class="lk t${T}"><div class="who"><div class="car" id="car2"></div><button class="ar l" data-act="prev" aria-label="Previous">${icon('prev')}</button><button class="ar r" data-act="next" aria-label="Next">${icon('next')}</button></div><div class="rt"><div class="hd" id="hd">${ANIMALS.map(a => `<button data-act="an" data-v="${a}" aria-label="${cap(a)}"><canvas width="120" height="120"></canvas></button>`).join('')}</div><div class="skins" id="sk2">${skinDots()}</div></div></div>`; }
  if (sheet === 'host') { const go = { lobby: 'Start the show', intro: 'Skip the intro', play: 'End this round', result: 'Next round', end: 'Next award' }[ph], sk = ph === 'play' || ph === 'intro' || ph === 'result' || ph === 'end';
    h = S && S.host ? head('Host') + `<div class="mg" style="--n:4">${mb(ph === 'lobby' ? 'play' : 'skip', go, 'cmd', 'next', 'go')}${mb(S.paused ? 'play' : 'pause', S.paused ? 'Keep going' : 'Pause', 'cmd', 'pause')}${mb('replay', 'Replay round', 'cmd', 'replay', sk && ph !== 'end' ? '' : 'dim')}${mb('trophy', sure === 'end' ? 'End it now?' : 'Awards', 'cmd', 'end', sure === 'end' ? 'gold' : ph === 'end' ? 'dim' : '')}</div>` : head('Host code') + `<div class="kp"><div><div class="pn">${[0, 1, 2, 3].map(i => `<i>${pin[i] || ''}</i>`).join('')}</div><p>Press P on the Mac to see the code</p></div><div class="ks">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button class="b" data-act="key" data-v="${n}">${n}</button>`).join('')}<button class="b" data-act="key" data-v="x" aria-label="Delete">${icon('del')}</button></div></div>`; }
  html(s, h); if (sheet === 'team') s.querySelectorAll('canvas').forEach((c, i) => paint(c, me.animal, i, me.skin, 1));
}
function heads() { const h = $('hd'); if (!h) return; [...h.children].forEach((b, i) => { cls(b, 'sel', ANIMALS[i] === me.animal); cls(b, 'used', twin(ANIMALS[i])); paint(b.firstChild, ANIMALS[i], S ? S.team : 0, me.skin, 1); }); html($('sk2'), skinDots()); }
const twin = a => !!(S && S.used && S.used.includes(a)); // a teammate already wears it
function looked() { heads(); clearTimeout(lookT); lookT = 0; if (twin(me.animal)) return toast(`A teammate is the ${me.animal}. Pick another one`, 2200); lookT = setTimeout(sendLook, 900); } const sendLook = () => { clearTimeout(lookT); lookT = 0; send({ t: 'look', animal: me.animal, skin: me.skin }); if (S) { S.animal = me.animal; S.skin = me.skin; } draw(); }; // the TV drops you in again with every change, so only send where you stopped
function act(a, v, el) {
  if (a === 'prev' || a === 'next') return (car2 || car1).step(a === 'prev' ? -1 : 1); if (a === 'skin') { me.skin = +v; save(); if (car2) { car2.redo(); looked(); } else { car1.redo(); form(); } return; } if (a === 'join') return enter(+v); if (a === 'an') { car2 && car2.show(v); return; }
  if (a === 'lastcode') return setCode(me.code); if (a === 'code') { want = false; S = null; close(); hangUp(); code = ''; $('cd').value = ''; try { history.replaceState(null, '', location.pathname + location.search); } catch {} show('code'); drawCode(); return; } if (a === 'retry') return redial(); if (a === 'ready') return ready(); if (a === 'reload') return location.reload();
  if (a === 'menu') return S && S.live && up && openSheet('menu'); if (a === 'host') return openSheet('host'); if (a === 'look' || a === 'team') return openSheet(a); if (a === 'close') { close(); draw(); return; }
  if (a === 'find') { if (el.classList.contains('cool')) return; el.classList.add('cool'); setTimeout(() => el.classList.remove('cool'), 2600); send({ t: 'find' }); return; }
  if (a === 'setteam') { const t = +v; if (S && t !== S.team) { if (S.open && !S.open[t]) return toast(`${TEAMS[t].name} are full for now`); send({ t: 'team', team: t }); } close(); draw(); return; }
  if (a === 'flip') { me.flip = me.flip ? 0 : 1; save(); close(); frame(); draw(); return; } if (a === 'ren') { close(); $('nm2').value = me.name; show('ren'); $('nm2').focus(); return; } if (a === 'renx') { $('nm2').blur(); show('pad'); return; } if (a === 'renok') { const n = tidy($('nm2').value); $('nm2').blur(); if (n && n !== me.name) { me.name = n; save(); join(); if (S && S.ph === 'lobby') send({ t: 'look', animal: me.animal, skin: me.skin }); } show('pad'); return; }
  if (a === 'leave') { if (!sure) { sure = 1; drawSheet(); setTimeout(() => { sure = 0; if (sheet === 'menu') drawSheet(); }, 3000); return; } sure = 0; send({ t: 'leave' }); want = false; me.at = 0; me.team = null; save(); S = null; asked = null; close(); $('nm').value = me.name; show('form'); car1.redo(); return; }
  if (a === 'key') { pin = v === 'x' ? pin.slice(0, -1) : (pin + v).slice(0, 4); if (pin.length === 4) { me.pin = pin; save(); send({ t: 'host', pin }); setTimeout(() => { pin = ''; if (sheet === 'host' && !(S && S.host)) drawSheet(); }, 500); } drawSheet(); return; }
  if (a === 'cmd') { if (el.classList.contains('dim')) return; if (v === 'end' && sure !== 'end') { sure = 'end'; drawSheet(); setTimeout(() => { sure = 0; if (sheet === 'host') drawSheet(); }, 3000); return; } sure = 0; send({ t: 'cmd', k: v }); setTimeout(refresh, 200); if (v !== 'pause') close(); draw(); }
}
$('nm2').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); act('renok'); } });
// buttons on the controller answer when the finger lifts on them. On the upright screens a normal click is enough
const acts = new Map(); turn.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act]'); if (!b) return; b.classList.add('on'); acts.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); });
const done = ok => e => { const t = acts.get(e.pointerId); if (!t) return; acts.delete(e.pointerId); t.b.classList.remove('on'); if (ok && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 40) { buzz(8); act(t.b.dataset.act, t.b.dataset.v, t.b); } }; document.addEventListener('pointerup', done(true)); document.addEventListener('pointercancel', done(false));
document.addEventListener('click', e => { const b = e.target.closest('.up [data-act]'); if (b) act(b.dataset.act, b.dataset.v, b); });

// ---------- the browser must stay out of the way: no zoom, bounce, back swipe or magnifier ----------
const ours = t => t.closest && t.closest('#turn,#hint'); document.addEventListener('touchstart', e => { if (ours(e.target)) e.preventDefault(); }, { passive: false }); document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || e.target.tagName !== 'INPUT')) e.preventDefault(); }, { passive: false }); for (const k of ['gesturestart', 'gesturechange', 'contextmenu', 'selectstart', 'dragstart', 'dblclick']) document.addEventListener(k, e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }, { passive: false });
let wl = null; async function awake() { try { if (navigator.wakeLock && !document.hidden && (!wl || wl.released)) wl = await navigator.wakeLock.request('screen'); } catch {} } addEventListener('pointerdown', () => { if (view === 'pad') awake(); }, true);

// ---------- calls, locks, app switches, new networks ----------
let away = 0, probe = 0; function back() { if (document.hidden) return; awake(); frame(); if (!code || view === 'code') return; const gone = away ? now() - away : 0; away = 0; clearTimeout(probe); if (!ws || !up) { if (!ws || gone > 1500) redial(); return; } clk.list.length = 0; const t = now(); send({ t: 'away', v: 0 }); sync(); refresh(); setTimeout(sync, 300); setTimeout(sync, 700); probe = setTimeout(() => { if (up && heard < t) redial(); }, slow ? 3500 : 1800); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); send({ t: 'away', v: 1 }); away = now(); if (ws && !up) hangUp(); } else back(); }); addEventListener('pageshow', e => { if (e.persisted) back(); }); addEventListener('blur', () => { if (!typing()) letGo(); }); addEventListener('pagehide', () => letGo()); addEventListener('online', () => { if (view !== 'code' && code) { if (!up) redial(); else back(); } });

frame(); start(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); setTimeout(() => { for (const a of ANIMALS) load(`./img/${a}-${me.team ?? ANIMALS.indexOf(a) % 4}.webp`).catch(() => {}); if (me.skin) load('./img/skin.webp').catch(() => {}); }, 1200);
window.pad = { get S() { return S; }, get up() { return up; }, get slow() { return slow; }, get view() { return view; }, clk, beats, st, held, F, tv, get now() { return pad; }, redial, me }; // for tests
