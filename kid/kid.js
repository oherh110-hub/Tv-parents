/* הטלוויזיה שלי - גרסת אייפון / אייפד לילד.
   מתחברת לאותה משפחה ולאותן הגדרות כמו אפליקציית האנדרואיד: סרטונים מאושרים, מילים, משחקים, זמן מסך,
   לבבות ומדבקות מההורים. נעילה של המכשיר: "גישה מודרכת" של אפל (הסבר במסך ההורים). */
'use strict';
const VERSION = 'web-1.0';
const SB_URL = 'https://lkfoivrsdvcnycokxsbk.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrZm9pdnJzZHZjbnljb2t4c2JrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4ODY5MTIsImV4cCI6MjExMjQ2MjkxMn0.wYpUfGCGwhEoHZgSg_HC8l2I7yipYxjikF_mn8SXrRo';
const DEFAULT_BLOCKED = ['kill', 'killer', 'murder', 'horror', 'scary', 'creepy', 'gore', 'blood', 'death', 'dead', 'die',
  'gun', 'shoot', 'shooting', 'war', 'zombie', 'ghost', 'nightmare', 'scream', 'fight', 'prank',
  'huggy wuggy', 'poppy playtime', 'momo', 'granny', 'five nights', 'fnaf', 'squid game', 'mortal kombat',
  'sex', 'porn', '18+', 'nsfw', 'curse', 'swear',
  'רצח', 'הורג', 'הרג', 'מוות', 'מת', 'דם', 'אימה', 'מפחיד', 'מפחידה', 'אקדח', 'ירי', 'מלחמה',
  'זומבי', 'רוח רפאים', 'סיוט', 'צרחות', 'אלימות', 'מכות', 'פיגוע', 'טרור', 'קללות', 'סקס'];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------------- מצב שנשמר במכשיר ----------------
const KEY = 'tvkid';
const S = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
S.events = S.events || []; S.acks = S.acks || []; S.seen = S.seen || []; S.watch = S.watch || [];
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const connected = () => !!S.token;

// ---------------- ענן ----------------
async function post(path, body) {
  const r = await fetch(SB_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY },
    body: JSON.stringify(body),
  });
  const t = await r.text();
  let j = null;
  try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) { const e = new Error((j && (j.message || j.error)) || 'HTTP ' + r.status); e.code = j && j.code; e.status = r.status; throw e; }
  return j;
}
const rpc = (name, args) => post('/rest/v1/rpc/' + name, args);
const yt = (args) => post('/functions/v1/yt', Object.assign({ token: S.token }, args));

// ---------------- הילד והחוקים ----------------
function children() { return (S.sync && S.sync.children) || []; }
function child() {
  const kids = children();
  const id = S.activeLocal || (S.sync && S.sync.device && S.sync.device.active_child_id);
  return kids.find((k) => k.id === id) || (kids.length === 1 ? kids[0] : null);
}
const set = () => (child() && child().settings) || {};
const gender = () => (set().gender === 'f' ? 'f' : 'm');
const gameOn = (id) => { const g = set().games; return !Array.isArray(g) || g.includes(id); };
const appOn = (id) => !(set().appsOff || []).includes(id);
function extraToday() { const c = child(); return c && c.extra_day === today() ? (c.extra_minutes || 0) : 0; }
function localSec(cid) { return (S.usage && S.usage.day === today() && S.usage.sec[cid]) || 0; }
function usedToday() {
  const c = child(); if (!c || !S.sync) return 0;
  const total = (S.sync.usage_today || {})[c.id] || 0;
  const mine = (S.sync.my_usage || {})[c.id] || 0;
  return Math.max(0, total - mine) + Math.floor(localSec(c.id) / 60);
}
function inWindow(from, to) {
  const m = (s) => { const [h, mm] = String(s).split(':').map(Number); return h * 60 + (mm || 0); };
  const d = new Date(); const now = d.getHours() * 60 + d.getMinutes();
  const a = m(from), b = m(to);
  return a <= b ? now >= a && now < b : now >= a || now < b;
}
let continuous = 0, lastTick = 0, breakLeft = 0;
function block() {
  if (!connected() || !child()) return null;
  if (S.overrideUntil && Date.now() < S.overrideUntil) return null;
  if (S.sync && S.sync.device && S.sync.device.locked) return 'LOCKED';
  const s = set(); const bt = s.bedtime || {};
  if (bt.on && bt.skipDay !== today() && inWindow(bt.from || '19:30', bt.to || '07:00')) return 'BEDTIME';
  if (s.dailyLimit > 0 && usedToday() >= s.dailyLimit + extraToday()) return 'LIMIT';
  if (s.breakEvery > 0 && continuous >= s.breakEvery * 60) return 'BREAK';
  return null;
}
function logEvent(type, data = {}) {
  if (!connected()) return;
  const c = child();
  S.events.push({ type, data, at: new Date().toISOString(), child_id: c ? c.id : undefined });
  if (S.events.length > 500) S.events = S.events.slice(-500);
  save();
}

// ---------------- סנכרון ----------------
let nowDoing = { screen: 'home' };
let syncing = false, syncAgain = false;
async function sync() {
  if (!connected()) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  const events = S.events.slice(0, 300), acks = S.acks.slice();
  const usage = {};
  if (S.usage && S.usage.day === today()) for (const [k, v] of Object.entries(S.usage.sec)) usage[k] = Math.floor(v / 60);
  const info = { app_version: VERSION, day: today(), now_doing: Object.assign({ web: true }, nowDoing), usage, events, acks };
  if (S.activeLocal !== undefined && S.activeLocal !== null) info.set_active_child = S.activeLocal;
  try {
    const r = await rpc('device_sync', { p_token: S.token, p_info: info });
    S.events = S.events.slice(events.length);
    S.acks = S.acks.filter((a) => !acks.includes(a));
    if (info.set_active_child !== undefined && r.device && r.device.active_child_id === info.set_active_child) delete S.activeLocal;
    const before = homeKey();
    S.sync = r; S.syncedAt = Date.now();
    save();
    applyBg();
    commands(r.commands || []);
    if (cur.name === 'home' && homeKey() !== before) render();
    realtime();
    checkRules();
  } catch (e) {
    if (e.code === '28000' || /unauthorized/.test(e.message)) { disconnect(); }
  } finally {
    syncing = false;
    if (syncAgain) { syncAgain = false; setTimeout(sync, 500); }
  }
}
function disconnect() {
  for (const k of Object.keys(S)) delete S[k];
  S.events = []; S.acks = []; S.seen = []; S.watch = [];
  save(); go('setup', {}, true);
}

// התראות בזמן אמת (מדבקה, לב, צלצול, צפייה): ערוץ סודי של המכשיר
let rt = null, rtTopic = null;
function channel(topic, onMsg) {
  let ws, hb, ref = 0, closed = false, retry;
  const open = () => {
    ws = new WebSocket(SB_URL.replace('https://', 'wss://') + '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0');
    ws.onopen = () => {
      ws.send(JSON.stringify({ topic: 'realtime:' + topic, event: 'phx_join', ref: String(++ref), join_ref: '1',
        payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } } }));
      hb = setInterval(() => { try { ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); } catch (e) {} }, 25000);
    };
    ws.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m.event === 'broadcast' && m.payload) onMsg(m.payload.event, m.payload.payload || {}); } catch (err) {} };
    ws.onclose = () => { clearInterval(hb); if (!closed) retry = setTimeout(open, 3000); };
  };
  open();
  return {
    send(event, payload) { try { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'realtime:' + topic, event: 'broadcast', ref: String(++ref), join_ref: '1', payload: { type: 'broadcast', event, payload } })); } catch (e) {} },
    close() { closed = true; clearInterval(hb); clearTimeout(retry); try { ws.close(); } catch (e) {} },
  };
}
function realtime() {
  const t = S.sync && S.sync.device && S.sync.device.push_topic;
  if (!t || t === rtTopic) return;
  if (rt) rt.close();
  rtTopic = t;
  rt = channel(t, (ev, p) => {
    if (p.kind === 'live') return liveRespond(p.topic);
    if (p.kind === 'ring') ring({});
    sync();
  });
}
// "צפייה חיה": באייפון אי אפשר לצלם את המסך, אז שולחים להורה מה הילד עושה עכשיו
let live = null;
function liveRespond(topic) {
  if (!/^live_[a-f0-9]{24}$/.test(topic || '')) return;
  if (live && live.topic === topic) { live.until = Date.now() + 35000; return; }
  if (live) { clearInterval(live.t); live.ch.close(); }
  // ההורה שצופה יכול להחזיר למסך הבית, ואחרי חסימה לבקש סנכרון מיד
  const ch = channel(topic, (ev, p) => {
    if (ev !== 'cmd') return;
    if (p.act === 'home') home();
    else if (p.act === 'sync') sync();
  });
  live = { topic, ch, until: Date.now() + 35000 };
  live.t = setInterval(() => {
    if (Date.now() > live.until) { clearInterval(live.t); live.ch.close(); live = null; return; }
    ch.send('frame', { web: true, off: document.hidden, doing: nowDoing });
  }, 2000);
}

// מדבקות, הודעות וצלצול מההורים
function commands(list) {
  for (const c of list) {
    if (S.seen.includes(c.id)) { if (!S.acks.includes(c.id)) S.acks.push(c.id); continue; }
    S.seen.push(c.id); S.seen = S.seen.slice(-200);
    S.acks.push(c.id);
    const age = Date.now() - Date.parse(c.at || 0);
    if (age > 10 * 60000) continue;
    const p = c.payload || {};
    if (c.type === 'ring') ring(p);
    else if (c.type === 'sticker' || c.type === 'message') sticker(p, c.type);
  }
  save();
  if (list.length) setTimeout(sync, 800);
}
function sticker(p, type) {
  const from = p.from || 'ההורים';
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = `<div class="box"><div class="sticker">${esc(p.emoji || (type === 'message' ? '💬' : '💌'))}</div>
    <h2>${esc(from)} ${type === 'message' ? 'שלחו לך הודעה' : 'שלחו לך'}</h2>${p.text ? `<p style="font-size:22px">${esc(p.text)}</p>` : ''}
    <button class="btn" data-r>💞 לשלוח לב בחזרה</button><button class="btn sec" data-x>סגירה</button></div>`;
  $('#layer').appendChild(o);
  // הודעה קולית מההורה: מנגנים אותה (אחרת צליל הלב הרגיל)
  const v = p.voice;
  if (v && v.b64 && /^audio\/[a-z0-9.+-]+$/.test(v.mime || '')) { try { new Audio('data:' + v.mime + ';base64,' + v.b64).play(); } catch (e) {} }
  else Voice.play('p/heart');
  $('[data-r]', o).onclick = () => { logEvent('heart', { reply: true }); sync(); hearts(innerWidth / 2, innerHeight / 2); o.remove(); };
  $('[data-x]', o).onclick = () => o.remove();
  setTimeout(() => o.remove(), 30000);
}
let ringing = null;
function ring(p) {
  if (ringing) return;
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = `<div class="box"><div class="sticker">📞</div><h2>${esc(p.from || 'אבא ואמא')} מחפשים את המכשיר!</h2><button class="btn">מצאתי ✋</button></div>`;
  $('#layer').appendChild(o);
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  const beep = () => {
    if (!ctx) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.value = 880; osc.type = 'square'; g.gain.value = 0.25;
    osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.35);
  };
  const t = setInterval(beep, 700); beep();
  ringing = () => { clearInterval(t); o.remove(); try { ctx && ctx.close(); } catch (e) {} ringing = null; };
  $('.btn', o).onclick = ringing;
  setTimeout(() => ringing && ringing(), 60000);
}
function hearts(x, y) {
  for (let i = 0; i < 8; i++) {
    const h = document.createElement('div');
    h.className = 'heart'; h.textContent = ['❤️', '💖', '💗', '💕'][i % 4];
    h.style.left = (x - 20 + (Math.random() * 80 - 40)) + 'px'; h.style.top = (y - 20) + 'px';
    h.style.animationDelay = (i * 90) + 'ms';
    document.body.appendChild(h); setTimeout(() => h.remove(), 2000);
  }
}

// ---------------- תמונות והקלטות של המשפחה (שמורות במכשיר) ----------------
const DB = (() => {
  let p = null;
  const db = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open('tvkid', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('media');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, f) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('media', mode); const q = f(t.objectStore('media')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: (k) => tx('readonly', (s) => s.get(k)), put: (k, v) => tx('readwrite', (s) => s.put(v, k)) };
})();
const mediaUrls = {};
function mediaIndex() { const m = {}; ((S.sync && S.sync.media) || []).forEach((x) => (m[x.k] = x.u)); return m; }
async function mediaUrl(key) {
  const u = mediaIndex()[key];
  if (!u) return null;
  if (mediaUrls[key] && mediaUrls[key].u === u) return mediaUrls[key].url;
  let rec = null;
  try { rec = await DB.get(key); } catch (e) {}
  if (!rec || rec.u !== u) {
    try {
      const r = await rpc('media_get', { p_token: S.token, p_key: key });
      if (!r || !r.b64) return null;
      rec = { u, mime: r.mime, b64: r.b64 };
      DB.put(key, rec).catch(() => {});
    } catch (e) { return null; }
  }
  const bin = atob(rec.b64); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([arr], { type: rec.mime }));
  mediaUrls[key] = { u, url };
  return url;
}
const imgUrl = (name) => 'img/' + name + '.jpg';
/** תמונה למילה: תמונה של המשפחה אם ההורים העלו, אחרת התמונה הרגילה */
async function picUrl(name) { return (await mediaUrl('img/' + name)) || imgUrl(name); }

// ---------------- קול: בלי קטיעות ----------------
// מילה או משפט שהתחילו - נגמרים עד הסוף. לחיצה חוזרת על אותו דבר לא מתחילה מחדש; דבר אחר מחכה בתור.
const Voice = {
  el: new Audio(), playing: false, current: null, pending: [], token: 0,
  async sources(name) {
    const m = name.match(/^learn\/(.+?)(_f)?(_m|_q)?$/);
    if (m && m[3] !== '_q') {
      const rec = await mediaUrl('voice/' + m[1]);
      if (rec) return m[3] === '_m' ? [rec, 'gap:500', rec] : [rec];
    }
    if (name.startsWith('p/good')) {
      const praise = Object.keys(mediaIndex()).filter((k) => k.startsWith('praise/'));
      if (praise.length && Math.random() < 0.5) { const u = await mediaUrl(rnd(praise)); if (u) return [u]; }
    }
    const out = ['voice/' + name + '.mp3'];
    if (name.startsWith('p/round') && set().rewardSound === 'moto') out.push('gap:200', 'voice/sfx/motorcycle.mp3');
    return out;
  },
  play(name, onDone) { this.playSeq([name], onDone); },
  playSeq(names, onDone) {
    const k = names.join('|');
    if (!this.playing) return this.start(names, onDone);
    if (k === this.current || this.pending.some((p) => p.k === k)) return;
    if (onDone) this.pending = this.pending.filter((p) => p.onDone);
    this.pending.push({ k, names, onDone });
    while (this.pending.filter((p) => !p.onDone).length > 3) { const i = this.pending.findIndex((p) => !p.onDone); if (i < 0) break; this.pending.splice(i, 1); }
  },
  async start(names, onDone) {
    const t = ++this.token;
    this.playing = true; this.current = names.join('|');
    let list = [];
    for (const n of names) list = list.concat(await this.sources(n));
    for (const src of list) {
      if (t !== this.token) return;
      if (src.startsWith('gap:')) { await sleep(+src.slice(4)); continue; }
      await new Promise((res) => {
        const el = this.el;
        const done = () => { el.onended = el.onerror = null; clearTimeout(guard); res(); };
        const guard = setTimeout(done, 15000);
        el.onended = done; el.onerror = done;
        el.src = src;
        const p = el.play(); if (p && p.catch) p.catch(done);
      });
    }
    if (t !== this.token) return;
    this.playing = false; this.current = null;
    if (onDone) onDone();
    if (!this.playing && this.pending.length) { const n = this.pending.shift(); setTimeout(() => (this.playing ? this.pending.unshift(n) : this.start(n.names, n.onDone)), 120); }
  },
  stop() { this.token++; this.playing = false; this.current = null; this.pending = []; try { this.el.pause(); } catch (e) {} },
};
// אייפון: הקול נפתח רק אחרי נגיעה ראשונה
document.addEventListener('touchstart', function unlock() {
  try { const a = Voice.el; a.src = 'silence.mp3'; a.play().then(() => a.pause()).catch(() => {}); } catch (e) {}
  document.removeEventListener('touchstart', unlock, true);
}, true);

// ---------------- זמן מסך ----------------
setInterval(() => {
  if (document.hidden || !connected() || !child() || cur.name === 'setup' || $('.rest')) return;
  const now = Date.now();
  if (lastTick && now - lastTick > 5 * 60000) continuous = 0;
  lastTick = now;
  continuous += 10;
  const c = child();
  if (!S.usage || S.usage.day !== today()) S.usage = { day: today(), sec: {} };
  S.usage.sec[c.id] = (S.usage.sec[c.id] || 0) + 10;
  save();
  checkRules();
}, 10000);
setInterval(() => { if (!document.hidden) sync(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sync(); checkRules(); } });

function checkRules() {
  const b = block();
  const el = $('.rest');
  if (!b) { if (el && el.dataset.r !== 'BREAK') el.remove(); return; }
  if (el && el.dataset.r === b) return;
  if (el) el.remove();
  Voice.stop();
  if (window.Player) window.Player.close(false);
  const name = child() ? child().name : '';
  const R = {
    LOCKED: ['😴', `זמן לנוח${name ? ', ' + name : ''}`, 'אבא ואמא ביקשו הפסקה קטנה', 'p/rest_locked'],
    BEDTIME: ['🌙', `לילה טוב${name ? ', ' + name : ''}`, 'הגיע הזמן לישון. נתראה מחר!', 'p/rest_bedtime'],
    LIMIT: ['⭐', 'נגמר הזמן להיום', 'היה כיף! נשחק שוב מחר', 'p/rest_limit'],
    BREAK: ['👀', 'הפסקה קטנה לעיניים', 'מסתכלים רחוק, ממצמצים ומותחים ידיים למעלה!', 'p/rest_break'],
  }[b];
  const o = document.createElement('div');
  o.className = 'rest'; o.dataset.r = b;
  o.innerHTML = `<div class="e">${R[0]}</div><h1 class="shadow">${esc(R[1])}</h1><p class="shadow">${esc(R[2])}</p><div class="cnt"></div>`;
  document.body.appendChild(o);
  setDoing({ screen: 'rest', reason: b });
  Voice.play(R[3]);
  if (b === 'BREAK') {
    breakLeft = 120;
    const t = setInterval(() => {
      breakLeft--;
      $('.cnt', o).textContent = `${Math.floor(breakLeft / 60)}:${String(breakLeft % 60).padStart(2, '0')}`;
      if (breakLeft <= 0) { clearInterval(t); continuous = 0; o.remove(); setDoing({ screen: cur.name === 'home' ? 'home' : nowDoing.screen }); }
    }, 1000);
  }
  // הורה יכול לפתוח: לחיצה ארוכה למעלה
  holdToParent(o);
}
function setDoing(d) { nowDoing = d; }

// ================= מסכים =================
const V = {};
let cur = { name: '', params: {} };
const stack = [];
function go(name, params = {}, replace = false) {
  cleanupCur();
  if (!replace && cur.name) stack.push(cur);
  cur = { name, params };
  render();
}
function back() { cleanupCur(); Voice.stop(); cur = stack.pop() || { name: 'home', params: {} }; render(); }
function home() { cleanupCur(); if (window.Player) { const P = window.Player; window.Player = null; P.close(false); } Voice.stop(); stack.length = 0; cur = { name: 'home', params: {} }; render(); }
function render() {
  const app = $('#app');
  app.innerHTML = '';
  app.className = '';
  (V[cur.name] || V.home)(app, cur.params || {});
  checkRules();
}
const topBar = (title, extra = '') => `<div class="top"><button class="homebtn pop" data-home aria-label="back_home">🏠</button><div class="ttl ${extra ? '' : 'shadow'}">${title}</div>${extra}</div>`;
function wireHome(el) { $$('[data-home]', el).forEach((b) => (b.onclick = () => home())); }

// רקע לפי מה שההורה בחר
let bgShown = '';
async function applyBg() {
  const s = set(); const name = (s.theme && s.theme.bg) || 'sky';
  if (name === bgShown) return;
  bgShown = name;
  const bg = $('#bg');
  if (name === 'drawn') { bg.style.backgroundImage = ''; bg.className = ''; return; }
  const url = name === 'custom' ? await mediaUrl('bg/custom') : 'bg/' + name + '.jpg';
  if (url) { bg.style.backgroundImage = `url('${url}')`; bg.className = 'img'; bg.style.backgroundPosition = BG_FOCUS[name] || 'center'; }
}
// רקעים שהתמונה החדה בהם לא במרכז (במסך לרוחב רואים את החלק החד)
const BG_FOCUS = { motocross: 'center 79%' };

// מסך הבית: כל האפליקציות נכנסות בעמוד הראשון. קודם מקטינים קצת את האייקונים, ואם צריך גם את השעון.
function fitHome(app) {
  const pages = $('#pages', app), page = $('.page', app), clock = $('.clockw', app), grid = $('.grid', app);
  if (!pages || !page || !grid) return;
  let ic = parseFloat(pages.style.getPropertyValue('--ic')) || 86;
  const over = () => clock.offsetHeight + grid.offsetHeight + 4 > page.clientHeight;
  for (let k = 0; k < 30 && over() && ic > 60; k++) { ic -= 2; pages.style.setProperty('--ic', ic + 'px'); }
  if (over()) {
    clock.classList.add('compact');
    for (let k = 0; k < 20 && over() && ic > 52; k++) { ic -= 2; pages.style.setProperty('--ic', ic + 'px'); }
  }
}
let resizeT = null, lastW = innerWidth;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    if (innerWidth === lastW) { const a = $('#app'); if (cur && cur.name === 'home' && a) fitHome(a); return; }
    lastW = innerWidth;
    if (cur && cur.name === 'home' && !$('.overlay')) render();
  }, 250);
});

// ---------- חיבור ראשוני ----------
V.setup = (app) => {
  setDoing({ screen: 'home' });
  const ipad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  app.innerHTML = `<div class="setup"><div class="box">
    <img src="mascot.png" style="width:110px;height:110px">
    <h2>ברוכים הבאים! 👋</h2>
    ${standalone ? '' : `<p style="background:#FFF3E0;border-radius:16px;padding:10px">כדאי קודם להוסיף למסך הבית: כפתור השיתוף <b>⬆️</b> ← <b>"הוספה למסך הבית"</b>, ולפתוח מהסמל החדש.</p>`}
    <p>בטלפון של ההורה, באפליקציית ההורים: <b>"＋ חיבור מכשיר של ילד"</b> ← <b>"מכשיר רגיל"</b>. יופיע קוד. מקלידים אותו כאן:</p>
    <input class="codein" id="code" inputmode="numeric" maxlength="9" placeholder="12345678" autocomplete="one-time-code">
    <div class="err" id="err"></div>
    <button class="btn" id="go">🔗 חיבור</button>
  </div></div>`;
  const input = $('#code', app);
  input.oninput = () => { input.value = input.value.replace(/\D/g, '').slice(0, 8); };
  $('#go', app).onclick = async () => {
    const code = input.value.replace(/\D/g, '');
    if (code.length !== 8) { $('#err', app).textContent = 'צריך 8 ספרות'; return; }
    $('#go', app).disabled = true; $('#err', app).textContent = '';
    try {
      const name = ipad ? 'אייפד' : 'אייפון';
      const r = await rpc('join_family', { p_code: code, p_name: name, p_device_name: name, p_web: false });
      if (r.error || !r.device_token) throw new Error(r.error === 'wrong_kind' ? 'זה קוד של הורה. צריך קוד של "מכשיר של ילד"' : 'הקוד לא נכון או שפג תוקפו');
      S.token = r.device_token; S.deviceId = r.device_id; S.familyId = r.family_id;
      save();
      await sync();
      go(children().length > 1 && !child() ? 'pick' : 'home', {}, true);
      setTimeout(() => guidedAccessHelp(true), 800);
    } catch (e) {
      $('#err', app).textContent = /expired|invalid|not_found|code/i.test(e.message) ? 'הקוד לא נכון או שפג תוקפו' : e.message;
      $('#go', app).disabled = false;
    }
  };
};

// ---------- מי משחק? ----------
V.pick = (app) => {
  app.innerHTML = `<div class="setup"><div style="width:100%;max-width:520px"><h1 class="shadow" style="text-align:center;font-size:34px">מי משחק? 🤗</h1>
    <div class="grid" style="--cols:2">${children().map((k) => `<button class="pop" data-k="${esc(k.id)}" style="background:${esc(k.color || '#7E57C2')};border:5px solid #fff;border-radius:34px;padding:24px 8px;box-shadow:0 8px 18px rgba(0,0,0,.25)">
      <div style="font-size:76px">${esc(k.avatar || '🦁')}</div><div style="font-size:26px;font-weight:900">${esc(k.name)}</div></button>`).join('')}</div></div></div>`;
  $$('[data-k]', app).forEach((b) => (b.onclick = () => { S.activeLocal = b.dataset.k; save(); sync(); go('home', {}, true); }));
};

// ---------- מסך הבית: כמו טאבלט ----------
function homeKey() {
  const c = child(); const s = (c && c.settings) || {};
  return JSON.stringify([c && c.id, c && c.name, s.videos, s.words, s.gamesOn, s.games, s.appsOff, (s.theme || {}).bg, children().length, (S.watch || []).length]);
}
function greeting(name) {
  const h = new Date().getHours(); const n = name ? ', ' + name : '';
  return h >= 5 && h < 12 ? `בוקר טוב${n}! ☀️` : h < 17 && h >= 12 ? `צהריים טובים${n}! 🌈` : h >= 17 && h < 20 ? `ערב טוב${n}! 🌅` : `לילה טוב${n}! 🌙`;
}
const hm = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const dateText = () => new Date().toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
function apps() {
  const c = child(); const s = (c && c.settings) || {};
  const out = [];
  if (s.gamesOn !== false) {
    if (gameOn('paint')) out.push({ id: 'paint', n: 'ציור', img: 'crayons', e: '🎨', c: '#FF7043' });
    if (gameOn('balloons')) out.push({ id: 'balloons', n: 'בלונים', img: 'tile_balloons', e: '🎈', c: '#29B6F6' });
    if (gameOn('count')) out.push({ id: 'count', n: 'כמה יש?', img: 'tile_count', e: '🔢', c: '#FFB300' });
    if (gameOn('memory')) out.push({ id: 'memory', n: 'זיכרון', img: 'tile_memory', e: '🃏', c: '#AB47BC' });
  }
  if (s.words !== false && gameOn('find')) out.push({ id: 'find', n: 'איפה זה?', img: 'tile_find', e: '🔍', c: '#26A69A' });
  if (appOn('calc')) out.push({ id: 'calc', n: 'מחשבון', e: '🧮', c: '#5C6BC0' });
  if (appOn('photos')) out.push({ id: 'photos', n: 'המשפחה', img: 'ima', e: '👨‍👩‍👦', c: '#EC407A' });
  return out;
}
function appTile(a, dock) {
  return `<button class="app pop" data-app="${a.id}" aria-label="app_${a.id}"><div class="ic" style="background-color:${a.c};${a.img ? `background-image:url('${imgUrl(a.img)}')` : ''}" ${a.img ? `data-pic="${a.img}"` : ''}>${a.img ? '' : a.e}</div><div class="lb">${esc(a.n)}</div></button>`;
}
function openApp(id) {
  const m = { videos: 'videos', words: 'words', paint: 'paint', balloons: 'balloons', count: 'count', memory: 'memory', find: 'find', calc: 'calc', photos: 'photos' };
  if (m[id]) go(m[id]);
}
V.home = (app) => {
  if (!connected()) return go('setup', {}, true);
  if (children().length > 1 && !child()) return go('pick', {}, true);
  setDoing({ screen: 'home' });
  applyBg();
  const c = child(); const s = (c && c.settings) || {};
  const w = innerWidth;
  const cols = w >= 1000 ? 6 : w >= 760 ? 5 : w >= 560 ? 4 : 3;
  const ic = Math.min(Math.floor((w - 24) / cols * 0.74), 112);
  const list = apps();
  const dock = [];
  if (s.videos !== false) dock.push({ id: 'videos', n: 'סרטונים', img: 'tile_videos', e: '📺', c: '#7E57C2' });
  if (s.words !== false) dock.push({ id: 'words', n: 'מדברים', img: 'tile_mic', e: '🦜', c: '#43A047' });
  dock.push({ id: 'heart', n: 'לב לאבא ואמא', e: '💌', c: '#EC407A' });
  const recent = recentVideos();
  app.innerHTML = `
    <div class="status shadow" aria-label="parent_corner"><span class="time">${hm()}</span><span class="grow"></span><span>🔒</span><i class="holdbar"></i></div>
    <div class="pages" id="pages" style="--cols:${cols};--ic:${ic}px">
      <div class="page">
        <div class="clockw shadow"><div style="flex:1"><div class="t" id="bt">${hm()}</div><div class="d">${esc(dateText())}</div><div class="g">${esc(greeting(c ? c.name : ''))}</div></div><img src="mascot.png" alt="" id="mascot"></div>
        <div class="grid">${list.map((a) => appTile(a)).join('')}</div>
      </div>
      <div class="page">
        ${recent.length >= 2 ? `<div class="rowtitle shadow">⭐ הסרטונים שלי</div><div class="hscroll">${recent.map((v, i) => `<button class="vthumb pop" data-rv="${i}" style="background-image:url('https://i.ytimg.com/vi/${esc(v.v)}/mqdefault.jpg')"></button>`).join('')}</div>` : ''}
        <div class="bigrow">${s.videos !== false ? `<button class="bigtile pop" data-app="videos" style="background-image:url('${imgUrl('tile_videos')}')"><span style="background:linear-gradient(0deg,#7E57C2,#7E57C2 40%,transparent)">📺 סרטונים</span></button>` : ''}
          ${s.words !== false ? `<button class="bigtile pop" data-app="words" style="background-image:url('${imgUrl('tile_mic')}')"><span style="background:linear-gradient(0deg,#43A047,#43A047 40%,transparent)">🦜 מדברים</span></button>` : ''}</div>
      </div>
    </div>
    <div class="dots"><i class="on" data-dot="0"></i><i data-dot="1"></i></div>
    <div class="dock" style="--ic:${Math.min(ic, 80)}px">${dock.map((a) => appTile(a, true)).join('')}</div>`;
  // תמונות משפחה במקום הכלליות
  $$('[data-pic]', app).forEach(async (d) => { const u = await mediaUrl('img/' + d.dataset.pic); if (u) d.style.backgroundImage = `url('${u}')`; });
  $$('[data-app]', app).forEach((b) => (b.onclick = (e) => {
    if (b.dataset.app === 'heart') { logEvent('heart', {}); sync(); Voice.play('p/heart'); const r = b.getBoundingClientRect(); hearts(r.left + r.width / 2, r.top); return; }
    openApp(b.dataset.app);
  }));
  $$('[data-rv]', app).forEach((b) => (b.onclick = () => go('player', { list: recent.map((v) => ({ id: v.v, title: v.title, channel: v.ch })), index: +b.dataset.rv })));
  const pages = $('#pages', app);
  const dots = $$('[data-dot]', app);
  pages.onscroll = () => { const i = Math.round(Math.abs(pages.scrollLeft) / pages.clientWidth); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  dots.forEach((d) => (d.onclick = () => pages.scrollTo({ left: (+d.dataset.dot) * pages.clientWidth * (getComputedStyle(pages).direction === 'rtl' ? -1 : 1), behavior: 'smooth' })));
  $('#mascot', app).onclick = (e) => { e.target.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 600 }); };
  holdToParent($('.status', app));
  clockTick();
  fitHome(app);
  $$('img', $('.clockw', app)).forEach((im) => { if (!im.complete) im.onload = () => fitHome(app); });
};
let clockTimer = null;
function clockTick() {
  clearInterval(clockTimer);
  clockTimer = setInterval(() => { $$('.time,#bt').forEach((e) => (e.textContent = hm())); }, 15000);
}
function recentVideos() {
  const c = child(); if (!c) return [];
  const s = c.settings || {};
  const extras = new Set((s.extraVideos || []).map((v) => v.id));
  const chans = new Set((s.channels || []).map((ch) => ch.title));
  const hidden = new Set((s.hiddenVideos || []).map((h) => (h && h.id) || h));
  const seen = new Set(); const out = [];
  for (const w of S.watch.slice().reverse()) {
    if (seen.has(w.v) || hidden.has(w.v) || !(extras.has(w.v) || chans.has(w.ch))) continue;
    seen.add(w.v); out.push(w);
    if (out.length >= 10) break;
  }
  return out;
}

// ---------- כניסת הורים: לחיצה ארוכה 3 שניות ----------
function holdToParent(el) {
  if (!el) return;
  let t = null;
  const start = (e) => { el.classList.add('holding'); clearTimeout(t); t = setTimeout(() => { el.classList.remove('holding'); try { navigator.vibrate && navigator.vibrate(60); } catch (err) {} askPin(); }, 3000); };
  const stop = () => { clearTimeout(t); el.classList.remove('holding'); };
  el.addEventListener('touchstart', start, { passive: true });
  el.addEventListener('touchend', stop); el.addEventListener('touchcancel', stop);
  el.addEventListener('mousedown', start); el.addEventListener('mouseup', stop); el.addEventListener('mouseleave', stop);
}
async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}
function askPin() {
  const f = (S.sync && S.sync.family) || {};
  if (!f.pin_hash) return parentMenu();
  let pin = '';
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = `<div class="box"><h2>🔒 קוד הורים</h2><div class="pindots" id="pd"></div><div class="err" id="pe"></div>
    <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '✕', 0, '⌫'].map((k) => `<button data-p="${k}">${k}</button>`).join('')}</div></div>`;
  $('#layer').appendChild(o);
  const show = () => ($('#pd', o).textContent = '●'.repeat(pin.length) || ' ');
  show();
  $$('[data-p]', o).forEach((b) => (b.onclick = async () => {
    const k = b.dataset.p;
    if (k === '✕') return o.remove();
    if (k === '⌫') { pin = pin.slice(0, -1); return show(); }
    pin += k; show();
    if (pin.length >= 4) {
      if ((await sha256(f.pin_salt + pin)) === f.pin_hash) { o.remove(); parentMenu(); }
      else if (pin.length >= 6) { $('#pe', o).textContent = 'קוד שגוי'; pin = ''; show(); }
    }
  }));
}
function parentMenu() {
  const o = document.createElement('div');
  o.className = 'overlay';
  const c = child();
  o.innerHTML = `<div class="box"><h2>⚙️ הורים</h2>
    <p style="font-size:15px;color:#666">${esc(c ? c.name : '')} · ${esc(VERSION)}</p>
    <button class="btn" data-a="open">⏱️ פתיחה ל-15 דקות</button>
    <button class="btn sec" data-a="guided">🔐 איך נועלים את האייפון לאפליקציה</button>
    <button class="btn sec" data-a="parent">📱 אפליקציית ההורים</button>
    ${children().length > 1 ? '<button class="btn sec" data-a="pick">🙂 החלפת ילד</button>' : ''}
    <button class="btn sec" data-a="reload">🔄 רענון</button>
    <button class="btn red" data-a="disc">ניתוק המכשיר מהמשפחה</button>
    <button class="btn sec" data-a="x">סגירה</button></div>`;
  $('#layer').appendChild(o);
  $$('[data-a]', o).forEach((b) => (b.onclick = () => {
    const a = b.dataset.a;
    o.remove();
    if (a === 'open') { S.overrideUntil = Date.now() + 15 * 60000; save(); checkRules(); }
    else if (a === 'guided') guidedAccessHelp(false);
    else if (a === 'parent') location.href = '../';
    else if (a === 'pick') { delete S.activeLocal; S.sync.device.active_child_id = null; save(); go('pick', {}, true); }
    else if (a === 'reload') location.reload();
    else if (a === 'disc') { if (confirm('לנתק את המכשיר מהמשפחה?')) disconnect(); }
  }));
}
function guidedAccessHelp(first) {
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = `<div class="box" style="text-align:right"><h2 style="text-align:center">🔐 נעילה לאפליקציה</h2>
    <p>${first ? 'מחובר! ' : ''}כדי שהילד לא יוכל לצאת מהאפליקציה, משתמשים ב"גישה מודרכת" של אפל (פעם אחת):</p>
    <ol class="steps"><li>הגדרות ← נגישות ← <b>גישה מודרכת</b> ← מפעילים.</li>
      <li>"הגדרות קוד גישה" ← קובעים קוד (רק להורים).</li>
      <li>פותחים את "הטלוויזיה שלי" ולוחצים <b>3 פעמים</b> על הכפתור הצדדי (או כפתור הבית) ← "התחל".</li>
      <li>ליציאה: שוב 3 לחיצות ומקלידים את הקוד.</li></ol>
    <p style="font-size:14px;color:#666">כניסה להגדרות של האפליקציה: לחיצה ארוכה (3 שניות) על השעה למעלה.</p>
    <button class="btn">הבנתי</button></div>`;
  $('#layer').appendChild(o);
  $('.btn', o).onclick = () => o.remove();
}

// ---------- סרטונים ----------
const SHELVES = [['moto', 'אופנועים', 'motorcycle'], ['songs', 'שירים', 'tile_mic'], ['animals', 'חיות', 'lion'], ['vehicles', 'כלי רכב', 'truck'],
  ['learn', 'לומדים', 'tile_letters'], ['kids', 'ערוצי ילדים', 'tile_videos'], ['picks', 'נבחרים', 'star']];
async function loadVideos(force) {
  const c = child(); if (!c) return [];
  const s = c.settings || {};
  const chans = (s.channels || []).filter((ch) => ch.uploads || ch.id);
  const key = JSON.stringify([c.id, chans.map((x) => x.id), (s.extraVideos || []).length, s.hiddenVideos, s.blockedWords, s.kidsOnly, s.shorts]);
  if (!force && S.vid && S.vid.key === key && Date.now() - S.vid.at < 30 * 60000) return S.vid.list;
  let fetched = [];
  if (chans.length) {
    const r = await yt({ action: 'videos', pages: 2, channels: chans.map((ch) => ({ id: ch.id, uploads: ch.uploads, title: ch.title })) });
    fetched = (r && r.videos) || [];
  }
  const blocked = (Array.isArray(s.blockedWords) ? s.blockedWords : DEFAULT_BLOCKED).map((w) => String(w).toLowerCase()).filter(Boolean);
  const hidden = new Set((s.hiddenVideos || []).map((h) => (h && h.id) || h));
  const shelfOf = {}; (s.channels || []).forEach((ch) => (shelfOf[ch.id] = ch.shelf || 'kids'));
  const picked = (s.extraVideos || []).map((o) => ({ id: o.id, title: o.title, channel: o.channel, thumb: o.thumb, shelf: o.shelf || 'picks', published: o.published }));
  const clean = fetched.map((v) => Object.assign({}, v, { shelf: shelfOf[v.channelId] || 'kids' }))
    .filter((v) => !blocked.some((w) => String(v.title || '').toLowerCase().includes(w)))
    .filter((v) => !s.kidsOnly || v.kids !== false)
    .filter((v) => { const short = v.duration > 0 && v.duration <= 60; return s.shorts === 'none' ? !short : s.shorts === 'only' ? short : true; });
  const seen = new Set(); const all = [];
  for (const v of picked.concat(shuffle(clean))) { if (!v.id || seen.has(v.id) || hidden.has(v.id)) continue; seen.add(v.id); all.push(v); }
  S.vid = { key, at: Date.now(), list: all }; save();
  return all;
}
V.videos = (app, p) => {
  setDoing({ screen: 'videos' });
  app.classList.add('light');
  app.innerHTML = `<div class="top" style="background:linear-gradient(90deg,#4FC3F7,#B39DDB);padding-top:calc(env(safe-area-inset-top) + 8px);margin-top:calc(-1 * env(safe-area-inset-top))">
      <button class="homebtn pop" data-home aria-label="back_home">🏠</button><div class="tabs" id="tabs"></div></div>
    <div class="screen" id="vs"><div class="spin"></div></div>`;
  wireHome(app);
  const vc = innerWidth >= 1000 ? 3 : innerWidth >= 600 ? 2 : 1;
  let shelf = p.shelf || null;
  const draw = (all) => {
    const have = SHELVES.filter(([id]) => all.some((v) => v.shelf === id));
    const tabs = $('#tabs', app);
    tabs.innerHTML = have.length >= 2 ? `<button class="tab ${!shelf ? 'on' : ''}" data-s=""><div style="background-image:url('${imgUrl('tile_all')}')"></div><span>הכל</span></button>` +
      have.map(([id, n, img]) => `<button class="tab ${shelf === id ? 'on' : ''}" data-s="${id}" aria-label="shelf_${id}"><div style="background-image:url('${imgUrl(img)}')"></div><span>${n}</span></button>`).join('') : '';
    $$('[data-s]', tabs).forEach((b) => (b.onclick = () => { shelf = b.dataset.s || null; cur.params.shelf = shelf; draw(all); }));
    const list = shelf ? all.filter((v) => v.shelf === shelf) : all;
    const vs = $('#vs', app);
    if (!list.length) { vs.innerHTML = '<div class="msg">אין סרטונים להצגה 📺</div>'; return; }
    vs.innerHTML = `<div class="vgrid" style="--vc:${vc}">${list.slice(0, 120).map((v, i) => `<button class="vcard pop" data-v="${i}" aria-label="video_${i}"><div class="th" style="background-image:url('${esc(v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`)}')"></div><div class="tt">${esc(v.title)}</div></button>`).join('')}</div>`;
    $$('[data-v]', vs).forEach((b) => (b.onclick = () => go('player', { list: list.slice(0, 120), index: +b.dataset.v })));
  };
  loadVideos(false).then(draw).catch(() => { $('#vs', app).innerHTML = '<div class="msg">אין חיבור לאינטרנט 📡</div>'; });
};

// ---------- נגן ----------
let ytReady = null;
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise((res) => {
    window.onYouTubeIframeAPIReady = () => res(window.YT);
    const sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(sc);
  });
  return ytReady;
}
V.player = (app, p) => {
  const list = p.list || []; let index = p.index || 0;
  const el = document.createElement('div');
  el.className = 'player';
  el.innerHTML = `<div class="frame"><div id="yt"></div></div><div class="shield"></div><div class="pp">▶</div>
    <button class="homebtn pop" aria-label="back_home">🏠</button>${list.length > 1 ? '<div class="hint">👆 למעלה = עוד סרטון</div>' : ''}`;
  app.appendChild(el);
  setTimeout(() => { const h = $('.hint', el); if (h) h.remove(); }, 3500);
  let player = null, startedAt = Date.now(), played = 0, tick = null, closed = false;
  const doing = () => { const v = list[index] || {}; setDoing({ screen: 'video', id: v.id, title: v.title || '', channel: v.channel || '', thumb: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg` }); };
  const report = () => {
    const v = list[index]; if (!v) return;
    const sec = Math.round(played);
    if (sec >= 3) {
      logEvent('watch', { id: v.id, title: v.title || '', channel: v.channel || '', seconds: sec });
      S.watch.push({ v: v.id, title: v.title || '', ch: v.channel || '', s: sec, t: Date.now() }); S.watch = S.watch.slice(-300); save();
    }
    played = 0;
  };
  // מסך "סיימנו" בסוף סרטון, בלי ניגון אוטומטי של הבא (ניגון אוטומטי מקשה על ילדים קטנים להפסיק)
  let endTimer = null;
  const hideEnd = () => { clearTimeout(endTimer); const x = $('.endscr', el); if (x) x.remove(); };
  const showEnd = () => {
    if (closed || $('.endscr', el)) return;
    report();
    const x = document.createElement('div');
    x.className = 'endscr';
    x.innerHTML = `<div class="star">🌟</div><div class="done">סיימנו!</div>
      <div class="choices"><button class="ch again pop" aria-label="end_again"><span>🔁</span>שוב</button><button class="ch home pop" aria-label="end_home"><span>🏠</span>הביתה</button></div>`;
    el.appendChild(x);
    $('.again', x).onclick = () => { hideEnd(); try { player.seekTo(0, true); player.playVideo(); } catch (e) {} };
    $('.home', x).onclick = () => window.Player && window.Player.close(true);
    endTimer = setTimeout(() => window.Player && window.Player.close(true), 60000);
  };
  const playIdx = (i) => { if (closed) return; hideEnd(); report(); index = (i + list.length) % list.length; doing(); if (player && player.loadVideoById) player.loadVideoById(list[index].id); };
  doing();
  tick = setInterval(() => { if (player && player.getPlayerState && player.getPlayerState() === 1) played += 1; }, 1000);
  loadYT().then((YT) => {
    if (!el.isConnected) return;
    player = new YT.Player('yt', {
      videoId: list[index].id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, fs: 0, autoplay: 1, disablekb: 1, iv_load_policy: 3, modestbranding: 1, controls: 0 },
      events: {
        onReady: (e) => { if (closed) return; try { e.target.playVideo(); } catch (err) {} },
        onStateChange: (e) => { if (closed) return; el.classList.toggle('paused', e.data === 2 || e.data === 5 || e.data === -1); if (e.data === 0) showEnd(); },
        onError: () => { if (closed) return; if (list.length > 1) setTimeout(() => playIdx(index + 1), 800); },
      },
    });
  });
  // מגן מעל הנגן: הקשה = עצירה/המשך, החלקה למעלה/למטה = הסרטון הבא/הקודם. הילד לא מגיע ליוטיוב עצמו.
  const shield = $('.shield', el);
  let y0 = null, x0 = null, t0 = 0;
  shield.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); }, { passive: true });
  shield.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0]; const dy = t.clientY - y0; const dx = t.clientX - x0;
    if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) && list.length > 1) { playIdx(index + (dy < 0 ? 1 : -1)); return; }
    if (Date.now() - t0 < 600 && player && player.getPlayerState) { const s = player.getPlayerState(); if (s === 1) player.pauseVideo(); else player.playVideo(); }
  });
  shield.addEventListener('click', () => { if (player && player.getPlayerState && !('ontouchstart' in window)) { const s = player.getPlayerState(); if (s === 1) player.pauseVideo(); else player.playVideo(); } });
  window.Player = { close: (nav = true) => {
    if (closed) return; closed = true; clearInterval(tick); clearTimeout(endTimer); report();
    // קודם עוצרים ומסירים את הנגן מהמסך, ורק אחר כך משחררים אותו (אחרת יוטיוב זורק שגיאה על הודעות מאוחרות)
    const p = player; player = null;
    try { p && p.stopVideo && p.stopVideo(); } catch (e) {}
    el.remove(); window.Player = null;
    setTimeout(() => { try { p && p.destroy(); } catch (e) {} }, 1500);
    if (nav) back();
  } };
  $('.homebtn', el).onclick = () => window.Player.close(true);
};

// ---------- מילים ----------
let CUR = null;
async function curriculum() {
  if (CUR) return CUR;
  CUR = await (await fetch('curriculum.json')).json();
  return CUR;
}
const itemText = (it) => (gender() === 'f' && it.he_f ? it.he_f : it.he);
const itemAudio = (it) => 'learn/' + it.id + (gender() === 'f' && it.he_f ? '_f' : '');
function levelItems(cur) {
  const s = set(); const lv = (s.learn && s.learn.level) || 2; const cats = (s.learn && s.learn.cats) || [];
  return cur.items.filter((i) => i.kind === 'word' && i.img && i.level <= Math.max(lv, 1) && (!cats.length || cats.includes(i.cat)));
}
V.words = async (app, p) => {
  setDoing({ screen: 'words' });
  app.classList.add('light');
  app.innerHTML = topBar('🦜 מדברים', '') + '<div class="screen" id="ws"><div class="spin"></div></div>';
  wireHome(app);
  $('.ttl', app).classList.remove('shadow'); $('.ttl', app).style.color = '#5E35B1';
  const cu = await curriculum();
  const items = levelItems(cu);
  const ws = $('#ws', app);
  const wc = innerWidth >= 900 ? 4 : innerWidth >= 600 ? 3 : 2;
  if (!p.cat) {
    const cats = cu.categories.filter((c) => items.some((i) => i.cat === c.id));
    ws.innerHTML = `<div class="cards" style="--wc:${wc}">${cats.map((c) => {
      const first = items.find((i) => i.cat === c.id);
      return `<button class="wcard pop" data-c="${c.id}" aria-label="cat_${c.id}"><div class="im" style="background-image:url('${imgUrl(first.img)}')" data-pic="${first.img}"></div><div class="wt">${esc(c.emoji)} ${esc(c.title)}</div></button>`;
    }).join('')}</div>`;
    $$('[data-c]', ws).forEach((b) => (b.onclick = () => go('words', { cat: b.dataset.c })));
  } else {
    const list = items.filter((i) => i.cat === p.cat);
    ws.innerHTML = `<div style="padding:10px 12px 0"><button class="btn pop" id="fg" style="margin:0">🎯 משחק: איפה זה?</button></div>
      <div class="cards" style="--wc:${wc}">${list.map((it, k) => `<button class="wcard pop" data-i="${k}" aria-label="word_${it.id}"><div class="im" style="background-image:url('${imgUrl(it.img)}')" data-pic="${it.img}"></div><div class="wt">${esc(itemText(it))}</div></button>`).join('')}</div>`;
    $$('[data-i]', ws).forEach((b) => (b.onclick = () => {
      const it = list[+b.dataset.i];
      setDoing({ screen: 'words', item: itemText(it) });
      Voice.play(itemAudio(it));
      b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 350 });
      logEvent('word', { item: it.id, text: itemText(it) });
    }));
    $('#fg', ws).onclick = () => go('find', { cat: p.cat });
  }
  $$('[data-pic]', ws).forEach(async (d) => { const u = await mediaUrl('img/' + d.dataset.pic); if (u) d.style.backgroundImage = `url('${u}')`; });
};

// ---------- איפה זה? ----------
V.find = async (app, p) => {
  setDoing({ screen: 'games', game: 'find' });
  app.classList.add('light');
  app.innerHTML = topBar('🔍 איפה זה?', '') + '<div class="stars" id="st"></div><div class="question" id="q"></div><div class="screen"><div class="cards" id="fc" style="--wc:2;max-width:620px;margin:0 auto"></div></div>';
  wireHome(app);
  $('.ttl', app).style.color = '#5E35B1';
  const cu = await curriculum();
  let pool = levelItems(cu).filter((i) => !p.cat || i.cat === p.cat);
  if (pool.length < 4) pool = levelItems(cu);
  let stars = 0, locked = false, target = null; const found = [];
  const started = Date.now();
  const round = () => {
    locked = false;
    const opts = shuffle(pool).slice(0, 4);
    target = rnd(opts);
    $('#q', app).textContent = `איפה ${itemText(target)}?`;
    $('#fc', app).innerHTML = opts.map((it) => `<button class="wcard pop" data-id="${it.id}" aria-label="${it.id === target.id ? 'answer_right' : 'answer_' + it.id}"><div class="im" style="background-image:url('${imgUrl(it.img)}')" data-pic="${it.img}"></div></button>`).join('');
    $$('[data-pic]', app).forEach(async (d) => { const u = await mediaUrl('img/' + d.dataset.pic); if (u) d.style.backgroundImage = `url('${u}')`; });
    Voice.play(itemAudio(target) + '_q');
    $$('[data-id]', app).forEach((b) => (b.onclick = () => {
      if (locked) return;
      const it = opts.find((o) => o.id === b.dataset.id);
      if (it.id === target.id) {
        locked = true; stars++; if (!found.includes(target.id)) found.push(target.id);
        b.classList.add('ok');
        $('#st', app).textContent = '⭐'.repeat(stars % 5 || 5);
        const praise = rnd(['p/good1', 'p/good2', 'p/good3', 'p/good5', 'p/good4_' + gender()]);
        const fin = stars % 5 === 0;
        Voice.playSeq([praise, itemAudio(it)].concat(fin ? ['p/round_' + gender()] : []), () => setTimeout(round, 400));
      } else {
        b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
        Voice.playSeq([itemAudio(it), itemAudio(target) + '_q']);
      }
    }));
  };
  round();
  cur.cleanup = () => logEvent('game', { game: 'find', seconds: Math.round((Date.now() - started) / 1000), score: stars, items: found });
};

// ---------- מחשבון ----------
V.calc = (app) => {
  setDoing({ screen: 'games', game: 'calc' });
  const started = Date.now(); let exercises = 0;
  app.innerHTML = `<div class="calc">${topBar('🧮 מחשבון', ' ')}
    <div class="disp"><div class="num" id="num" aria-label="calc_display">?</div><div class="dotsrow" id="dr"></div></div>
    <div class="keys" id="keys"></div></div>`;
  wireHome(app);
  $('.ttl', app).style.color = '#5E35B1';
  const colors = ['#EF5350', '#FF7043', '#FFB300', '#66BB6A', '#26A69A', '#29B6F6', '#5C6BC0', '#AB47BC', '#EC407A', '#8D6E63'];
  const layout = [7, 8, 9, '+', 4, 5, 6, '−', 1, 2, 3, '=', '🧽', 0];
  $('#keys', app).innerHTML = layout.map((k) => `<button class="k pop" data-k="${k}" aria-label="calc_${k === '+' ? 'plus' : k === '−' ? 'minus' : k === '=' ? 'eq' : k === '🧽' ? 'clear' : k}" style="background:${typeof k === 'number' ? colors[k] : k === '=' ? '#43A047' : k === '🧽' ? '#90A4AE' : '#7E57C2'}">${k}</button>`).join('');
  let a = null, op = null, b = null, res = null;
  const n = (x) => 'calc/n' + x;
  const draw = () => {
    const o = op === '+' ? ' + ' : op === '-' ? ' − ' : '';
    $('#num', app).textContent = a === null ? '?' : res !== null ? `${a}${o}${b} = ${res}` : `${a}${o}${b ?? ''}`;
    const dots = (k, c) => `<span style="color:${c}">${'●'.repeat(Math.min(k, 20))}</span>`;
    $('#dr', app).innerHTML = [a !== null ? dots(a, '#29B6F6') : '', op ? `<span style="color:#999"> ${op === '+' ? '+' : '−'} </span>` : '', b !== null ? dots(b, '#FF7043') : '', res !== null ? `<span style="color:#999"> = </span>${dots(res, '#43A047')}` : ''].join('');
  };
  $$('[data-k]', app).forEach((btn) => (btn.onclick = () => {
    const k = btn.dataset.k;
    if (/^\d$/.test(k)) {
      const d = +k;
      if (res !== null) { a = null; op = null; b = null; res = null; }
      if (op === null) a = d; else b = d;
      draw(); Voice.play(n(d));
    } else if (k === '+' || k === '−') {
      if (res !== null) { a = res; b = null; res = null; }
      if (a === null) a = 0;
      op = k === '+' ? '+' : '-'; b = null;
      draw(); Voice.play(op === '+' ? 'calc/plus' : 'calc/minus');
    } else if (k === '=') {
      if (a === null || op === null || b === null) return;
      const r = op === '+' ? a + b : a - b;
      if (r < 0) { $('#num', app).animate([{ transform: 'translateX(14px)' }, { transform: 'translateX(-14px)' }, { transform: 'none' }], { duration: 300 }); Voice.play('calc/oops'); return; }
      res = r; exercises++; draw();
      Voice.playSeq([n(a), op === '+' ? 'calc/plus' : 'calc/minus', n(b), 'calc/eq', n(r)]);
    } else { a = null; op = null; b = null; res = null; draw(); }
  }));
  draw();
  Voice.play('calc/hello');
  cur.cleanup = () => { const s = Math.round((Date.now() - started) / 1000); if (s >= 3) logEvent('game', { game: 'calc', seconds: s, score: exercises }); };
};

// ---------- המשפחה שלי ----------
V.photos = async (app) => {
  setDoing({ screen: 'games', game: 'photos' });
  const started = Date.now();
  app.style.background = '#2A1F3D';
  app.innerHTML = topBar('📸 המשפחה שלי') + '<div class="album" id="al"></div>';
  wireHome(app);
  const cu = await curriculum();
  const idx = mediaIndex();
  const fam = cu.items.filter((i) => i.cat === 'family' && i.img).sort((x, y) => (idx['img/' + y.img] ? 1 : 0) - (idx['img/' + x.img] ? 1 : 0));
  const al = $('#al', app);
  al.innerHTML = fam.map((it, k) => `<div class="photo"><div data-ph="${k}" data-pic="${it.img}" style="background-image:url('${imgUrl(it.img)}')"><span>${esc(itemText(it))}</span></div></div>`).join('');
  $$('[data-pic]', al).forEach(async (d) => { const u = await mediaUrl('img/' + d.dataset.pic); if (u) d.style.backgroundImage = `url('${u}')`; });
  $$('[data-ph]', al).forEach((d) => (d.onclick = () => Voice.play(itemAudio(fam[+d.dataset.ph]))));
  let last = -1;
  al.onscroll = () => {
    clearTimeout(al._t);
    al._t = setTimeout(() => { const i = Math.round(Math.abs(al.scrollLeft) / al.clientWidth); if (i !== last && fam[i]) { last = i; Voice.play(itemAudio(fam[i])); } }, 150);
  };
  if (fam[0]) { last = 0; setTimeout(() => Voice.play(itemAudio(fam[0])), 400); }
  cur.cleanup = () => { const s = Math.round((Date.now() - started) / 1000); if (s >= 3) logEvent('game', { game: 'photos', seconds: s }); };
};

// ---------- בלונים ----------
V.balloons = (app) => {
  setDoing({ screen: 'games', game: 'balloons' });
  const started = Date.now(); let popped = 0;
  app.innerHTML = '<div class="sky" id="sky"><div class="score" id="sc"></div></div>';
  $('#sky', app).insertAdjacentHTML('beforeend', `<div style="position:absolute;top:calc(env(safe-area-inset-top) + 10px);right:12px;z-index:3">${topBar('').replace('class="top"', 'class="top" style="padding:0"')}</div>`);
  wireHome(app);
  const sky = $('#sky', app);
  let ac = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  const pop = () => {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(600, ac.currentTime); o.frequency.exponentialRampToValueAtTime(80, ac.currentTime + 0.15);
    g.gain.setValueAtTime(0.4, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.01, ac.currentTime + 0.18);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.2);
  };
  const colors = ['#EF5350', '#FFB300', '#66BB6A', '#29B6F6', '#AB47BC', '#EC407A', '#FF7043'];
  const spawn = () => {
    if (!sky.isConnected) return;
    const b = document.createElement('div');
    b.className = 'balloon';
    const w = sky.clientWidth;
    b.style.left = Math.random() * (w - 100) + 'px';
    b.style.background = rnd(colors);
    b.style.animationDuration = (6 + Math.random() * 3) + 's';
    b.onpointerdown = () => {
      if (b.classList.contains('popped')) return;
      b.classList.add('popped'); pop(); popped++;
      $('#sc', app).textContent = '🎈 ' + popped;
      if (popped % 10 === 0) Voice.play(rnd(['p/good1', 'p/good2', 'p/good3']));
      setTimeout(() => b.remove(), 300);
    };
    b.addEventListener('animationend', () => b.remove());
    sky.appendChild(b);
    setTimeout(spawn, 800 + Math.random() * 500);
  };
  spawn();
  cur.cleanup = () => { try { ac && ac.close(); } catch (e) {} const s = Math.round((Date.now() - started) / 1000); if (s >= 3) logEvent('game', { game: 'balloons', seconds: s, score: popped }); };
};

// ---------- זיכרון ----------
V.memory = async (app) => {
  setDoing({ screen: 'games', game: 'memory' });
  const started = Date.now(); let rounds = 0;
  app.classList.add('light');
  app.innerHTML = topBar('🃏 זיכרון') + '<div class="screen"><div class="mem" id="mem"></div></div>';
  wireHome(app);
  $('.ttl', app).style.color = '#5E35B1';
  const cu = await curriculum();
  const pool = cu.items.filter((i) => i.kind === 'word' && i.img && ['animals', 'vehicles', 'food'].includes(i.cat));
  const deal = () => {
    const pairs = innerWidth >= 700 ? 4 : 3;
    const pick = shuffle(pool).slice(0, pairs);
    const cards = shuffle(pick.concat(pick));
    const mem = $('#mem', app);
    mem.style.setProperty('--mc', pairs === 4 ? 4 : 3);
    mem.innerHTML = cards.map((it, k) => `<button class="mcard" data-m="${k}"><div class="in"><div class="f">❓</div><div class="b" style="background-image:url('${imgUrl(it.img)}')"></div></div></button>`).join('');
    let open = [], busy = false, done = 0;
    $$('[data-m]', mem).forEach((el) => (el.onclick = () => {
      if (busy || el.classList.contains('open')) return;
      el.classList.add('open'); open.push(el);
      const it = cards[+el.dataset.m];
      if (open.length === 2) {
        busy = true;
        const [x, y] = open;
        if (cards[+x.dataset.m].id === cards[+y.dataset.m].id) {
          Voice.playSeq([itemAudio(it)]);
          setTimeout(() => { x.classList.add('done'); y.classList.add('done'); open = []; busy = false; done++;
            if (done === pairs) { rounds++; Voice.playSeq(['p/round_' + gender()], () => setTimeout(deal, 600)); } }, 500);
        } else setTimeout(() => { x.classList.remove('open'); y.classList.remove('open'); open = []; busy = false; }, 1000);
      }
    }));
  };
  deal();
  cur.cleanup = () => { const s = Math.round((Date.now() - started) / 1000); if (s >= 3) logEvent('game', { game: 'memory', seconds: s, score: rounds }); };
};

// ---------- ציור ----------
V.paint = (app) => {
  setDoing({ screen: 'games', game: 'paint' });
  const started = Date.now();
  app.innerHTML = `<div class="paint">${topBar('🎨 ציור', ' ').replace('class="top"', 'class="top" style="background:#F5F1FF;color:#5E35B1"')}<canvas id="cv"></canvas><div class="palette" id="pal"></div></div>`;
  wireHome(app);
  const cv = $('#cv', app); const ctx = cv.getContext('2d');
  const fit = () => { const r = cv.getBoundingClientRect(); const d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; ctx.scale(d, d); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, r.width, r.height); };
  setTimeout(fit, 50);
  let color = '#EF5350';
  const colors = ['#EF5350', '#FF7043', '#FFEB3B', '#66BB6A', '#29B6F6', '#5C6BC0', '#AB47BC', '#EC407A', '#8D6E63', '#212121'];
  $('#pal', app).innerHTML = colors.map((c) => `<button data-c="${c}" style="background:${c}" class="${c === color ? 'on' : ''}"></button>`).join('') + '<button data-c="clear" style="background:#fff;font-size:26px">🧽</button>';
  $$('[data-c]', app).forEach((b) => (b.onclick = () => {
    if (b.dataset.c === 'clear') { const r = cv.getBoundingClientRect(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, r.width, r.height); return; }
    color = b.dataset.c; $$('[data-c]', app).forEach((x) => x.classList.toggle('on', x === b));
  }));
  const last = {};
  const pos = (t) => { const r = cv.getBoundingClientRect(); return [t.clientX - r.left, t.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); last[e.pointerId] = pos(e); });
  cv.addEventListener('pointermove', (e) => {
    const l = last[e.pointerId]; if (!l) return;
    const p = pos(e); ctx.strokeStyle = color; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last[e.pointerId] = p;
  });
  const end = (e) => { delete last[e.pointerId]; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cur.cleanup = () => { const s = Math.round((Date.now() - started) / 1000); if (s >= 3) logEvent('game', { game: 'paint', seconds: s }); };
};

// ---------- כמה יש? ----------
V.count = (app) => {
  setDoing({ screen: 'games', game: 'count' });
  const started = Date.now(); let stars = 0, answered = false, n = 1;
  app.classList.add('light');
  app.innerHTML = topBar('🔢 כמה יש?') + '<div class="stars" id="st"></div><div class="screen" style="display:flex;flex-direction:column;align-items:center"><div id="things" style="font-size:64px;text-align:center;padding:20px;line-height:1.3;max-width:520px"></div><div id="ans" style="display:flex;gap:12px;direction:ltr;padding:10px"></div></div>';
  wireHome(app);
  $('.ttl', app).style.color = '#5E35B1';
  const things = ['🍎', '🐶', '🚗', '⭐', '🎈', '🐟', '🌸', '🍌'];
  const colors = ['#EF5350', '#FFB300', '#66BB6A', '#29B6F6', '#AB47BC'];
  const next = () => {
    answered = false; n = 1 + Math.floor(Math.random() * 5);
    const t = rnd(things);
    $('#things', app).innerHTML = Array.from({ length: n }, (_, i) => `<span data-t="${i}" style="display:inline-block;margin:6px">${t}</span>`).join('');
    $$('[data-t]', app).forEach((s, i) => (s.onclick = () => { Voice.play('calc/n' + (i + 1)); s.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 300 }); }));
    $('#ans', app).innerHTML = [1, 2, 3, 4, 5].map((k) => `<button class="k pop" data-a="${k}" style="width:64px;height:64px;border-radius:50%;background:${colors[k - 1]};color:#fff;font-size:32px;font-weight:900;border:4px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.2)">${k}</button>`).join('');
    $$('[data-a]', app).forEach((b) => (b.onclick = () => {
      if (answered) return;
      if (+b.dataset.a === n) {
        answered = true; stars++; $('#st', app).textContent = '⭐'.repeat(stars % 5 || 5);
        Voice.playSeq(['calc/n' + n, rnd(['p/good1', 'p/good2', 'p/good3'])], () => setTimeout(next, 400));
      } else { b.animate([{ transform: 'translateX(8px)' }, { transform: 'translateX(-8px)' }, { transform: 'none' }], { duration: 300 }); Voice.play('calc/n' + b.dataset.a); }
    }));
    Voice.play('p/howmany');
  };
  next();
  cur.cleanup = () => logEvent('game', { game: 'count', seconds: Math.round((Date.now() - started) / 1000), score: stars });
};

// יציאה ממסך: סיכום המשחק
function cleanupCur() { try { cur.cleanup && cur.cleanup(); } catch (e) {} cur.cleanup = null; }

// ---------- הפעלה ----------
(function boot() {
  window.addEventListener('pagehide', () => { cleanupCur(); sync(); });
  if (!connected()) { cur = { name: 'setup', params: {} }; render(); return; }
  cur = { name: 'home', params: {} };
  render();
  sync();
})();
