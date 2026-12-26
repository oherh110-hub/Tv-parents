'use strict';
/* לוח הבקרה של ההורים. רץ בתוך WebView באנדרואיד, או בדפדפן (אייפון) עם web-bridge.js.
   כל הקריאות לשרת עוברות דרך window.Android: הגשר באפליקציה, או המימוש לדפדפן. */

const A = window.Android;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- גשר ----------------
let _id = 0;
const _cb = {};
window.__done = (id, ok, payload) => {
  const c = _cb[id];
  if (!c) return;
  delete _cb[id];
  ok ? c.res(payload) : c.rej(payload || { message: 'error' });
};
function call(method, ...args) {
  return new Promise((res, rej) => {
    const id = 'r' + ++_id;
    _cb[id] = { res, rej };
    try { A[method](id, ...args); } catch (e) { delete _cb[id]; rej({ message: String(e) }); }
  });
}
const rpc = (name, args) => call('rpc', name, JSON.stringify(args));
const yt = (args) => call('yt', JSON.stringify(args));

function errText(e) {
  const m = (e && (e.message || e.error)) || String(e || '');
  if (/unauthorized/.test(m)) return 'אין הרשאה. ייתכן שהמכשיר הוסר או שהמשפחה נמחקה.';
  if (/resolve host|timeout|failed to connect|network|Unable to|ConnectException|SocketTimeout|Load failed|Failed to fetch/i.test(m)) return 'אין חיבור לאינטרנט. נסו שוב.';
  if (/quota/i.test(m)) return 'הגעתם למכסת החיפושים היומית של YouTube. נסו מחר.';
  return m;
}

// ---------------- קבועים ----------------
const AVATARS = ['🦁', '🐯', '🐻', '🐼', '🐨', '🐰', '🦊', '🐶', '🐱', '🐵', '🦄', '🐸', '🐧', '🐥', '🦖', '🐳', '🚀', '⭐', '🌈', '⚽', '🎈', '🧸', '👑', '🦋'];
const COLORS = ['#7E57C2', '#5C6BC0', '#29B6F6', '#26A69A', '#66BB6A', '#FFB300', '#FF7043', '#EC407A'];
const GAMES = [
  { id: 'balloons', e: '🎈', n: 'בלונים', d: 'מפוצצים בלונים צבעוניים' },
  { id: 'memory', e: '🃏', n: 'זיכרון', d: 'מוצאים זוגות של חיות' },
  { id: 'shadow', e: '🐘', n: 'צללים', d: 'איזו חיה מתאימה לצל?' },
  { id: 'paint', e: '🎨', n: 'ציור', d: 'מציירים באצבע ומדביקים מדבקות' },
  { id: 'count', e: '🔢', n: 'כמה יש?', d: 'סופרים חפצים ובוחרים מספר' },
];
const WORD_GAMES = [
  { id: 'say', e: '🦜', n: 'תגיד אחריי', d: 'שומעים, אומרים, והטלפון מקשיב ונותן כוכבים' },
  { id: 'find', e: '🔍', n: 'מצא את התמונה', d: 'שומעים מילה ומוצאים את התמונה' },
  { id: 'letters', e: 'אבג', n: 'אותיות', d: 'מכירים אותיות עם קריינות' },
];
const ALL_GAME_IDS = [...GAMES, ...WORD_GAMES].map((g) => g.id);
/** אפליקציות במסך הבית של הילד (פועלות כברירת מחדל; ההורה יכול לכבות) */
const KID_APPS = [
  { id: 'calc', e: '🧮', n: 'מחשבון', d: 'ספרות, ועוד, פחות ושווה. כל לחיצה נאמרת בקול' },
  { id: 'photos', e: '📸', n: 'המשפחה שלי', d: 'אלבום תמונות המשפחה, כל תמונה אומרת את השם' },
  { id: 'camera', e: '📷', n: 'מצלמה', d: 'מצלמה וסלפי בתוך העולם של הילד. התמונות נשארות רק באפליקציה' },
  { id: 'panel', e: '🎛️', n: 'בהירות, קול ואינטרנט', d: 'כפתור קטן למעלה במסך הבית: הילד משנה בהירות ועוצמה ומדליק Wi-Fi' },
  { id: 'music', e: '🎵', n: 'שירים וסיפורים', d: 'קופסת נגינה עם מנגינות ילדים, ומה שאתם מקליטים בלשונית "שירים וסיפורים"' },
  { id: 'msg', e: '🎤', n: 'הודעה לאבא ואמא', d: 'הילד מקליט הודעה קולית ואתם שומעים ועונים בלשונית "פעילות"' },
  { id: 'timer', e: '⏲️', n: 'טיימר', d: 'טיימר עם תמונה ("עוד 5 דקות מצחצחים"). אפשר גם לשלוח מכאן' },
];
/** אפליקציות שנדלקות ונכבות ברשימת appsOff */
const APP_OFF_IDS = KID_APPS.map((a) => a.id);
/** משחקים גדולים לילדים גדולים יותר (ארוזים באפליקציה, עובדים בלי אינטרנט). age = מאיזה גיל מופעלים מעצמם */
const WEB_GAMES = [
  { id: 'play', e: '🧸', n: 'משחקי דמיון', d: 'מקלחת לבובה, ארוחה, גלידריה, רופא, פיצרייה ולילה טוב. משחק בסגנון קלינאית תקשורת: מילים, בקשות ותורות', age: 2 },
  { id: 'ants', e: '🐜', n: 'כפר הנמלים', d: 'בונים כפר נמלים, אוספים בלוטים ומגדלים את המושבה', age: 5 },
  { id: 'moto', e: '🏍️', n: 'אופנועים', d: 'רוכבים בכביש ובשטח, 13 אופנועים, מוסך ושדרוגים', age: 7 },
];
/** כל מה שיכול להופיע במסך הבית של הילד, בסדר הרגיל */
const HOME_APPS = [
  { id: 'paint', e: '🎨', n: 'ציור' }, { id: 'balloons', e: '🎈', n: 'בלונים' }, { id: 'count', e: '🔢', n: 'כמה יש?' },
  { id: 'memory', e: '🃏', n: 'זיכרון' }, { id: 'shadow', e: '🐘', n: 'מה מסתתר?' },
  ...WEB_GAMES.map((g) => ({ id: g.id, e: g.e, n: g.n })),
  { id: 'letters', e: 'אבג', n: 'אותיות' }, { id: 'calc', e: '🧮', n: 'מחשבון' }, { id: 'photos', e: '📸', n: 'המשפחה' },
  { id: 'camera', e: '📷', n: 'מצלמה' }, { id: 'music', e: '🎵', n: 'שירים וסיפורים' },
  { id: 'msg', e: '🎤', n: 'הודעה לאבא ואמא' }, { id: 'timer', e: '⏲️', n: 'טיימר' },
];
/** טיימר עם תמונה: אותן תמונות כמו בטאבלט */
const TIMER_WHAT = [['🦷', 'מצחצחים שיניים'], ['🛁', 'מתקלחים'], ['🧸', 'אוספים צעצועים'], ['🍽️', 'אוכלים'], ['😴', 'הולכים לישון'], ['📺', 'מכבים את הטאבלט'], ['👟', 'מתלבשים ויוצאים'], ['🎮', 'עוד קצת משחק']];
function timerHtml() {
  return `<label class="f" style="margin-top:0">מה עושים?</label>
    <div class="chips">${TIMER_WHAT.map(([e, t], i) => `<button class="chip-btn ${i === 0 ? 'on' : ''}" data-tw="${i}">${e} ${esc(t)}</button>`).join('')}</div>
    <label class="f">בעוד כמה דקות?</label>
    <div class="chips">${[1, 2, 5, 10, 15, 30].map((m) => `<button class="chip-btn ${m === 5 ? 'on' : ''}" data-tm="${m}">${m === 1 ? 'דקה' : m + ' דק׳'}</button>`).join('')}</div>`;
}
/** מחבר את הבחירות; מחזיר פונקציה שנותנת את מה שנבחר */
function wireTimer(el) {
  let w = 0, m = 5;
  $$('[data-tw]', el).forEach((b) => b.onclick = () => { w = +b.dataset.tw; $$('[data-tw]', el).forEach((x) => x.classList.toggle('on', x === b)); });
  $$('[data-tm]', el).forEach((b) => b.onclick = () => { m = +b.dataset.tm; $$('[data-tm]', el).forEach((x) => x.classList.toggle('on', x === b)); });
  return () => ({ min: m, emoji: TIMER_WHAT[w][0], label: TIMER_WHAT[w][1] });
}
async function sendTimer(d, t) {
  await rpc('send_command', { p_token: token(), p_device_id: d.id, p_type: 'message',
    p_payload: { emoji: t.emoji, text: `⏰ עוד ${t.min === 1 ? 'דקה' : t.min + ' דקות'} ${t.label}`, timer: t } });
  toast(`⏲️ נשלח טיימר: ${t.min === 1 ? 'דקה' : t.min + ' דקות'}`);
}
/** הודעה קולית מההורה לטאבלט של הילד */
async function sendVoice(d, blob) {
  if (blob.size > 700000) throw new Error('ההקלטה ארוכה מדי. עד דקה בערך');
  await rpc('send_command', { p_token: token(), p_device_id: d.id, p_type: 'message',
    p_payload: { emoji: '🎤', text: '', voice: { b64: await blobToB64(blob), mime: blob.type || 'audio/webm' } } });
  toast('🎤 ההודעה נשלחה');
}
function voiceSheet(c) {
  const d = bestDevice(c);
  if (!d) return toast('אין טאבלט משויך');
  sheet(`<h3>🎤 הודעה ל${esc(c.name)}</h3>
    <p class="muted small" style="margin-top:-6px">לוחצים, מדברים, ולוחצים שוב. ${esc(c.name)} ישמע מיד בטאבלט.</p>
    <button class="btn" id="vrec">🔴 להתחיל להקליט</button>`, (el, close) => {
    let on = false, t0 = 0, tick = 0;
    $('#vrec', el).onclick = async () => {
      const b = $('#vrec', el);
      if (!on) {
        try { await recordStart(); } catch (e) { return toast(errText(e)); }
        on = true; t0 = Date.now();
        tick = setInterval(() => { const sec = Math.round((Date.now() - t0) / 1000); b.textContent = `⏹️ לעצור ולשלוח (${sec})`; if (sec >= 60) b.click(); }, 500);
        b.textContent = '⏹️ לעצור ולשלוח';
        return;
      }
      clearInterval(tick); on = false;
      const blob = await recordStop();
      close();
      if (!blob || blob.size < 1500) return toast('קצר מדי');
      try { await sendVoice(d, blob); } catch (e) { toast(errText(e)); }
    };
  });
}
/** תפקידי המשפחה, ואפשר כמה תמונות לכל תפקיד (שני סבים, שלושה אחים...) */
const FAMILY_MAX = 9;
const STICKERS = ['❤️', '😘', '⭐', '🌈', '🦄', '🎉', '👍', '🤗', '🍦', '🐶'];
const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const DEFAULT_BLOCKED = ['kill', 'killer', 'murder', 'horror', 'scary', 'creepy', 'gore', 'blood', 'death', 'dead', 'die', 'gun', 'shoot', 'shooting', 'war', 'zombie', 'ghost', 'nightmare', 'scream', 'fight', 'prank', 'huggy wuggy', 'poppy playtime', 'momo', 'granny', 'five nights', 'fnaf', 'squid game', 'mortal kombat', 'sex', 'porn', '18+', 'nsfw', 'curse', 'swear', 'רצח', 'הורג', 'הרג', 'מוות', 'מת', 'דם', 'אימה', 'מפחיד', 'מפחידה', 'אקדח', 'ירי', 'מלחמה', 'זומבי', 'רוח רפאים', 'סיוט', 'צרחות', 'אלימות', 'מכות', 'פיגוע', 'טרור', 'קללות', 'סקס'];
const SEARCH_TIPS = ['ערוץ הופ', 'ילדות ישראלית', 'בייבי', 'שירי ילדים', 'Pinkfong', 'Cocomelon', 'Super Simple Songs'];
const VIDEO_TIPS = ['שירי ילדים', 'שיר ערש', 'אוטובוס עם גלגלים', 'מכבי אש לילדים', 'חיות בחווה', 'ספירה לילדים'];

// ---------------- מצב ----------------
const S = { boot: null, st: null, stack: [], tab: {}, act: {}, timers: {}, curriculum: null };
const token = () => S.boot.parentToken;
const WEB = () => !!(S.boot && S.boot.web);

function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function dayKey(iso) {
  const d = new Date(iso);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function ago(iso) {
  if (!iso) return 'אף פעם';
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'עכשיו';
  if (s < 3600) return 'לפני ' + Math.floor(s / 60) + ' דק׳';
  if (s < 86400) return 'לפני ' + Math.floor(s / 3600) + ' ש׳';
  return 'לפני ' + Math.floor(s / 86400) + ' ימים';
}
const hhmm = (iso) => { const d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function fmtMin(m) {
  m = Math.round(m || 0);
  if (m < 60) return m + ' דק׳';
  const h = Math.floor(m / 60), r = m % 60;
  return h + ' ש׳' + (r ? ' ו-' + r + ' דק׳' : '');
}
function fmtSec(s) { s = Math.round(s || 0); return s < 60 ? s + ' שנ׳' : Math.round(s / 60) + ' דק׳'; }
const isOnline = (d) => d.last_seen && Date.now() - Date.parse(d.last_seen) < 75000;

// ---------------- רכיבי ממשק ----------------
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}
let _sheetClose = null;
function sheet(html, onMount) {
  closeSheet();
  const layer = $('#layer');
  layer.innerHTML = `<div class="scrim"><div class="sheet"><div class="grab"></div>${html}</div></div>`;
  const scrim = $('.scrim', layer);
  const close = () => { layer.innerHTML = ''; _sheetClose = null; };
  scrim.addEventListener('click', (e) => { if (e.target === scrim) close(); });
  _sheetClose = close;
  if (onMount) onMount($('.sheet', layer), close);
  return close;
}
function closeSheet() { if (_sheetClose) { _sheetClose(); return true; } return false; }
function confirmBox(title, text, okLabel = 'אישור', danger = false) {
  return new Promise((res) => {
    sheet(`<h3>${esc(title)}</h3><p class="muted" style="line-height:1.6">${esc(text)}</p>
      <button class="btn ${danger ? 'danger' : ''}" id="ok">${esc(okLabel)}</button>
      <button class="btn secondary" id="no">ביטול</button>`, (el, close) => {
      $('#ok', el).onclick = () => { close(); res(true); };
      $('#no', el).onclick = () => { close(); res(false); };
    });
  });
}
function sw(id, on, label, sub = '') {
  return `<div class="li"><div class="grow"><div class="t">${label}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>
    <label class="sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></label></div>`;
}
function seg(id, options, value) {
  return `<div class="seg" id="${id}">${options.map(([v, l]) => `<button data-v="${esc(v)}" class="${String(v) === String(value) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function onSeg(root, id, fn) {
  $$(`#${id} button`, root).forEach((b) => b.onclick = () => {
    $$(`#${id} button`, root).forEach((x) => x.classList.toggle('on', x === b));
    fn(b.dataset.v);
  });
}
const avatar = (c, cls = '') => `<div class="av ${cls}" style="background:${esc(c.color || '#7E57C2')}">${esc(c.avatar || '🙂')}</div>`;
const backIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
const refreshIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg>';

function topbar({ title, sub = '', back = false, right = '' }) {
  $('#top').innerHTML = `<div class="top"><div class="row">
    ${back ? `<button class="icon-btn" id="tb-back" aria-label="חזרה">${backIcon}</button>` : ''}
    <div class="grow"><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    <span id="saving"></span>${right}</div></div>`;
  if (back) $('#tb-back').onclick = () => window.goBack();
}
function setSaving(t) {
  const el = $('#saving');
  if (!el) return;
  el.innerHTML = t ? `<span class="saving">${esc(t)}</span>` : '';
  if (t === 'נשמר ✓') setTimeout(() => { if (el.textContent === 'נשמר ✓') el.innerHTML = ''; }, 1500);
}
const app = () => $('#app');

// ---------------- ניווט ----------------
function go(name, params = {}) { S.stack.push({ name, params }); render(); window.scrollTo(0, 0); }
function replace(name, params = {}) { S.stack = [{ name, params }]; render(); window.scrollTo(0, 0); }
function back() {
  if (S.stack.length > 1) { S.stack.pop(); render(); window.scrollTo(0, 0); return true; }
  return false;
}
let _liveClose = null;
window.goBack = () => (_liveClose ? (_liveClose(), true) : false) || closeSheet() || back();
window.onResumeApp = () => {
  if (!S.boot || !S.boot.parentToken) return;
  if (cur() === 'family' && !$('.scrim')) render();   // חזרה מהגדרות הטלפון: מרעננים את מצב ההרשאות
  refresh(true);
};
function render() {
  const v = S.stack[S.stack.length - 1];
  (VIEWS[v.name] || VIEWS.onboard)(v.params || {});
}
const cur = () => S.stack[S.stack.length - 1]?.name;

// ---------------- נתונים ----------------
const child = (id) => (S.st?.children || []).find((c) => c.id === id);
const osOf = (d) => (d && d.now_doing && d.now_doing.os) || {};
const batt = (d) => (d.battery > 0 ? ` · ${osOf(d).charging ? '⚡' : '🔋'}${d.battery}%` : '');
function devicesOf(c) {
  const devs = S.st?.devices || [];
  if ((S.st?.children || []).length === 1) return devs;
  return devs.filter((d) => d.active_child_id === c.id);
}
const extraToday = (c) => (c.extra_day === today() ? c.extra_minutes || 0 : 0);
function ageText(c) {
  if (!c.birth_year) return '';
  const a = new Date().getFullYear() - c.birth_year;
  const girl = c.settings?.gender === 'f';
  if (a <= 0) return girl ? 'תינוקת' : 'תינוק';
  return (girl ? 'בת ' : 'בן ') + a;
}
const childAge = (c) => (c.birth_year ? new Date().getFullYear() - c.birth_year : 3);
/** משחק גדול פועל אצל הילד? בחירת ההורה, ואם לא בחר - לפי הגיל */
function webOn(c, g) {
  const o = (c.settings || {}).webGames || {};
  return g.id in o ? !!o[g.id] : childAge(c) >= g.age;
}
/** האם אפליקציה מופעלת במסך הבית (אותם כללים כמו בטאבלט) */
function homeOn(c, id) {
  const s = c.settings || {};
  const wg = WEB_GAMES.find((g) => g.id === id);
  if (wg) return s.gamesOn !== false && webOn(c, wg);
  if (APP_OFF_IDS.includes(id)) return !(s.appsOff || []).includes(id);
  const enabled = Array.isArray(s.games) ? s.games : ALL_GAME_IDS.slice();
  if (id === 'letters') return s.words !== false && enabled.includes(id);
  return s.gamesOn !== false && enabled.includes(id);
}
function setHomeOn(c, id, on) {
  const s = c.settings;
  const wg = WEB_GAMES.find((g) => g.id === id);
  if (wg) { setS(c, 'webGames.' + id, on); return; }
  if (APP_OFF_IDS.includes(id)) {
    const off = (s.appsOff || []).filter((x) => x !== id);
    if (!on) off.push(id);
    setS(c, 'appsOff', off);
    return;
  }
  const list = (Array.isArray(s.games) ? s.games : ALL_GAME_IDS.slice()).filter((x) => x !== id);
  if (on) list.push(id);
  setS(c, 'games', list);
}
/** סדר האפליקציות במסך הבית: מה שההורה סידר, ואחריו השאר בסדר הרגיל */
function homeOrder(c) {
  const saved = ((c.settings || {}).homeOrder || []).filter((id) => HOME_APPS.some((a) => a.id === id));
  return saved.concat(HOME_APPS.map((a) => a.id).filter((id) => !saved.includes(id)));
}
async function refresh(silent = false) {
  try {
    S.st = await rpc('parent_state', { p_token: token(), p_day: today() });
    if (!silent || cur() === 'home') render();
  } catch (e) {
    if (/unauthorized/.test(e.message || '')) {
      replace('lost');
    } else if (!silent) {
      app().innerHTML = `<div class="empty"><span class="e">📡</span>${esc(errText(e))}<br><br><button class="btn small" id="retry" style="margin:auto">נסו שוב</button></div>`;
      $('#retry').onclick = () => refresh();
    }
  }
}
function scheduleSave(c) {
  setSaving('שומר...');
  clearTimeout(S.timers[c.id]);
  S.timers[c.id] = setTimeout(() => saveChildNow(c).catch(() => {}), 450);
}
/** שומר את הילד עכשיו (בלי לחכות), למשל אחרי חסימה מתוך הצפייה החיה */
async function saveChildNow(c) {
  clearTimeout(S.timers[c.id]);
  setSaving('שומר...');
  try {
    const r = await rpc('save_child', { p_token: token(), p_child: { id: c.id, name: c.name, avatar: c.avatar, color: c.color, birth_year: c.birth_year ?? '', settings: c.settings } });
    Object.assign(c, r);
    setSaving('נשמר ✓');
  } catch (e) { setSaving(''); toast('לא נשמר: ' + errText(e)); throw e; }
}
function setS(c, path, value) {
  const parts = path.split('.');
  let o = (c.settings = c.settings || {});
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]] = o[parts[i]] || {};
  o[parts[parts.length - 1]] = value;
  scheduleSave(c);
}
function defaultSettings({ birthYear, gender, legacy }) {
  const age = birthYear ? new Date().getFullYear() - birthYear : 3;
  const s = {
    videos: true, channels: [], games: ALL_GAME_IDS.slice(), gamesOn: true, words: true,
    learn: { level: age <= 3 ? 1 : age <= 5 ? 2 : 3, cats: [] },
    // ברירות מחדל לפי ההמלצות לגיל הרך (AAP): עד שעה מסך ביום, בלי מסך בשעה שלפני השינה,
    // ובלי Shorts עד גיל 5 (גלילה אינסופית בלי סוף ברור). ההורה משנה הכל בלשונית הזמן ובסרטונים.
    gender: gender || 'm', dailyLimit: 60, bedtime: { on: true, from: '19:30', to: '07:00' },
    breakEvery: 0, videoColumns: 1, shorts: age <= 5 ? 'none' : 'all', kidsOnly: false,
  };
  if (legacy) {
    if (Array.isArray(legacy.channels)) s.channels = legacy.channels;
    if (Array.isArray(legacy.blocked)) s.blockedWords = legacy.blocked;
    if (legacy.columns) s.videoColumns = legacy.columns;
  }
  return s;
}
function curriculum() {
  if (!S.curriculum) { try { S.curriculum = JSON.parse(A.curriculum()); } catch (e) { S.curriculum = {}; } }
  return S.curriculum;
}

// =================================================================
//                              מסכים
// =================================================================
const VIEWS = {};

// ---------- פתיחה ----------
VIEWS.onboard = () => {
  topbar({ title: 'הטלוויזיה שלי', sub: 'עולם בטוח לילדים, שליטה מלאה להורים' });
  app().innerHTML = `
    <div class="hero"><img src="mascot.png" alt=""><h2>ברוכים הבאים! 👋</h2>
      <p>בכמה צעדים קצרים מגדירים משפחה, מוסיפים ילדים ומחברים מכשירים.</p></div>
    <button class="big-choice" data-go="login"><div class="e">🔑</div><div><b>התחברות</b><span>עם שם משתמש וסיסמה</span></div></button>
    <button class="big-choice" data-go="create"><div class="e">👨‍👩‍👧</div><div><b>משפחה חדשה</b><span>יוצרים משפחה, קוד הורים ופרופיל לילד</span></div></button>
    ${!WEB() && A.canScan && A.canScan() ? '<button class="big-choice" id="scanqr"><div class="e">📷</div><div><b>סריקת קוד QR</b><span>מכוונים לקוד שבטלפון של ההורה, וזהו</span></div></button>' : ''}
    ${WEB() ? '' : '<button class="big-choice" data-go="joinDevice"><div class="e">🧒</div><div><b>זה מכשיר של ילד</b><span>מחברים אותו למשפחה עם קוד מההורה</span></div></button>'}
    ${WEB() ? '<div class="small muted" style="text-align:center;margin-top:14px;line-height:1.6">מצב ילד עובד בטלפון אנדרואיד. מכאן מנהלים את המשפחה מרחוק.</div>' : ''}
    ${S.boot.fromKid ? '<button class="btn secondary" id="close">↩ חזרה לילד</button>' : ''}`;
  $$('[data-go]').forEach((b) => b.onclick = () => go(b.dataset.go));
  if ($('#scanqr')) $('#scanqr').onclick = () => A.scanQr();
  if ($('#close')) $('#close').onclick = () => A.close();
};

// ---------- יצירת משפחה ----------
VIEWS.create = () => {
  topbar({ title: 'משפחה חדשה', sub: 'שלב 1 מתוך 2', back: true });
  app().innerHTML = `<div class="card">
      <label class="f">שם המשפחה</label><input class="input" id="fam" placeholder="למשל: משפחת כהן" maxlength="40">
      <label class="f">איך לקרוא לך?</label><input class="input" id="me" placeholder="למשל: אבא" maxlength="30">
      <label class="f">קוד הורים (4 עד 8 ספרות)</label><input class="input code-input" id="pin" inputmode="numeric" type="password" maxlength="8">
      <label class="f">שוב את הקוד</label><input class="input code-input" id="pin2" inputmode="numeric" type="password" maxlength="8">
      <div class="small muted" style="margin-top:10px;line-height:1.6">הקוד הזה פותח את מסך ההורים בכל המכשירים של המשפחה. הילד לא רואה אותו.</div>
    </div>
    <div class="card">
      <b>👤 התחברות מטלפונים אחרים</b>
      <div class="small muted" style="margin:4px 0 2px;line-height:1.6">שם משתמש וסיסמה כדי להיכנס לאותו חשבון מאייפון או מטלפון אחר. אפשר גם אחר כך.</div>
      <label class="f">שם משתמש</label><input class="input" id="nu" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40">
      <label class="f">סיסמה (לפחות 6 תווים)</label><input class="input" id="np" type="password" autocomplete="new-password" maxlength="100">
      <div class="err" id="err"></div>
    </div>
    <button class="btn" id="go">צור משפחה ✨</button>`;
  $('#go').onclick = async () => {
    const fam = $('#fam').value.trim(), me = $('#me').value.trim(), pin = $('#pin').value, pin2 = $('#pin2').value;
    const err = $('#err');
    if (!/^\d{4,8}$/.test(pin)) return (err.textContent = 'הקוד צריך להיות 4 עד 8 ספרות');
    if (pin !== pin2) return (err.textContent = 'הקודים לא זהים');
    const nu = $('#nu').value.trim(), np = $('#np').value;
    if ((nu || np) && (nu.length < 2 || np.length < 6)) return (err.textContent = 'לשם משתמש צריך לפחות 2 תווים ולסיסמה לפחות 6 (או להשאיר את שניהם ריקים)');
    $('#go').disabled = true;
    $('#go').textContent = 'יוצר...';
    try {
      const r = await rpc('create_family', WEB() ? { p_family_name: fam, p_parent_name: me, p_device_name: null, p_web: true }
        : { p_family_name: fam, p_parent_name: me, p_device_name: S.boot.deviceName });
      A.saveSession(JSON.stringify(r));
      S.boot.parentToken = r.parent_token;
      S.boot.deviceToken = r.device_token;
      S.boot.deviceId = r.device_id;
      const h = JSON.parse(A.hashPin(pin));
      await rpc('set_family', { p_token: token(), p_name: null, p_pin_salt: h.salt, p_pin_hash: h.hash });
      if (nu && np) {
        const lr = await rpc('set_login', { p_token: token(), p_login: nu, p_password: np });
        if (lr.error) toast(lr.error === 'login_taken' ? 'שם המשתמש תפוס. אפשר לבחור אחר ב-⚙️ המשפחה.' : 'שם המשתמש לא נשמר. אפשר להגדיר ב-⚙️ המשפחה.');
      }
      replace('childForm', { first: true });
    } catch (e) {
      err.textContent = errText(e);
      $('#go').disabled = false;
      $('#go').textContent = 'צור משפחה ✨';
    }
  };
};

// ---------- התחברות עם שם משתמש וסיסמה ----------
VIEWS.login = () => {
  topbar({ title: 'התחברות', sub: 'לחשבון ההורה שלך', back: true });
  app().innerHTML = `<div class="card">
      <label class="f" style="margin-top:0">שם משתמש</label>
      <input class="input" id="u" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40">
      <label class="f">סיסמה</label>
      <input class="input" id="pw" type="password" autocomplete="current-password" maxlength="100">
      <div class="err" id="err"></div>
    </div>
    <button class="btn" id="go">התחברות</button>
    <div class="small muted" style="text-align:center;margin:16px 8px 8px;line-height:1.7">אין לך עדיין שם משתמש? בטלפון שכבר מחובר: ⚙️ המשפחה ← "👤 החשבון שלי".</div>
    <button class="btn secondary" data-go="joinParent">🔢 התחברות עם קוד מהורה אחר</button>`;
  const submit = async () => {
    const u = $('#u').value.trim(), pw = $('#pw').value, err = $('#err');
    if (!u || !pw) return (err.textContent = 'צריך שם משתמש וסיסמה');
    $('#go').disabled = true; $('#go').textContent = 'מתחבר...'; err.textContent = '';
    try {
      const r = await rpc('login', { p_login: u, p_password: pw, p_label: WEB() ? 'דפדפן' : S.boot.deviceName });
      if (r.error) {
        err.textContent = r.error === 'too_many_attempts' ? 'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.' : 'שם המשתמש או הסיסמה לא נכונים.';
        $('#go').disabled = false; $('#go').textContent = 'התחברות';
        return;
      }
      const reg = WEB() ? {} : await rpc('register_device', { p_token: r.parent_token, p_device_name: S.boot.deviceName });
      const sess = Object.assign({ parent_token: r.parent_token, family_id: r.family_id }, reg);
      A.saveSession(JSON.stringify(sess));
      S.boot.parentToken = r.parent_token;
      S.boot.deviceToken = reg.device_token || null;
      S.boot.deviceId = reg.device_id || null;
      await refresh(true);
      if (!WEB()) { try { await call('syncNow'); } catch (e) {} }
      replace('home');
      toast('ברוך הבא, ' + (r.name || '') + ' 👋');
    } catch (e) {
      err.textContent = errText(e);
      $('#go').disabled = false; $('#go').textContent = 'התחברות';
    }
  };
  $('#go').onclick = submit;
  $('#pw').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  $$('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));
};

function accountSheet(info) {
  sheet(`<h3>👤 החשבון שלי</h3>
    <div class="small muted" style="line-height:1.6;margin-bottom:6px">עם שם משתמש וסיסמה אפשר להתחבר כ-${esc(info.name || 'הורה')} מכל טלפון, אייפון או מחשב.</div>
    <label class="f">שם משתמש</label>
    <input class="input" id="nu" value="${esc(info.login || '')}" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" placeholder="למשל: ${esc(info.name || 'אבא')} ${esc((S.st?.family?.name || '').replace(/^משפחת\s*/, ''))}">
    <label class="f">${info.has_password ? 'סיסמה חדשה' : 'סיסמה'} (לפחות 6 תווים)</label>
    <input class="input" id="np" type="password" autocomplete="new-password" maxlength="100">
    <label class="f">שוב את הסיסמה</label>
    <input class="input" id="np2" type="password" autocomplete="new-password" maxlength="100">
    <div class="err" id="aerr"></div>
    <button class="btn" id="asave" style="margin-top:12px">שמירה</button>`, (el, close) => {
    $('#asave').onclick = async () => {
      const u = $('#nu').value.trim(), p1 = $('#np').value, p2 = $('#np2').value, err = $('#aerr');
      if (u.length < 2) return (err.textContent = 'שם משתמש קצר מדי');
      if (p1.length < 6) return (err.textContent = 'הסיסמה צריכה לפחות 6 תווים');
      if (p1 !== p2) return (err.textContent = 'הסיסמאות לא זהות');
      $('#asave').disabled = true;
      try {
        const r = await rpc('set_login', { p_token: token(), p_login: u, p_password: p1 });
        if (r.error) {
          err.textContent = r.error === 'login_taken' ? 'השם הזה כבר תפוס. נסו שם אחר (למשל עם שם המשפחה).' : r.error === 'short_password' ? 'הסיסמה צריכה לפחות 6 תווים' : 'שם משתמש לא תקין';
          $('#asave').disabled = false;
          return;
        }
        close();
        toast('נשמר ✓ שם המשתמש: ' + r.login);
        render();
      } catch (e) { err.textContent = errText(e); $('#asave').disabled = false; }
    };
  });
}

// ---------- טופס ילד (הוספה) ----------
VIEWS.childForm = ({ first }) => {
  const years = [];
  for (let y = new Date().getFullYear(); y >= new Date().getFullYear() - 14; y--) years.push(y);
  const st = { avatar: AVATARS[0], color: COLORS[0], gender: 'm' };
  topbar({ title: first ? 'הילד הראשון' : 'ילד חדש', sub: first ? 'שלב 2 מתוך 2' : '', back: !first });
  const legacyCount = first ? (S.boot.legacy?.channels || []).length : 0;
  app().innerHTML = `<div class="card">
      <label class="f">שם</label><input class="input" id="name" placeholder="למשל: נועם" maxlength="24">
      <label class="f">דמות</label><div class="emoji-grid" id="avs">${AVATARS.map((a, i) => `<button data-a="${a}" class="${i === 0 ? 'on' : ''}">${a}</button>`).join('')}</div>
      <label class="f">צבע</label><div class="swatches" id="cols">${COLORS.map((c, i) => `<button data-c="${c}" style="background:${c}" class="${i === 0 ? 'on' : ''}"></button>`).join('')}</div>
      <label class="f">שנת לידה</label><select class="input" id="by">${years.map((y) => `<option ${y === new Date().getFullYear() - 3 ? 'selected' : ''}>${y}</option>`).join('')}</select>
      <label class="f">בן או בת? (לניסוח המשפטים בלימוד הדיבור)</label>${seg('gender', [['m', '👦 בן'], ['f', '👧 בת']], 'm')}
      <div class="small muted" style="margin-top:14px;line-height:1.5">⏳ נתחיל עם שעה מסך ביום ושעת שינה מ-19:30, לפי ההמלצות לגיל הרך. אפשר לשנות בכל רגע בלשונית הזמן.</div>
      ${legacyCount ? `<div class="badge ok" style="margin-top:14px">✓ ${legacyCount} הערוצים שהגדרת קודם יועברו לפרופיל</div>` : ''}
      <div class="err" id="err"></div>
    </div>
    <button class="btn" id="go">${first ? 'סיום והתחלה 🚀' : 'הוסף ילד'}</button>`;
  $$('#avs button').forEach((b) => b.onclick = () => { st.avatar = b.dataset.a; $$('#avs button').forEach((x) => x.classList.toggle('on', x === b)); });
  $$('#cols button').forEach((b) => b.onclick = () => { st.color = b.dataset.c; $$('#cols button').forEach((x) => x.classList.toggle('on', x === b)); });
  onSeg(app(), 'gender', (v) => (st.gender = v));
  $('#go').onclick = async () => {
    const name = $('#name').value.trim();
    if (!name) return ($('#err').textContent = 'מה השם של הילד?');
    const by = +$('#by').value;
    $('#go').disabled = true;
    try {
      const c = await rpc('save_child', {
        p_token: token(),
        p_child: { name, avatar: st.avatar, color: st.color, birth_year: by, settings: defaultSettings({ birthYear: by, gender: st.gender, legacy: first ? S.boot.legacy : null }) },
      });
      if (first) A.setActiveChild(c.id);
      await refresh(true);
      replace('home');
      toast(first ? 'המשפחה מוכנה! 🎉' : 'נוסף ✓');
      if (first && !A.micGranted()) askMic();
    } catch (e) {
      $('#err').textContent = errText(e);
      $('#go').disabled = false;
    }
  };
};

function askMic() {
  sheet(`<h3>🎤 מיקרופון למשחק הדיבור</h3>
    <p class="muted" style="line-height:1.6">במשחק "תגיד אחריי" הטלפון מקשיב לילד ונותן לו כוכבים, ויש גם תוכי שחוזר על מה שהוא אומר. ההקלטות לא נשמרות ולא נשלחות לשום מקום.</p>
    <button class="btn" id="ok">אפשר מיקרופון</button><button class="btn secondary" id="no">אחר כך</button>`, (el, close) => {
    $('#ok', el).onclick = () => { A.requestMic(); close(); };
    $('#no', el).onclick = close;
  });
}

// ---------- הצטרפות ----------
function codeForm({ title, sub, withName, onCode, help, restore, code: preset, auto }) {
  topbar({ title, sub, back: true });
  app().innerHTML = `<div class="card">
      <label class="f">קוד (8 ספרות)</label><input class="input code-input" id="code" inputmode="numeric" maxlength="9" placeholder="••••••••">
      ${withName ? '<label class="f">איך לקרוא לך?</label><input class="input" id="name" placeholder="למשל: אמא" maxlength="30">' : ''}
      ${help ? '' : `<div class="small muted" style="margin-top:10px;line-height:1.6">את הקוד יוצרים בטלפון של ההורה: מסך הבית ← ${withName ? '"המשפחה" ← "הוסף הורה"' : '"חבר מכשיר"'}. הקוד תקף ל-15 דקות.</div>`}
      <div class="err" id="err"></div></div>
    <button class="btn" id="go">${help ? 'התחברות' : 'חיבור'}</button>
    ${!WEB() && A.canScan && A.canScan() ? '<button class="btn secondary" id="scan2">📷 סריקת קוד QR במקום להקליד</button>' : ''}
    ${help ? `<div class="card" style="margin-top:14px"><b>איפה מוצאים את הקוד?</b>${help}</div>` : ''}
    ${restore ? '<button class="btn secondary" id="torestore">♻️ יש לי קוד שחזור (מתחיל ב-p_)</button>' : ''}`;
  if ($('#torestore')) $('#torestore').onclick = () => go('restore');
  if ($('#scan2')) $('#scan2').onclick = () => A.scanQr();
  $('#code').focus();
  if (preset) {
    $('#code').value = preset;
    if (auto || !withName) setTimeout(() => $('#go') && $('#go').click(), 250);
    else { $('#err').textContent = ''; $('#name').focus(); toast('הקוד נסרק ✓ כתבו איך לקרוא לכם ולחצו "חיבור"'); }
  }
  $('#go').onclick = async () => {
    const code = $('#code').value.replace(/\D/g, '');
    if (code.length !== 8) return ($('#err').textContent = 'הקוד צריך להיות 8 ספרות');
    $('#go').disabled = true;
    try {
      const args = { p_code: code, p_name: withName ? $('#name').value.trim() : '', p_device_name: S.boot.deviceName };
      if (WEB()) { args.p_web = true; args.p_device_name = null; }
      const r = await rpc('join_family', args);
      if (r.error) {
        $('#err').textContent = r.error === 'too_many_attempts' ? 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.'
          : r.error === 'wrong_kind' ? 'זה קוד לחיבור מכשיר של ילד. צריך קוד הורה: בטלפון של ההורה ← ⚙️ המשפחה ← "הוספת הורה".'
          : 'הקוד שגוי או שפג תוקפו.';
        $('#go').disabled = false;
        return;
      }
      A.saveSession(JSON.stringify(r));
      if (r.parent_token) S.boot.parentToken = r.parent_token;
      S.boot.deviceToken = r.device_token;
      S.boot.deviceId = r.device_id;
      await onCode(r);
    } catch (e) {
      $('#err').textContent = errText(e);
      $('#go').disabled = false;
    }
  };
}
VIEWS.joinParent = (p) => codeForm({
  title: 'התחברות', sub: 'למשפחה שכבר קיימת', withName: true, restore: true, code: p && p.code, auto: p && p.auto,
  help: `<ol class="steps">
    <li>בטלפון שבו נוצרה המשפחה פותחים את הסמל <b>"הורים"</b>.</li>
    <li>לוחצים על <b>⚙️</b> (המשפחה) ואז על <b>"הוספת הורה"</b>.</li>
    <li>מופיע קוד של 8 ספרות. מקלידים אותו כאן (הוא תקף ל-15 דקות).</li></ol>`,
  onCode: async (r) => {
    if (r.role === 'parent') { await refresh(true); replace('home'); toast('ברוכים הבאים למשפחה! 🎉'); }
    else replace('pickChild');
  },
});
VIEWS.joinDevice = (p) => codeForm({
  title: 'חיבור מכשיר של ילד', withName: false, code: p && p.code, auto: true,
  onCode: async (r) => {
    if (r.role === 'parent') { await refresh(true); replace('home'); return; }
    await call('syncNow');
    replace('pickChild');
  },
});

// ---------- שחזור ----------
VIEWS.restore = () => {
  topbar({ title: 'שחזור הורה', back: true });
  app().innerHTML = `<div class="card">
    <p class="muted" style="line-height:1.6;margin-top:0">קוד השחזור מופיע בטלפון הקודם במסך "המשפחה". הוא מתחיל ב-p_.</p>
    <label class="f">קוד שחזור</label><input class="input" id="t" dir="ltr" placeholder="p_..." autocomplete="off">
    <div class="err" id="err"></div></div><button class="btn" id="go">שחזור</button>`;
  $('#go').onclick = async () => {
    const t = $('#t').value.trim();
    if (!/^p_[0-9a-f]{20,}$/.test(t)) return ($('#err').textContent = 'הקוד לא נראה תקין');
    $('#go').disabled = true;
    try {
      await rpc('parent_state', { p_token: t, p_day: today() });
      const reg = WEB() ? {} : await rpc('register_device', { p_token: t, p_device_name: S.boot.deviceName });
      const sess = Object.assign({ parent_token: t }, reg);
      A.saveSession(JSON.stringify(sess));
      S.boot.parentToken = t;
      S.boot.deviceToken = reg.device_token || null;
      S.boot.deviceId = reg.device_id || null;
      await refresh(true);
      replace('home');
      toast('שוחזר ✓');
    } catch (e) {
      $('#err').textContent = /unauthorized/.test(e.message || '') ? 'הקוד לא נמצא' : errText(e);
      $('#go').disabled = false;
    }
  };
};

// ---------- בחירת ילד למכשיר (אחרי חיבור) ----------
VIEWS.pickChild = () => {
  const sync = (() => { try { return JSON.parse(A.boot()).sync; } catch (e) { return null; } })();
  const kids = sync?.children || [];
  topbar({ title: 'מי משתמש במכשיר?', sub: 'המכשיר חובר למשפחה ✓' });
  app().innerHTML = kids.length
    ? `<div class="card tight">${kids.map((c) => `<div class="li click" data-id="${c.id}">${avatar(c)}<div class="grow t" style="font-size:19px">${esc(c.name)}</div><span class="muted">בחירה ›</span></div>`).join('')}</div>
       <p class="muted small center">אפשר לשנות את זה בכל רגע מהטלפון של ההורה.</p>`
    : `<div class="empty"><span class="e">🧒</span>עוד אין ילדים במשפחה. מוסיפים ילד בטלפון של ההורה.</div><button class="btn" id="later">המשך</button>`;
  $$('[data-id]').forEach((r) => r.onclick = () => { A.setActiveChild(r.dataset.id); done(); });
  if ($('#later')) $('#later').onclick = done;
  function done() {
    app().innerHTML = `<div class="hero"><img src="mascot.png" alt=""><h2>הכל מוכן! 🎉</h2>
      <p>${S.boot.fromKid ? 'אפשר לחזור לילד.' : 'פותחים את "הטלוויזיה שלי" ונותנים לילד ליהנות.'}</p></div>
      <button class="btn" id="fin">${S.boot.fromKid ? '↩ חזרה לילד' : 'סיום'}</button>`;
    $('#fin').onclick = () => (S.boot.parentToken ? replace('home') : A.close());
  }
};

// ---------- מכשיר של ילד (בלי הרשאות הורה) ----------
VIEWS.device = () => {
  const boot = (() => { try { return JSON.parse(A.boot()); } catch (e) { return S.boot; } })();
  const sync = boot.sync || {};
  const kids = sync.children || [];
  topbar({ title: '🧒 מכשיר ילד', sub: esc(sync.family?.name || '') });
  app().innerHTML = `
    <div class="card"><div class="row"><span class="dot on"></span><div class="grow"><div class="t" style="font-weight:800">מחובר למשפחה</div>
      <div class="small muted">כל ההגדרות של הילד נקבעות מהטלפון של ההורה, באפליקציה "הורים".</div></div></div>
      <button class="btn secondary small" id="sync" style="margin-top:12px">🔄 סנכרון עכשיו</button></div>
    <div class="section-title">🧒 מי משתמש במכשיר?</div>
    <div class="card tight">${kids.map((c) => `<div class="li click" data-id="${c.id}">${avatar(c, 'sm')}<div class="grow t">${esc(c.name)}</div>${boot.activeChild === c.id ? '<span class="badge ok">פעיל</span>' : ''}</div>`).join('') || '<div class="empty">אין ילדים עדיין</div>'}</div>
    <div class="section-title">⚙️ המכשיר הזה</div>
    <div class="card tight">
      ${sw('lock', boot.kidLock, '🔒 נעילת מסך במצב ילד', 'הילד לא יכול לצאת מהאפליקציה')}
      <div class="li"><div class="grow"><div class="t">🎤 מיקרופון</div><div class="s">${boot.mic ? 'מאושר ✓' : 'לא מאושר: משחק הדיבור יעבוד בלי בדיקת הגייה'}</div></div>${boot.mic ? '' : '<button class="chip-btn" id="mic">אישור</button>'}</div>
    </div>
    <div class="section-title">🔓 פתיחה זמנית בלי אינטרנט</div>
    <div class="card"><div class="small muted" style="margin-bottom:10px">אם המכשיר נעול ואין אינטרנט, אפשר לפתוח אותו כאן לזמן קצוב.</div>
      <div class="row wrap"><button class="chip-btn" data-ov="30">30 דק׳</button><button class="chip-btn" data-ov="60">שעה</button><button class="chip-btn" data-ov="0">ביטול</button></div></div>
    ${managedSection()}${screenAccessSection()}
    ${updateSection()}
    ${boot.fromKid ? '<button class="btn" id="kid">↩ חזרה לילד</button><button class="btn secondary" id="exit">🚪 יציאה ממצב ילד</button>' : ''}
    <button class="btn danger" id="disc" style="margin-top:22px">ניתוק המכשיר מהמשפחה</button>
    <p class="muted small center">גרסה ${esc(boot.version)}</p>`;
  $('#sync').onclick = async () => { await call('syncNow'); toast('סונכרן ✓'); render(); };
  $$('[data-id]').forEach((r) => r.onclick = () => { A.setActiveChild(r.dataset.id); toast('עודכן ✓'); setTimeout(render, 600); });
  $('#lock').onchange = (e) => A.setKidLock(e.target.checked);
  if ($('#mic')) $('#mic').onclick = () => A.requestMic();
  $$('[data-ov]').forEach((b) => b.onclick = () => { A.overrideLocal(+b.dataset.ov); toast(+b.dataset.ov ? 'נפתח ✓' : 'בוטל ✓'); });
  if ($('#kid')) $('#kid').onclick = () => A.close();
  if ($('#exit')) $('#exit').onclick = () => A.exitKidMode();
  wireUpdate();
  wireManaged();
  if (myVersion() && !S.upd.checked && !S.upd.busy) { S.upd.busy = true; A.updateCheck(); setTimeout(() => (S.upd.busy = false), 8000); }
  $('#disc').onclick = async () => {
    if (await confirmBox('לנתק את המכשיר?', 'המכשיר יפסיק לקבל הגדרות ולא יופיע אצל ההורה. אפשר לחבר מחדש עם קוד.', 'ניתוק', true)) {
      A.disconnect();
      S.boot.deviceToken = null;
      replace('onboard');
    }
  };
};

VIEWS.lost = () => {
  topbar({ title: 'החיבור נותק' });
  app().innerHTML = `<div class="empty"><span class="e">🔌</span>ההרשאה של הטלפון הזה בוטלה (ייתכן שהמשפחה נמחקה).</div>
    <button class="btn" id="re">התחלה מחדש</button>`;
  $('#re').onclick = () => { A.disconnect(); S.boot.parentToken = null; S.boot.deviceToken = null; replace('onboard'); };
};

// ---------- בית (הורה) ----------
function nowInfo(nd) {
  if (!nd || !nd.screen) return null;
  const g = [...GAMES, ...WORD_GAMES, ...KID_APPS, ...WEB_GAMES].find((x) => x.id === nd.game);
  switch (nd.screen) {
    case 'video': return { e: '▶️', t: 'צופה: ' + (nd.title || ''), img: nd.thumb };
    case 'videos': return { e: '📺', t: 'בוחר סרטון' };
    case 'channels': return { e: '📺', t: 'בוחר ערוץ' };
    case 'games': return { e: g ? g.e : '🎮', t: g ? 'משחק: ' + g.n : 'במשחקים' };
    case 'words': return { e: g ? g.e : '🗣️', t: (g ? g.n : 'לימוד דיבור') + (nd.item ? ' · ' + nd.item : '') };
    case 'home': return { e: '🏠', t: 'במסך הבית' };
    case 'app': return { e: '📱', t: 'באפליקציה: ' + (nd.app || 'אחרת') };
    case 'rest': return { e: '😴', t: { LOCKED: 'נעול', BEDTIME: 'שעת שינה', LIMIT: 'נגמר הזמן להיום', BREAK: 'בהפסקה לעיניים' }[nd.reason] || 'במנוחה' };
    default: return null;
  }
}
// ---------------- התראות (לבבות מהילדים, צלצול) ----------------
const IOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const STANDALONE = () => !!(window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches);
function webPushState() {
  if (!('serviceWorker' in navigator)) return 'unsupported';
  if (!('PushManager' in window) || !('Notification' in window)) return IOS() && !STANDALONE() ? 'homescreen' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' ? 'granted' : 'default';
}
const b64ToBytes = (s) => { const t = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4); return Uint8Array.from(atob(t), (c) => c.charCodeAt(0)); };
/** רושם את הדפדפן הזה לקבלת התראות (נקרא גם בכל פתיחה, כדי שהמינוי יישאר מעודכן). */
async function webPushSubscribe() {
  if (webPushState() !== 'granted') return false;
  const reg = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const info = await rpc('push_info', { p_token: token() });
  if (!info.vapid_public) return false;
  const key = b64ToBytes(info.vapid_public);
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const cur = sub.options && sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
    if (!cur || cur.length !== key.length || cur.some((x, i) => x !== key[i])) { await sub.unsubscribe(); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const j = sub.toJSON();
  await rpc('save_push_sub', { p_token: token(), p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_label: IOS() ? 'iPhone' : 'דפדפן' });
  return true;
}
async function enableWebPush() {
  // באייפון חייבים לבקש הרשאה ישר מהלחיצה, לפני כל המתנה אחרת
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return false;
  return webPushSubscribe();
}
function androidPush() { try { return JSON.parse(A.pushStatus()); } catch (e) { return null; } }
/** האם הטלפון הזה עוד לא מוכן לקבל התראות (לבאנר בדף הבית). */
function pushNeedsSetup() {
  if (WEB()) return ['default', 'homescreen'].includes(webPushState());
  const s = androidPush();
  return !!s && (!s.notifications || !s.battery || (s.kid && !s.fullscreen));
}
function pushSection() {
  if (WEB()) {
    const st = webPushState();
    const row = {
      granted: ['✅', 'התראות פעילות בטלפון הזה', 'לב מהילדים יקפוץ לך גם כשהאפליקציה סגורה'],
      default: ['🔔', 'הפעלת התראות', 'כדי שלב מהילדים יקפוץ לך על המסך'],
      denied: ['🚫', 'ההתראות חסומות', IOS() ? 'הגדרות האייפון ← התראות ← "הטלוויזיה שלי" ← לאפשר' : 'אפשרו התראות לאתר בהגדרות הדפדפן'],
      homescreen: ['🏠', 'קודם מוסיפים למסך הבית', 'באייפון התראות עובדות רק מהסמל במסך הבית: בספארי כפתור השיתוף ⬆︎ ← "הוספה למסך הבית", ואז פותחים משם'],
      unsupported: ['ℹ️', 'הדפדפן הזה לא תומך בהתראות', 'באייפון צריך iOS 16.4 ומעלה. באנדרואיד: כרום'],
    }[st];
    return `<div class="section-title">🔔 התראות בטלפון הזה</div><div class="card tight">
      <div class="li"><div style="font-size:26px">${row[0]}</div><div class="grow"><div class="t">${row[1]}</div><div class="s" style="line-height:1.5">${row[2]}</div></div>${st === 'default' ? '<button class="chip-btn on" id="pushon">הפעלה</button>' : ''}</div>
      ${st === 'granted' ? '<div class="li click" id="pushtest"><div style="font-size:26px">📨</div><div class="grow"><div class="t">שליחת התראת בדיקה</div><div class="s">תקפוץ תוך כמה שניות</div></div><span class="muted">›</span></div>' : ''}
    </div>`;
  }
  const s = androidPush();
  if (!s) return '';
  const items = [
    ['notifications', '🔔', 'התראות', 'כדי שלבבות וצלצולים יקפצו על המסך'],
    ['battery', '🔋', 'פעילות ברקע בלי הגבלה', 'בלי זה הטלפון "מרדים" את האפליקציה'],
    ...(s.kid ? [['fullscreen', '📲', 'הקפצת מסך מלא', 'מסך הצלצול נפתח גם כשהטלפון נעול'],
                 ['overlay', '🪟', 'הצגה מעל אפליקציות אחרות', 'מומלץ: קופץ גם כשמשתמשים באפליקציה אחרת']] : []),
  ];
  return `<div class="section-title">🔔 התראות וצלצול בטלפון הזה</div><div class="card tight">
    ${items.map(([k, e, t, d]) => `<div class="li"><div style="font-size:24px">${e}</div><div class="grow"><div class="t">${t}</div><div class="s">${s[k] ? 'מאושר ✓' : d}</div></div>${s[k] ? '<span style="color:#43A047;font-size:20px;font-weight:800">✓</span>' : `<button class="chip-btn on" data-fix="${k}">אישור</button>`}</div>`).join('')}
    <div class="li"><div style="font-size:24px">${s.connected ? '🟢' : '⚪'}</div><div class="grow"><div class="t">חיבור מיידי</div><div class="s">${s.connected ? 'מחובר: צלצול ולבבות מגיעים מיד' : 'מתחבר...'}</div></div></div>
    ${s.kid && S.boot.deviceId ? '<div class="li click" id="ringself"><div style="font-size:24px">🔔</div><div class="grow"><div class="t">בדיקת צלצול בטלפון הזה</div><div class="s">כבו את המסך ותראו שהוא מצלצל וקופץ</div></div><span class="muted">›</span></div>' : ''}
    ${s.parent ? '<div class="li click" id="pushtest"><div style="font-size:24px">📨</div><div class="grow"><div class="t">שליחת התראת בדיקה</div><div class="s">תקפוץ בטלפון הזה תוך שניות</div></div><span class="muted">›</span></div>' : ''}
  </div>`;
}
function wirePush() {
  if ($('#pushon')) $('#pushon').onclick = async () => {
    try { toast((await enableWebPush()) ? '🔔 ההתראות הופעלו ✓' : 'ההתראות לא אושרו'); }
    catch (e) { toast(errText(e)); }
    render();
  };
  $$('[data-fix]').forEach((b) => (b.onclick = () => A.pushFix(b.dataset.fix)));
  if ($('#pushtest')) $('#pushtest').onclick = async () => {
    try { await rpc('push_test', { p_token: token() }); toast('📨 נשלחה התראת בדיקה'); }
    catch (e) { toast(errText(e)); }
  };
  if ($('#ringself')) $('#ringself').onclick = () => {
    toast('🔔 כבו את המסך עכשיו. הצלצול יתחיל בעוד 8 שניות');
    setTimeout(() => ringDevice(S.boot.deviceId), 8000);
  };
}
/** צלצול: שולח, מוודא שהמכשיר קיבל (ואם לא - דוחף שוב), ומדווח להורה. */
async function ringDevice(id) {
  try {
    const r = await rpc('send_command', { p_token: token(), p_device_id: id, p_type: 'ring', p_payload: {} });
    toast('🔔 שולח צלצול...');
    for (const wait of [2500, 3500, 6000, 10000, 15000]) {
      await new Promise((res) => setTimeout(res, wait));
      const st = await rpc('nudge_command', { p_token: token(), p_command_id: r.id });
      if (st.done) { toast('🔔 המכשיר מצלצל עכשיו!'); return; }
    }
    toast('המכשיר לא מחובר כרגע (כבוי או בלי אינטרנט). אם יתחבר ב-10 הדקות הקרובות, הוא יצלצל');
  } catch (e) { toast(errText(e)); }
}

function childCard(c) {
  const st = S.st;
  const used = st.usage_today?.[c.id] || 0;
  const limit = (c.settings?.dailyLimit || 0) > 0 ? c.settings.dailyLimit + extraToday(c) : 0;
  const devs = devicesOf(c);
  const live = devs.filter(isOnline).map((d) => d.now_doing).find((n) => n && n.screen && n.screen !== 'idle');
  const now = nowInfo(live);
  const locked = devs.length > 0 && devs.every((d) => d.locked);
  return `<div class="card kid" data-child="${c.id}">
    <div class="row">${avatar(c)}<div class="grow"><div style="font-weight:800;font-size:19px">${esc(c.name)}</div>
      <div class="small muted ellipsis">${esc(ageText(c))}${ageText(c) ? ' · ' : ''}${devs.length ? devs.map((d) => esc(d.name)).join(', ') : 'אין מכשיר משויך'}</div></div>
      <span class="dot ${devs.some(isOnline) ? 'on' : ''}"></span></div>
    <div class="row small" style="margin-top:12px;gap:6px"><b style="font-size:17px">${fmtMin(used)}</b><span class="muted">היום${limit ? ' מתוך ' + fmtMin(limit) : ''}</span>
      ${extraToday(c) ? `<span class="badge">+${extraToday(c)} דק׳ בונוס</span>` : ''}</div>
    ${limit ? `<div class="bar"><i class="${used >= limit ? 'over' : ''}" style="width:${Math.min(100, (used / limit) * 100)}%"></i></div>` : ''}
    ${now ? `<div class="now">${now.img ? `<img src="${esc(now.img)}" alt="">` : `<div class="e">${now.e}</div>`}<div class="grow small"><b>עכשיו</b><div class="ellipsis">${esc(now.t)}</div></div></div>` : ''}
    <div class="qa">
      ${devs.length ? '<button data-a="live" class="live-btn">👀 צפייה</button>' : ''}
      <button data-a="lock" class="${locked ? 'lock-on' : ''}">${locked ? '🔓 שחרר' : '🔒 נעל'}</button>
      <button data-a="extra">⏱️ +15</button>
      <button data-a="heart">💌 לב</button>
    </div></div>`;
}
VIEWS.home = () => {
  const st = S.st;
  if (!st) { app().innerHTML = '<div class="spinner"></div>'; topbar({ title: 'הורים' }); refresh(); return; }
  topbar({
    title: `שלום ${esc(st.me?.name || '')} 👋`, sub: esc(st.family?.name || ''),
    right: `<button class="icon-btn" id="rf" aria-label="רענון">${refreshIcon}</button><button class="icon-btn" id="fam" aria-label="המשפחה">⚙️</button>`,
  });
  const recentHearts = (st.hearts || []).filter((h) => Date.now() - Date.parse(h.at) < 86400000).slice(0, 2);
  const kids = st.children || [];
  app().innerHTML = `
    ${S.boot.fromKid ? '<div class="row" style="margin-bottom:12px"><button class="btn small grow" id="kid">↩ חזרה לילד</button><button class="btn secondary small grow" id="exit">🚪 יציאה ממצב ילד</button></div>' : ''}
    ${updateAvailable() ? `<div class="card click" id="updbanner" style="background:linear-gradient(135deg,#E8F5E9,#E3F2FD);display:flex;gap:12px;align-items:center"><div style="font-size:32px">🔄</div><div class="grow"><b>יש גרסה חדשה לאפליקציה</b><div class="small muted" style="margin-top:2px">${esc(S.upd.info.name)} · לחצו לעדכון ›</div></div></div>` : ''}
    ${pushNeedsSetup() ? `<div class="card click" id="pushbanner" style="background:linear-gradient(135deg,#FFE0EC,#EDE4FF);display:flex;gap:12px;align-items:center"><div style="font-size:32px">🔔</div><div class="grow"><b>שהלבבות יקפצו לך על המסך</b><div class="small muted" style="margin-top:2px">${WEB() ? 'הפעילו התראות בטלפון הזה' : 'אשרו התראות ופעילות ברקע'} ›</div></div></div>` : ''}
    ${recentHearts.map((h) => { const c = child(h.child_id); return `<div class="heart-banner"><span class="e">💌</span><div class="grow">${esc(c ? c.name : 'הילד')} ${c?.settings?.gender === 'f' ? 'שלחה' : 'שלח'} לך לב<div class="small muted">${ago(h.at)}</div></div></div>`; }).join('')}
    <div class="section-title">👧👦 הילדים</div>
    ${kids.map(childCard).join('') || '<div class="card empty"><span class="e">🧸</span>עוד אין ילדים במשפחה</div>'}
    <button class="btn secondary" id="add">＋ הוספת ילד</button>
    <div class="section-title">📱 מכשירים</div>
    <div class="card tight">${(st.devices || []).map((d) => {
      const c = child(d.active_child_id) || (kids.length === 1 ? kids[0] : null);
      return `<div class="li click" data-dev="${d.id}"><div style="font-size:28px">${osOf(d).managed ? '🛡️' : '📱'}</div><div class="grow">
        <div class="t">${esc(d.name)}${d.id === S.boot.deviceId ? ' <span class="badge">המכשיר הזה</span>' : ''}${d.locked ? ' <span class="badge bad">נעול</span>' : ''}</div>
        <div class="s"><span class="dot ${isOnline(d) ? 'on' : ''}"></span> ${isOnline(d) ? 'מחובר עכשיו' : 'נראה ' + ago(d.last_seen)}${batt(d)}${osOf(d).managed ? ' · 🛡️ מנוהל' : ''}</div></div>
        ${c ? avatar(c, 'sm') : '<span class="small muted">לא משויך</span>'}</div>`;
    }).join('') || '<div class="empty">אין מכשירים</div>'}</div>
    <button class="btn" id="pair">＋ חיבור מכשיר של ילד</button>
    <p class="muted small center" style="margin-top:18px">מתעדכן אוטומטית כל 15 שניות</p>`;
  $('#rf').onclick = () => refresh();
  $('#fam').onclick = () => go('family');
  if ($('#pushbanner')) $('#pushbanner').onclick = () => go('family');
  if ($('#updbanner')) $('#updbanner').onclick = () => go('family');
  $('#add').onclick = () => go('childForm', { first: false });
  $('#pair').onclick = () => pairChoice();
  wireManaged();
  if ($('#kid')) $('#kid').onclick = () => A.close();
  if ($('#exit')) $('#exit').onclick = () => A.exitKidMode();
  $$('[data-dev]').forEach((r) => r.onclick = () => deviceSheet(r.dataset.dev));
  $$('[data-child]').forEach((card) => {
    const c = child(card.dataset.child);
    card.onclick = (e) => { if (!e.target.closest('button')) go('child', { id: c.id }); };
    $('[data-a="lock"]', card).onclick = () => lockChild(c);
    if ($('[data-a="live"]', card)) $('[data-a="live"]', card).onclick = () => liveView(bestDevice(c), c);
    $('[data-a="extra"]', card).onclick = async () => {
      try { await rpc('give_extra', { p_token: token(), p_child_id: c.id, p_day: today(), p_minutes: 15 }); toast('נוספו 15 דקות ✓'); refresh(true); }
      catch (e) { toast(errText(e)); }
    };
    $('[data-a="heart"]', card).onclick = () => stickerSheet(devicesOf(c), c);
  });
};
function pairChoice() {
  sheet(`<h3>＋ חיבור מכשיר של ילד</h3>
    <button class="big-choice" id="pc1"><div class="e">🛡️</div><div><b>טאבלט ילד מנוהל</b><span>הטאבלט כולו הופך לעולם של הילד. בלי גוגל והגדרות, עם צפייה חיה. דורש איפוס.</span></div></button>
    <button class="big-choice" id="pc2"><div class="e">📱</div><div><b>מכשיר רגיל</b><span>מתקינים את האפליקציה ומקלידים קוד. בלי איפוס.</span></div></button>`, (el, close) => {
    $('#pc1', el).onclick = () => { close(); provisionSheet(); };
    $('#pc2', el).onclick = () => { close(); showCode('device'); };
  });
}
async function lockChild(c) {
  const devs = devicesOf(c);
  if (!devs.length) return toast('אין מכשיר משויך לילד');
  const lock = !devs.every((d) => d.locked);
  try {
    await Promise.all(devs.map((d) => rpc('update_device', { p_token: token(), p_device_id: d.id, p_patch: { locked: lock } })));
    toast(lock ? '🔒 ננעל. הילד יראה מסך מנוחה תוך כמה שניות' : '🔓 שוחרר');
    refresh(true);
  } catch (e) { toast(errText(e)); }
}
function stickerSheet(devs, c) {
  if (!devs.length) return toast('אין מכשיר משויך');
  sheet(`<h3>💌 שליחה ל${esc(c ? c.name : 'מכשיר')}</h3>
    <div class="sticker-grid">${STICKERS.map((s) => `<button data-s="${s}">${s}</button>`).join('')}</div>
    <label class="f">הודעה קצרה (לא חובה)</label><input class="input" id="msg" maxlength="40" placeholder="למשל: אני אוהב אותך!">
    <p class="small muted">המדבקה קופצת על המסך של הילד עם צליל, והוא יכול לשלוח לב בחזרה.</p>`, (el, close) => {
    $$('[data-s]', el).forEach((b) => b.onclick = async () => {
      const text = $('#msg', el).value.trim();
      try {
        await Promise.all(devs.map((d) => rpc('send_command', { p_token: token(), p_device_id: d.id, p_type: 'sticker', p_payload: { emoji: b.dataset.s, text } })));
        close();
        toast('נשלח ' + b.dataset.s);
      } catch (e) { toast(errText(e)); }
    });
  });
}
async function showCode(kind) {
  let r;
  try { r = await rpc('create_code', { p_token: token(), p_kind: kind }); } catch (e) { return toast(errText(e)); }
  const pretty = r.code.slice(0, 4) + ' ' + r.code.slice(4);
  const steps = kind === 'device'
    ? ['במכשיר של הילד מתקינים את האפליקציה (אותו קובץ).', 'פותחים את הסמל "הורים" ובוחרים "זה מכשיר של ילד".', 'מקלידים את הקוד ובוחרים איזה ילד משתמש במכשיר.']
    : kind === 'session'
      ? ['במכשיר החדש פותחים את "הטלוויזיה שלי" (באייפון: הקישור oherh110-hub.github.io/Tv-parents).', 'באנדרואיד: "📷 סריקת קוד" ומכוונים את המצלמה לקוד כאן. או: "התחברות" ← "התחברות עם קוד" ומקלידים את המספר.', 'המכשיר מתחבר בתור המשתמש שלכם, בלי סיסמה.']
      : ['באייפון: פותחים את הקישור oherh110-hub.github.io/Tv-parents. באנדרואיד: מתקינים את האפליקציה ופותחים את הסמל "הורים".', 'בוחרים "התחברות", ואז "התחברות עם קוד" (או "📷 סריקת קוד").', 'מקלידים את הקוד.'];
  sheet(`<h3>${kind === 'device' ? '📱 חיבור מכשיר של ילד' : kind === 'session' ? '📱 חיבור מכשיר נוסף שלי' : '👥 הוספת הורה'}</h3>
    <div class="qrbox">${qrSvg('TVKIDS:' + r.code + ':' + kind)}</div>
    <div class="code-big" id="code">${pretty}</div>
    <p class="center muted small" id="left"></p>
    <ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    <div class="row" style="margin-top:14px"><button class="btn secondary small grow" id="cp">📋 העתקה</button>${A.canShare() ? '<button class="btn secondary small grow" id="sh">📤 שיתוף</button>' : ''}</div>`, (el, close) => {
    $('#cp', el).onclick = () => { A.copy(r.code); toast('הועתק ✓'); };
    if ($('#sh', el)) $('#sh', el).onclick = () => A.share('קוד חיבור ל"הטלוויזיה שלי": ' + r.code);
    const end = Date.parse(r.expires_at);
    const tick = () => {
      if (!document.body.contains(el)) return;
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      $('#left', el).textContent = s ? `בתוקף עוד ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'פג התוקף. סגרו וצרו קוד חדש.';
      if (s) setTimeout(tick, 1000);
    };
    tick();
  });
}
function pushReadiness(d) {
  const pr = d.now_doing && d.now_doing.push;
  const box = (t) => `<div class="small" style="background:#FFF3E0;border-radius:12px;padding:10px 12px;margin-top:10px;line-height:1.55">${t}</div>`;
  const upd = S.latest && verCode(d.app_version) && verCode(d.app_version) < S.latest.code
    ? `<div class="small" style="background:#E8F5E9;border-radius:12px;padding:10px 12px;margin-top:10px;line-height:1.55">🔄 יש גרסה חדשה (${esc(S.latest.name)}). ${pr && pr.updater ? 'במכשיר הזה: מסך ההורים ← ⚙️ ← "עדכון".' : 'מתקינים פעם אחת מהקישור, ומעכשיו העדכונים יהיו מתוך האפליקציה.'}</div>` : '';
  return upd + pushReadinessBody(d, pr, box);
}
function pushReadinessBody(d, pr, box) {
  if (!pr) return box('⚠️ כדי שהצלצול והלבבות יקפצו גם כשהמסך כבוי, עדכנו את האפליקציה בטלפון הזה לגרסה החדשה.');
  const miss = [!pr.notifications && 'התראות', !pr.battery && 'פעילות ברקע', !pr.fullscreen && 'מסך מלא'].filter(Boolean);
  if (miss.length) return box(`⚠️ חסר אישור: <b>${miss.join(', ')}</b>. בטלפון הזה: מסך ההורים ← ⚙️ ← "התראות וצלצול" ← אישור.`);
  return '<div class="small muted" style="margin-top:8px">✓ מוכן: יצלצל ויקפוץ גם כשהמסך כבוי</div>';
}
function deviceSheet(id) {
  const d = (S.st.devices || []).find((x) => x.id === id);
  if (!d) return;
  const kids = S.st.children || [];
  const now = nowInfo(isOnline(d) ? d.now_doing : null);
  sheet(`<h3>📱 ${esc(d.name)}</h3>
    <div class="small muted" style="margin-top:-8px;margin-bottom:12px"><span class="dot ${isOnline(d) ? 'on' : ''}"></span> ${isOnline(d) ? 'מחובר עכשיו' : 'נראה ' + ago(d.last_seen)}${batt(d)}${d.app_version ? ' · גרסה ' + esc(d.app_version) : ''}${now ? ' · ' + esc(now.t) : ''}</div>
    ${osOf(d).managed ? `<div class="managed-badge">🛡️ טאבלט מנוהל${osOf(d).model ? ' · ' + esc(osOf(d).model) : ''}</div>` : ''}
    <button class="btn" id="dlive">👀 צפייה חיה במסך</button>
    <div class="card tight">${sw('dlock', d.locked, '🔒 נעילה', 'הילד יראה מסך מנוחה עד שתשחררו')}</div>
    <label class="f">מי משתמש במכשיר</label>
    <div class="row wrap">${kids.map((c) => `<button class="chip-btn ${d.active_child_id === c.id ? 'on' : ''}" data-k="${c.id}">${esc(c.avatar)} ${esc(c.name)}</button>`).join('')}</div>
    <label class="f">שליחה למכשיר</label>
    <div class="sticker-grid">${STICKERS.slice(0, 5).map((s) => `<button data-s="${s}">${s}</button>`).join('')}</div>
    <button class="btn secondary" id="ring" style="margin-top:12px">🔔 צלצל כדי למצוא את המכשיר</button>
    ${osOf(d).managed ? '<button class="btn secondary" id="reboot">🔄 הפעלה מחדש של הטאבלט</button>' : ''}
    ${pushReadiness(d)}
    <label class="f">שם המכשיר</label><div class="row"><input class="input grow" id="nm" value="${esc(d.name)}" maxlength="30"><button class="btn small" id="svn">שמירה</button></div>
    <button class="btn danger" id="rm" style="margin-top:18px">הסרת המכשיר מהמשפחה</button>`, (el, close) => {
    const upd = async (patch, msg) => {
      try { await rpc('update_device', { p_token: token(), p_device_id: d.id, p_patch: patch }); toast(msg); refresh(true); }
      catch (e) { toast(errText(e)); }
    };
    $('#dlock', el).onchange = (e) => upd({ locked: e.target.checked }, e.target.checked ? '🔒 ננעל' : '🔓 שוחרר');
    $$('[data-k]', el).forEach((b) => b.onclick = () => { $$('[data-k]', el).forEach((x) => x.classList.toggle('on', x === b)); upd({ active_child_id: b.dataset.k }, 'עודכן ✓'); });
    $$('[data-s]', el).forEach((b) => b.onclick = async () => {
      try { await rpc('send_command', { p_token: token(), p_device_id: d.id, p_type: 'sticker', p_payload: { emoji: b.dataset.s } }); toast('נשלח ' + b.dataset.s); }
      catch (e) { toast(errText(e)); }
    });
    $('#ring', el).onclick = () => ringDevice(d.id);
    $('#dlive', el).onclick = () => { close(); liveView(d, child(d.active_child_id)); };
    if ($('#reboot', el)) $('#reboot', el).onclick = async () => {
      if (!(await confirmBox('להפעיל מחדש את הטאבלט?', 'הוא ייכבה וידלק שוב תוך דקה, ויחזור לעולם של הילד.', 'הפעלה מחדש'))) return;
      try { await rpc('send_command', { p_token: token(), p_device_id: d.id, p_type: 'reboot', p_payload: {} }); toast('🔄 נשלח. הטאבלט יופעל מחדש'); } catch (e) { toast(errText(e)); }
    };
    $('#svn', el).onclick = () => upd({ name: $('#nm', el).value.trim() }, 'נשמר ✓');
    $('#rm', el).onclick = async () => {
      close();
      const self = d.id === S.boot.deviceId;
      if (await confirmBox('להסיר את המכשיר?', self ? 'זה הטלפון הזה. מצב הילד בטלפון יפסיק לעבוד עד שתחברו אותו מחדש.' : 'המכשיר יתנתק מהמשפחה ויפסיק לקבל הגדרות.', 'הסרה', true)) {
        try { await rpc('remove_device', { p_token: token(), p_device_id: d.id }); toast('הוסר ✓'); refresh(true); }
        catch (e) { toast(errText(e)); }
      }
    };
  });
}

// ---------------- צפייה חיה ----------------
const SB_URL = 'https://lkfoivrsdvcnycokxsbk.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrZm9pdnJzZHZjbnljb2t4c2JrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4ODY5MTIsImV4cCI6MjExMjQ2MjkxMn0.wYpUfGCGwhEoHZgSg_HC8l2I7yipYxjikF_mn8SXrRo';
/** ערוץ שידור (Realtime) לקבלת תמונות המסך מהטאבלט */
function realtimeChannel(topic, onMsg) {
  let ws, hb, ref = 0, closed = false, retry;
  const open = () => {
    ws = new WebSocket(SB_URL.replace('https://', 'wss://') + '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0');
    ws.onopen = () => {
      ws.send(JSON.stringify({ topic: 'realtime:' + topic, event: 'phx_join', ref: String(++ref), join_ref: '1',
        payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } } }));
      hb = setInterval(() => { try { ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); } catch (e) {} }, 25000);
    };
    ws.onmessage = (e) => {
      try { const m = JSON.parse(e.data); if (m.event === 'broadcast' && m.payload) onMsg(m.payload.event, m.payload.payload || {}); } catch (err) {}
    };
    ws.onclose = () => { clearInterval(hb); if (!closed) retry = setTimeout(open, 1500); };
  };
  open();
  return {
    send(event, payload) { try { if (ws && ws.readyState === 1) { ws.send(JSON.stringify({ topic: 'realtime:' + topic, event: 'broadcast', ref: String(++ref), join_ref: '1', payload: { type: 'broadcast', event, payload } })); return true; } } catch (e) {} return false; },
    close() { closed = true; clearInterval(hb); clearTimeout(retry); try { ws.close(); } catch (e) {} },
  };
}
const randHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
/** המכשיר הכי רלוונטי של הילד (מחובר, ואחרון שנראה) */
function bestDevice(c) {
  const devs = devicesOf(c).slice().sort((a, b) => (isOnline(b) - isOnline(a)) || (Date.parse(b.last_seen || 0) - Date.parse(a.last_seen || 0)));
  return devs[0] || null;
}
/** מסך מלא: רואים בזמן אמת את המסך של הילד */
function liveView(d, c) {
  if (!d) return toast('אין מכשיר משויך');
  const topic = 'live_' + randHex(12);
  const name = c ? c.name : d.name;
  const layer = document.createElement('div');
  layer.className = 'live';
  layer.innerHTML = `<div class="live-top"><span class="rec"></span><div class="grow"><b>צפייה חיה · ${esc(name)}</b><div class="small" id="lvsub">${esc(d.name)}</div></div><button class="icon-btn" id="lvx" aria-label="סגירה">✕</button></div>
    <div class="live-screen"><img id="lvimg" alt=""><div class="live-msg" id="lvmsg"><div class="spinner"></div>מתחבר ל${esc(d.name)}...</div></div>
    <div class="live-doing" id="lvdoing"></div>
    <div class="live-act"><button data-l="heart">💌 שלח לב</button><button data-l="ring">🔔 צלצול</button><button data-l="lock">🔒 נעילה</button></div>
    <div class="live-act"><button data-l="home">🏠 החזרה למסך הבית</button><button data-l="block">🚫 לחסום את זה</button><button data-l="timer">⏲️ טיימר</button></div>
    <div class="live-act"><button data-l="rewind">⏪ 2 דקות אחורה</button><button data-l="mark">✏️ לסמן ולשלוח</button></div>`;
  document.body.appendChild(layer);
  let lastFrame = 0, frames = 0, lastDoing = null;
  const img = $('#lvimg', layer), msg = $('#lvmsg', layer);
  const showMsg = (t) => { msg.innerHTML = t; msg.style.display = 'flex'; };
  let rw = null;   // שתי דקות אחורה: התמונות שמגיעות מהטאבלט
  const ch = realtimeChannel(topic, (ev, p) => {
    if (ev === 'rewind') { if (rw) rw.onFrame(p); return; }
    if (ev !== 'frame') return;
    lastFrame = Date.now();
    lastDoing = p.doing || null;
    const now = nowInfo(p.doing);
    $('#lvdoing', layer).innerHTML = now ? `${now.e} ${esc(now.t)}` : '';
    if (p.web) { showMsg(`📱 באייפון ובאייפד אי אפשר לראות את המסך עצמו.<br><br>${now ? `עכשיו: <b>${now.e} ${esc(now.t)}</b>` : ''}${p.off ? '<br>😴 האפליקציה סגורה כרגע' : ''}`); return; }
    if (p.off) { showMsg('😴 המסך של הטאבלט כבוי עכשיו'); img.style.opacity = 0.25; return; }
    if (p.i) { img.src = 'data:image/jpeg;base64,' + p.i; img.style.opacity = 1; msg.style.display = 'none'; frames++; }
  });
  const ping = async () => {
    try {
      const r = await rpc('live_ping', { p_token: token(), p_device_id: d.id, p_topic: topic });
      if (!frames && r && !r.online) showMsg('📴 הטאבלט לא מחובר כרגע. אם הוא דולק עם אינטרנט, התמונה תופיע תוך כמה שניות');
    } catch (e) { showMsg(esc(errText(e))); }
  };
  ping();
  const t1 = setInterval(ping, 12000);
  const t2 = setInterval(() => { if (frames && Date.now() - lastFrame > 9000) showMsg('⏳ החיבור לטאבלט איטי...'); }, 3000);
  const close = () => { clearInterval(t1); clearInterval(t2); ch.close(); layer.remove(); window.removeEventListener('popstate', close); _liveClose = null; };
  _liveClose = close;
  $('#lvx', layer).onclick = close;
  $$('[data-l]', layer).forEach((b) => b.onclick = async () => {
    const a = b.dataset.l;
    if (a === 'ring') return ringDevice(d.id);
    if (a === 'lock') { try { await rpc('update_device', { p_token: token(), p_device_id: d.id, p_patch: { locked: true } }); toast('🔒 ננעל'); } catch (e) { toast(errText(e)); } return; }
    if (a === 'heart') { try { await rpc('send_command', { p_token: token(), p_device_id: d.id, p_type: 'sticker', p_payload: { emoji: '💌' } }); toast('נשלח 💌'); } catch (e) { toast(errText(e)); } }
    if (a === 'home') { if (sendHome()) toast('🏠 נשלח למסך הבית'); return; }
    if (a === 'block') blockPop();
    if (a === 'rewind') {
      if (!connected()) return toast('הטאבלט עוד לא מחובר לצפייה. נסו שוב בעוד רגע');
      rw = rewindPanel(layer, name, () => { rw = null; });
      ch.send('cmd', { act: 'rewind' });
      return;
    }
    if (a === 'mark') {
      if (!img.src || !frames) return toast('עוד אין תמונה מהטאבלט');
      markPanel(layer, img.src, name);
      return;
    }
    if (a === 'timer') {
      const pop = document.createElement('div');
      pop.className = 'live-pop';
      pop.innerHTML = `<b>⏲️ טיימר לטאבלט</b>${timerHtml()}<button class="danger" data-t="go">לשלוח</button><button data-t="x">ביטול</button>`;
      layer.appendChild(pop);
      const get = wireTimer(pop);
      $$('[data-t]', pop).forEach((b) => b.onclick = async () => {
        pop.parentNode && pop.parentNode.removeChild(pop);
        if (b.dataset.t === 'go') { try { await sendTimer(d, get()); } catch (e) { toast(errText(e)); } }
      });
    }
  });
  // ---- להוציא את הילד ממה שנתקע בו, ולחסום תוכן שלא רוצים שיראה ----
  const connected = () => lastFrame && Date.now() - lastFrame < 10000;
  const sendHome = () => {
    if (!connected()) { toast('הטאבלט עוד לא מחובר לצפייה. נסו שוב בעוד רגע'); return false; }
    ch.send('cmd', { act: 'home' });
    return true;
  };
  const blockPop = () => {
    const kid = c || child(d.active_child_id);
    const nd = lastDoing || {};
    if (!kid) return toast('אין ילד פעיל בטאבלט הזה');
    const opts = [];
    if (nd.screen === 'video' && nd.id) {
      const v = { id: nd.id, title: nd.title || '', thumb: nd.thumb || '' };
      opts.push({ t: '🚫 לחסום את הסרטון הזה', run: () => hideVideo(kid, v) });
      const chans = (kid.settings || {}).channels || [];
      const chi = nd.channel ? chans.findIndex((x) => x.title === nd.channel) : -1;
      if (chi >= 0) opts.push({ t: '🚫 לחסום את כל הערוץ ' + chans[chi].title, run: () => {
        hideVideo(kid, v);
        setS(kid, 'channels', chans.filter((_, i) => i !== chi));
        if (S.feed) delete S.feed[kid.id];
      } });
    } else if ((nd.screen === 'games' || nd.screen === 'words') && nd.game) {
      const g = [...HOME_APPS, ...WORD_GAMES, ...GAMES].find((x) => x.id === nd.game);
      if (g) opts.push({ t: `🚫 לכבות את ${g.n}`, run: () => setHomeOn(kid, g.id, false) });
    }
    const now = nowInfo(nd);
    const pop = document.createElement('div');
    pop.className = 'live-pop';
    pop.innerHTML = `<b>${now ? `${now.e} ${esc(now.t)}` : 'מה לחסום?'}</b>
      ${nd.thumb ? `<img src="${esc(nd.thumb)}" alt="">` : ''}
      ${opts.length ? `<div class="small">${esc(kid.name)} ${(kid.settings || {}).gender === 'f' ? 'תחזור' : 'יחזור'} למסך הבית, וזה ייעלם מהטאבלט. אפשר לבטל אחר כך בהגדרות.</div>`
        : '<div class="small">כרגע אין כאן סרטון או משחק שאפשר לחסום. אפשר להחזיר למסך הבית.</div>'}
      ${opts.map((o, i) => `<button class="danger" data-o="${i}">${esc(o.t)}</button>`).join('')}
      ${opts.length ? '' : '<button data-o="home">🏠 החזרה למסך הבית</button>'}
      <button data-o="x">ביטול</button>`;
    layer.appendChild(pop);
    $$('[data-o]', pop).forEach((b) => b.onclick = async () => {
      const o = b.dataset.o;
      pop.parentNode && pop.parentNode.removeChild(pop);
      if (o === 'x') return;
      if (o === 'home') { if (sendHome()) toast('🏠 נשלח למסך הבית'); return; }
      opts[+o].run();
      if (connected()) ch.send('cmd', { act: 'home' });
      try {
        await saveChildNow(kid);
        ch.send('cmd', { act: 'sync' });
        toast('🚫 נחסם ✓');
      } catch (e) {}
    });
  };
  window.addEventListener('popstate', close);
  return close;
}

// ---------------- שתי דקות אחורה, סימון באצבע ושליחה ----------------
const fmtAgo = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 2 ? 'עכשיו' : `לפני ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** חלון בתוך הצפייה: התמונות מהדקות האחרונות, עם גלילה בזמן, ניגון וסימון */
function rewindPanel(layer, name, onClose) {
  const pop = document.createElement('div');
  pop.className = 'live-pop live-rw';
  pop.innerHTML = `<b>⏪ מה היה אצל ${esc(name)} בדקות האחרונות</b>
    <div class="rw-box"><img id="rwimg" alt=""><div class="small" id="rwmsg"><div class="spinner"></div>מקבל תמונות מהטאבלט...</div></div>
    <input type="range" id="rwr" min="0" max="0" value="0" style="width:100%">
    <div class="row" style="gap:8px;justify-content:center"><span class="small" id="rwt"></span></div>
    <div class="row" style="gap:8px"><button id="rwplay" style="flex:1">▶️ ניגון</button><button id="rwmark" style="flex:1">✏️ לסמן ולשלוח</button></div>
    <button id="rwx">סגירה</button>`;
  layer.appendChild(pop);
  const list = [];
  const im = $('#rwimg', pop), rr = $('#rwr', pop), tt = $('#rwt', pop), msg = $('#rwmsg', pop);
  let timer = 0;
  const show = (i) => { const f = list[i]; if (!f) return; im.src = 'data:image/jpeg;base64,' + f.i; tt.textContent = fmtAgo(Date.now() - f.t); };
  rr.oninput = () => { clearInterval(timer); timer = 0; $('#rwplay', pop).textContent = '▶️ ניגון'; show(+rr.value); };
  $('#rwplay', pop).onclick = () => {
    if (timer) { clearInterval(timer); timer = 0; $('#rwplay', pop).textContent = '▶️ ניגון'; return; }
    if (+rr.value >= list.length - 1) rr.value = 0;
    $('#rwplay', pop).textContent = '⏸️ עצירה';
    timer = setInterval(() => { const n = +rr.value + 1; if (n >= list.length) { clearInterval(timer); timer = 0; $('#rwplay', pop).textContent = '▶️ ניגון'; return; } rr.value = n; show(n); }, 250);
  };
  $('#rwmark', pop).onclick = () => { if (im.src) markPanel(layer, im.src, name, tt.textContent); };
  const close = () => { clearInterval(timer); pop.parentNode && pop.parentNode.removeChild(pop); onClose(); };
  $('#rwx', pop).onclick = close;
  const empty = setTimeout(() => { if (!list.length) msg.innerHTML = 'הטאבלט לא שלח תמונות. אולי האפליקציה אצלו ישנה (צריך גרסה 1.130 ומעלה), או שהמסך היה כבוי.'; }, 8000);
  return {
    onFrame(p) {
      if (p.rewind_end) { clearTimeout(empty); if (!list.length) msg.innerHTML = 'אין תמונות מהדקות האחרונות (המסך היה כבוי או מחוץ לאפליקציה).'; return; }
      if (!p.i || typeof p.i !== 'string') return;
      list.push({ i: p.i, t: +p.t || Date.now() });
      list.sort((a, b) => a.t - b.t);
      rr.max = String(list.length - 1);
      msg.style.display = 'none';
      if (list.length === 1 || (!timer && +rr.value === list.length - 2)) { rr.value = String(list.length - 1); show(list.length - 1); }
    },
  };
}
/** מסמנים באצבע על התמונה (להקיף משהו), ושולחים ל-Claude או לכל אפליקציה אחרת */
function markPanel(layer, src, name, when) {
  const pop = document.createElement('div');
  pop.className = 'live-pop live-rw';
  pop.innerHTML = `<b>✏️ מקיפים באצבע את מה ששואלים עליו</b>
    <div class="rw-box"><canvas id="mkc" style="touch-action:none;max-width:100%;border-radius:12px"></canvas></div>
    <input class="input" id="mkq" value="${esc(`מה קורה פה בטאבלט של ${name}?`)}" maxlength="200">
    <div class="row" style="gap:8px"><button id="mkundo" style="flex:1">↩️ למחוק סימון</button><button class="danger" id="mksend" style="flex:1">📤 לשלוח ל-Claude</button></div>
    <button id="mkx">ביטול</button>`;
  layer.appendChild(pop);
  const cv = $('#mkc', pop), ctx = cv.getContext('2d');
  const base = new Image();
  const strokes = [];
  const draw = () => {
    ctx.drawImage(base, 0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#FF1744'; ctx.lineWidth = Math.max(4, cv.width / 90); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    strokes.forEach((st) => { ctx.beginPath(); st.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); });
  };
  base.onload = () => { cv.width = base.naturalWidth * 2; cv.height = base.naturalHeight * 2; draw(); };
  base.src = src;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; };
  let cur = null;
  cv.onpointerdown = (e) => { cur = [pt(e)]; strokes.push(cur); cv.setPointerCapture(e.pointerId); draw(); };
  cv.onpointermove = (e) => { if (cur) { cur.push(pt(e)); draw(); } };
  cv.onpointerup = cv.onpointercancel = () => { cur = null; };
  $('#mkundo', pop).onclick = () => { strokes.pop(); draw(); };
  const close = () => pop.parentNode && pop.parentNode.removeChild(pop);
  $('#mkx', pop).onclick = close;
  $('#mksend', pop).onclick = () => {
    const text = $('#mkq', pop).value.trim() + (when && when !== 'עכשיו' ? ` (${when})` : '');
    cv.toBlob(async (blob) => {
      if (!blob) return toast('לא הצלחתי להכין את התמונה');
      try { await shareImage(blob, text); close(); } catch (e) { if (e && e.name !== 'AbortError') toast(errText(e)); }
    }, 'image/jpeg', 0.9);
  };
}
/** שיתוף תמונה: באפליקציה דרך חלון השיתוף של אנדרואיד, בדפדפן דרך השיתוף של הטלפון. בוחרים שם את Claude. */
async function shareImage(blob, text) {
  if (typeof A.shareImage === 'function' && !WEB()) {
    if (!A.shareImage(await blobToB64(blob), text)) throw new Error('השיתוף לא נפתח');
    return;
  }
  const file = new File([blob], 'tablet.jpg', { type: 'image/jpeg' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
  // בלי שיתוף: פותחים את התמונה, ושומרים בלחיצה ארוכה
  const w = window.open(URL.createObjectURL(blob), '_blank');
  if (!w) throw new Error('הדפדפן לא מאפשר לשתף תמונה');
  toast('לחיצה ארוכה על התמונה כדי לשמור ולשלוח');
}

// ---------------- טאבלט ילד מנוהל ----------------
const APK_URL = 'https://oherh110-hub.github.io/Tv-parents/app/KidLauncher.apk';
const APK_SIG = '1XhiFhv1g8aHmn6kLA1wrWQdU1i3J1FMdgV2gUJ1os4';
function provisionJson(code, childId, ssid, pw) {
  const j = {
    'android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME': 'com.example.kidlauncher/.AdminReceiver',
    'android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_DOWNLOAD_LOCATION': APK_URL,
    'android.app.extra.PROVISIONING_DEVICE_ADMIN_SIGNATURE_CHECKSUM': APK_SIG,
    'android.app.extra.PROVISIONING_SKIP_ENCRYPTION': true,
    'android.app.extra.PROVISIONING_LEAVE_ALL_SYSTEM_APPS_ENABLED': true,
    'android.app.extra.PROVISIONING_TIME_ZONE': 'Asia/Jerusalem',
    'android.app.extra.PROVISIONING_ADMIN_EXTRAS_BUNDLE': { code, child: childId || '' },
  };
  if (ssid) {
    j['android.app.extra.PROVISIONING_WIFI_SSID'] = ssid;
    j['android.app.extra.PROVISIONING_WIFI_SECURITY_TYPE'] = pw ? 'WPA' : 'NONE';
    if (pw) j['android.app.extra.PROVISIONING_WIFI_PASSWORD'] = pw;
  }
  return JSON.stringify(j);
}
function provisionSheet() {
  const kids = S.st?.children || [];
  let kid = kids.length === 1 ? kids[0].id : '';
  sheet(`<h3>🛡️ טאבלט ילד מנוהל</h3>
    <p class="small" style="line-height:1.7;margin-top:-6px">הטאבלט הופך כולו לעולם של הילד: נדלק ישר לאפליקציה, בלי גוגל, חנות, הגדרות, דפדפן והתקנות, ואי אפשר לצאת או לאפס.
      אתם רואים הכל מכאן, כולל צפייה חיה במסך. <b>צריך לאפס את הטאבלט</b> (כל מה שעליו נמחק).</p>
    <label class="f">לאיזה ילד הטאבלט?</label>
    <div class="row wrap">${kids.map((c) => `<button class="chip-btn ${kid === c.id ? 'on' : ''}" data-pk="${c.id}">${esc(c.avatar)} ${esc(c.name)}</button>`).join('')}</div>
    <label class="f">רשת Wi-Fi בבית (כדי שהטאבלט יתחבר לבד)</label>
    <input class="input" id="pssid" placeholder="שם הרשת" autocomplete="off" autocapitalize="off" spellcheck="false">
    <input class="input" id="ppw" type="password" placeholder="סיסמת הרשת" autocomplete="off" style="margin-top:8px">
    <div class="small muted" style="margin-top:6px">הסיסמה נכנסת רק לתוך הקוד שעל המסך שלכם. היא לא נשמרת ולא נשלחת לשום מקום.</div>
    <button class="btn" id="pgo" style="margin-top:14px">יצירת קוד ההגדרה</button>`, (el) => {
    $$('[data-pk]', el).forEach((b) => b.onclick = () => { kid = b.dataset.pk; $$('[data-pk]', el).forEach((x) => x.classList.toggle('on', x === b)); });
    $('#pgo', el).onclick = async () => {
      if (kids.length > 1 && !kid) return toast('בחרו ילד');
      let r;
      try { r = await rpc('create_code', { p_token: token(), p_kind: 'provision' }); } catch (e) { return toast(errText(e)); }
      const ssid = $('#pssid', el).value.trim(), pw = $('#ppw', el).value;
      const payload = provisionJson(r.code, kid, ssid, pw);
      sheet(`<h3>🛡️ סורקים את הקוד הזה בטאבלט</h3>
        <div class="qrbox big">${qrSvg(payload, 4, 'L')}</div>
        <ol class="steps">
          <li><b>איפוס:</b> בטאבלט ← הגדרות ← מערכת ← אפשרויות איפוס ← <b>מחיקת כל הנתונים</b>.</li>
          <li>כשהוא נדלק מחדש, במסך הפתיחה הראשון ("ברוכים הבאים"): <b>לוחצים 6 פעמים מהר</b> על אותו מקום ריק במסך.</li>
          <li>נפתחת מצלמה (אם הוא מבקש Wi-Fi, מתחברים): מכוונים אל הקוד הזה.</li>
          <li>מאשרים "המכשיר הזה שייך לארגון" / "המשך". הטאבלט מוריד את "הטלוויזיה שלי" ומתחבר לבד ${kid ? 'ל' + esc((kids.find((c) => c.id === kid) || {}).name || 'ילד') : 'למשפחה'}.</li>
          <li>בסוף הוא נדלק ישר לעולם של הילד. כדאי לחבר אותו לחשמל בזמן ההגדרה.</li>
        </ol>
        <details class="small" style="margin-top:10px;line-height:1.6"><summary><b>לא נפתחה מצלמה אחרי 6 לחיצות?</b></summary>
          יש טאבלטים שלא תומכים בהגדרה מקוד. אפשר דרך מחשב: אחרי האיפוס מדלגים על חשבון גוגל, מתקינים את האפליקציה, מפעילים "ניפוי באגים ב-USB", ובמחשב מריצים:<br>
          <code dir="ltr" style="display:block;margin-top:6px;user-select:all">adb shell dpm set-device-owner com.example.kidlauncher/.AdminReceiver</code>
          ואז מחברים את הטאבלט למשפחה עם קוד רגיל.</details>
        <div class="small muted center" style="margin-top:10px">הקוד בתוקף 24 שעות ולמכשיר אחד · לחיצה על הקוד מגדילה אותו</div>`, (el2) => {
        const q = $('.qrbox.big', el2);
        q.onclick = () => q.classList.toggle('full');
      });
    };
  });
}
/** בטאבלט המנוהל עצמו (אחרי קוד הורים): הגדרות מערכת לזמן קצר ושחרור */
/** בטאבלט של הילד (אחרי קוד הורים): להדליק פעם אחת צפייה גם מחוץ לאפליקציה */
function screenAccessSection() {
  if (!S.boot || !S.boot.fromKid || typeof A.screenAccess !== 'function') return '';
  let st = {};
  try { st = JSON.parse(A.screenAccess()); } catch (e) {}
  if (!st.supported) return '';
  return `<div class="section-title">👀 צפייה גם מחוץ לאפליקציה</div><div class="card tight">
    <div class="li click" id="sacc"><div style="font-size:26px">${st.on ? '✅' : '👀'}</div><div class="grow">
      <div class="t">${st.on ? 'פועל: רואים בצפייה גם אפליקציות אחרות' : 'להדליק פעם אחת בהגדרות'}</div>
      <div class="s" style="line-height:1.5">${st.on ? 'נשאר דלוק גם אחרי הפעלה מחדש. אפשר לכבות באותו מקום.' : 'נפתחות הגדרות הנגישות: בוחרים "צפייה של ההורים" ומדליקים. אם המתג אפור: הגדרות ← אפליקציות ← הטלוויזיה שלי ← ⋮ ← "לאפשר הגדרות מוגבלות", ואז שוב.'}</div></div><span class="muted">›</span></div>
  </div>`;
}
function managedSection() {
  let os = null;
  try { os = JSON.parse(A.kidOs()); } catch (e) {}
  if (!os || !os.managed) return '';
  return `<div class="section-title">🛡️ הטאבלט הזה מנוהל</div><div class="card tight">
    <div class="li"><div style="font-size:26px">🔐</div><div class="grow"><div class="t">נעול לעולם של הילד</div><div class="s" style="line-height:1.5">בלי גוגל, חנות, הגדרות והתקנות. עדכונים מותקנים לבד כשהמסך כבוי.</div></div></div>
    <div class="li click" data-sys="wifi"><div style="font-size:24px">📶</div><div class="grow"><div class="t">Wi-Fi</div><div class="s">פתוח ל-10 דקות, ואז ננעל שוב</div></div><span class="muted">›</span></div>
    <div class="li click" data-sys="display"><div style="font-size:24px">🔆</div><div class="grow"><div class="t">מסך ובהירות</div></div><span class="muted">›</span></div>
    <div class="li click" data-sys="sound"><div style="font-size:24px">🔊</div><div class="grow"><div class="t">צלילים</div></div><span class="muted">›</span></div>
    <div class="li click" data-sys="all"><div style="font-size:24px">⚙️</div><div class="grow"><div class="t">כל ההגדרות של הטאבלט</div></div><span class="muted">›</span></div>
    <div class="li click" id="release"><div style="font-size:24px">🔓</div><div class="grow"><div class="t" style="color:#D84315">שחרור הטאבלט</div><div class="s">חוזר להיות טאבלט רגיל (גוגל, חנות, הגדרות)</div></div><span class="muted">›</span></div>
  </div>`;
}
function wireManaged() {
  if (S.boot && S.boot.isOwner) $$('#exit').forEach((e) => e.remove());
  $$('[data-sys]').forEach((b) => b.onclick = () => A.openSystemSettings(b.dataset.sys));
  $$('#sacc').forEach((b) => b.onclick = () => A.openScreenAccess());
  if ($('#release')) $('#release').onclick = async () => {
    if (await confirmBox('לשחרר את הטאבלט?', 'הטאבלט יחזור להיות רגיל: גוגל, חנות והגדרות יחזרו, והילד יוכל לצאת מהאפליקציה. אפשר להפוך אותו שוב למנוהל רק אחרי איפוס.', 'שחרור', true)) A.releaseDevice();
  };
}

// ---------------- QR ----------------
function qrSvg(text, cell = 7, level = 'M') {
  try {
    const q = qrcode(0, level);
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
  } catch (e) { return ''; }
}
/** תוצאת סריקה מהמצלמה (אנדרואיד): מחלצים את הקוד וממשיכים לחיבור */
window.onQrResult = (text) => {
  const m = String(text || '').match(/(\d{8})(?::(device|parent|session))?/);
  if (!m) { if (text) toast('לא זוהה קוד חיבור'); return; }
  const kind = m[2] || 'session';
  if (kind === 'device') go('joinDevice', { code: m[1], auto: true });
  else go('joinParent', { code: m[1], auto: kind === 'session' });
};

// ---------------- עדכון גרסה ----------------
const LATEST_URL = 'https://oherh110-hub.github.io/Tv-parents/app/latest.json';
S.latest = null;
async function loadLatest() {
  if (S.latest) return S.latest;
  try { S.latest = await (await fetch(LATEST_URL + '?t=' + Math.floor(Date.now() / 600000), { cache: 'no-store' })).json(); } catch (e) { S.latest = null; }
  return S.latest;
}
const verCode = (name) => { const m = String(name || '').match(/^1\.(\d+)$/); return m ? +m[1] : 0; };
function myVersion() { try { return JSON.parse(A.appVersion()); } catch (e) { return null; } }
S.upd = { info: null, checked: false, pct: -1, err: '' };
/** תשובה מבדיקת עדכון (אנדרואיד). מרעננים את המסך רק אם משהו השתנה - בלי לולאות. */
window.onUpdateInfo = (j) => {
  const prev = S.upd.checked ? (S.upd.info ? S.upd.info.code : 0) : -1;
  S.upd.info = j && j.code ? j : null;
  S.upd.checked = true;
  if (prev === (S.upd.info ? S.upd.info.code : 0)) return;
  if (['family', 'home', 'device'].includes(cur()) && !$('.scrim')) render();
};
window.onUpdateProgress = (p) => {
  S.upd.pct = p;
  const bar = $('#updbar');
  if (bar) { bar.style.width = p + '%'; $('#updpct').textContent = p < 100 ? `מוריד... ${p}%` : 'מתקין... אשרו בחלון שיקפוץ'; }
};
window.onUpdateError = (m) => { S.upd.pct = -1; S.upd.err = m; toast('העדכון נכשל: ' + m); if (['family', 'device'].includes(cur())) render(); };
function updateAvailable() { const v = myVersion(); return !!(v && S.upd.info && S.upd.info.code > v.code); }
function updateSection() {
  const v = myVersion();
  if (!v) return '';
  const info = S.upd.info;
  const has = updateAvailable();
  return `<div class="section-title">📲 גרסה ועדכונים</div><div class="card">
    <div class="row"><div class="grow"><b id="vername">גרסה ${esc(v.name)}${v.test ? ' <span class="badge">בדיקה</span>' : ''}</b>
      <div class="small muted" style="margin-top:3px">${has ? `יש גרסה חדשה: <b>${esc(info.name)}</b>` : info ? 'זו הגרסה האחרונה ✓' : S.upd.checked ? 'לא הצלחתי לבדוק כרגע' : 'בודק אם יש גרסה חדשה...'}</div></div>
      ${has ? '<button class="btn small" id="updgo">עדכון</button>' : '<button class="btn secondary small" id="updchk">בדיקה</button>'}</div>
    ${has && info.notes ? `<div class="small" style="margin-top:10px;line-height:1.6;background:#F4EFFA;border-radius:12px;padding:10px 12px">${esc(info.notes)}</div>` : ''}
    ${S.upd.pct >= 0 ? `<div style="margin-top:12px;background:#EDE7F6;border-radius:8px;height:10px;overflow:hidden"><div id="updbar" style="height:100%;width:${S.upd.pct}%;background:#7E57C2"></div></div><div class="small muted" id="updpct" style="margin-top:6px">מוריד... ${S.upd.pct}%</div>` : ''}
    <div class="small muted" style="margin-top:10px;line-height:1.5">העדכון יורד ומותקן מכאן. בפעם הראשונה הטלפון יבקש לאשר "התקנת אפליקציות" מהאפליקציה הזו.</div></div>`;
}
function wireUpdate() {
  let taps = 0;
  if ($('#vername')) $('#vername').onclick = () => {
    if (++taps < 7) return;
    taps = 0;
    const v = myVersion();
    A.setUpdateTest(!v.test);
    S.upd.info = null;
    S.upd.checked = false;
    toast(v.test ? 'מצב רגיל' : 'מצב בדיקת עדכונים');
    render();
  };
  if ($('#updchk')) $('#updchk').onclick = () => { S.upd.info = null; S.upd.checked = false; toast('בודק...'); render(); };
  if ($('#updgo')) $('#updgo').onclick = () => {
    const r = A.updateInstall();
    if (r === 'need_permission') toast('אשרו "התקנת אפליקציות לא מוכרות" לאפליקציה הזו, חזרו ולחצו שוב "עדכון"');
    else if (r === 'started') { S.upd.pct = 0; render(); }
    else toast('לחצו "בדיקה" ונסו שוב');
  };
}

// ---------------- תמונות והקלטות של המשפחה ----------------
S.media = null;
S.mediaUrl = {};
async function loadMedia(force) {
  if (S.media && !force) return S.media;
  const l = await rpc('media_list', { p_token: token() });
  S.media = {};
  (l || []).forEach((m) => (S.media[m.key] = m));
  return S.media;
}
async function mediaUrl(key) {
  const m = S.media && S.media[key];
  if (!m) return null;
  const c = S.mediaUrl[key];
  if (c && c.u === m.u) return c.url;
  const r = await rpc('media_get', { p_token: token(), p_key: key });
  if (!r || !r.b64) return null;
  const url = `data:${r.mime};base64,${r.b64}`;
  S.mediaUrl[key] = { u: m.u, url };
  return url;
}
const blobToB64 = (blob) => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(String(fr.result).split(',')[1]);
  fr.onerror = rej;
  fr.readAsDataURL(blob);
});
function pickImage() {
  return new Promise((res) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = () => { res(inp.files && inp.files[0] ? inp.files[0] : null); inp.remove(); };
    inp.click();
  });
}
/** חיתוך למילוי (מרכז) והקטנה, ושמירה כ-JPEG */
function resizeImage(file, w, h) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.naturalWidth / w, img.naturalHeight / h);
      const sw2 = w * s, sh2 = h * s;
      const sx = (img.naturalWidth - sw2) / 2, sy = Math.max(0, (img.naturalHeight - sh2) / 2 - (img.naturalHeight - sh2) / 6);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, sx, sy, sw2, sh2, 0, 0, w, h);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => (b ? res(b) : rej(new Error('image'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('לא הצלחתי לקרוא את התמונה')); };
    img.src = url;
  });
}
async function uploadMedia(key, blob, mime) {
  setSaving('שומר...');
  try {
    await rpc('media_put', { p_token: token(), p_key: key, p_mime: mime, p_b64: await blobToB64(blob) });
    await loadMedia(true);
    toast('נשמר ✓ יופיע אצל הילד תוך כמה שניות');
  } finally { setSaving(''); }
}
async function deleteMedia(key) {
  await rpc('media_delete', { p_token: token(), p_key: key });
  await loadMedia(true);
  toast('נמחק');
}
// הקלטה (אייפון: mp4, אנדרואיד/כרום: webm)
const REC = { r: null, chunks: [], stream: null, timer: 0 };
async function recordStart() {
  if (!WEB() && A.micGranted && !A.micGranted()) { A.requestMic(); throw new Error('אשרו מיקרופון ולחצו שוב'); }
  if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('הקלטה לא נתמכת בדפדפן הזה');
  REC.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  REC.r = new MediaRecorder(REC.stream, mime ? { mimeType: mime } : undefined);
  REC.chunks = [];
  REC.r.ondataavailable = (e) => { if (e.data && e.data.size) REC.chunks.push(e.data); };
  REC.r.start();
}
function recordStop() {
  return new Promise((res) => {
    if (!REC.r) return res(null);
    REC.r.onstop = () => {
      REC.stream.getTracks().forEach((t) => t.stop());
      const type = (REC.r.mimeType || 'audio/webm').split(';')[0];
      res(new Blob(REC.chunks, { type }));
      REC.r = null;
    };
    REC.r.stop();
  });
}
function playUrl(url) { try { const a = new Audio(url); a.play(); } catch (e) {} }
function curriculumData() {
  try { if (!S.curriculum) S.curriculum = JSON.parse(A.curriculum()); } catch (e) { S.curriculum = { items: [] }; }
  return S.curriculum;
}
const stockImg = (name) => (WEB() ? 'img/' : '../img/') + name + '.jpg';

// ---------- ילד ----------
const TABS = [['activity', '📊 פעילות'], ['videos', '📺 סרטונים'], ['play', '🎮 משחקים ולימוד'], ['home', '🏠 מסך הבית'], ['family', '📸 תמונות וקול'], ['music', '🎵 שירים וסיפורים'], ['look', '🖼️ רקע'], ['time', '⏰ זמן'], ['profile', '🙂 פרופיל']];
VIEWS.child = ({ id }) => {
  const c = child(id);
  if (!c) { back(); return; }
  c.settings = c.settings || {};
  topbar({ title: `${esc(c.avatar)} ${esc(c.name)}`, sub: esc(ageText(c)), back: true });
  const tab = S.tab[id] || 'activity';
  app().innerHTML = `<div class="tabs">${TABS.map(([k, l]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</div><div id="tb"></div>`;
  $$('.tabs button').forEach((b) => b.onclick = () => { S.tab[id] = b.dataset.t; render(); });
  TAB[tab](c, $('#tb'));
};
const TAB = {};

// ----- רקע למסכים של הילד -----
const BACKGROUNDS = [['sky', 'שמיים'], ['motocross', 'מוטוקרוס'], ['sea', 'ים'], ['forest', 'יער'], ['flowers', 'פרחים'], ['snow', 'שלג'], ['sunset', 'שקיעה'],
  ['rainbow', 'קשת'], ['farm', 'חווה'], ['underwater', 'מתחת למים'], ['space', 'חלל'], ['drawn', 'מצויר'], ['family', 'המשפחה שלנו']];
const bgUrl = (name) => (WEB() ? 'bg/' : '../bg/') + name + '.jpg';
TAB.look = (c, el) => {
  const cur = (c.settings.theme || {}).bg || 'sky';
  el.innerHTML = `
    <div class="small muted" style="margin:2px 4px 12px;line-height:1.6">הרקע של המסכים של ${esc(c.name)}: מסך הבית, המשחקים והלימוד. אחרי הבחירה הוא מתחלף אצלו תוך כמה שניות.</div>
    <div class="bggrid">${BACKGROUNDS.map(([k, l]) => `<button class="bgopt ${k === cur ? 'on' : ''}" data-bg="${k}">
      ${k === 'drawn' ? '<div class="bgimg drawn"></div>' : k === 'family' ? '<div class="bgimg famimg" id="fambg">👨‍👩‍👧‍👦</div>' : `<div class="bgimg" style="background-image:url('${bgUrl(k)}')"></div>`}
      <span>${k === cur ? '✓ ' : ''}${l}</span></button>`).join('')}</div>
    ${cur === 'family' ? `<div class="card" style="margin-top:12px"><b>👨‍👩‍👧‍👦 המשפחה שלנו</b>
      <div class="small muted" style="margin:4px 0 10px;line-height:1.6">ברקע מופיעה כל פעם תמונה אחת מתמונות המשפחה שהעליתם (בלשונית 📸 תמונות וקול), ומתחלפת לתמונה הבאה. כל כמה זמן להחליף?</div>
      ${seg('famevery', [['2', '2 דק׳'], ['5', '5 דק׳'], ['15', '15 דק׳'], ['60', 'שעה']], (c.settings.theme || {}).familyEvery || 5)}</div>` : ''}
    <div class="card" style="margin-top:12px"><div class="row"><div class="mthumb" id="custbg" style="width:54px;height:96px;border-radius:12px">🖼️</div>
      <div class="grow"><b>רקע מתמונה שלכם</b><div class="small muted" style="margin-top:3px;line-height:1.5">${cur === 'custom' ? '✓ פעיל עכשיו' : 'למשל תמונה של המשפחה או של האופנוע'}</div></div>
      <button class="btn small" id="pickbg">📷 בחירה</button></div></div>
    <div class="section-title">🔊 צליל הצלחה במשחקים</div>
    <div class="card">${seg('rsnd', [['default', '🎉 רגיל'], ['moto', '🏍️ מנוע אופנוע']], c.settings.rewardSound || 'default')}
      <div class="small muted" style="margin-top:8px">בסוף משחק או סבב מילים ${esc(c.name)} ${c.settings.gender === 'f' ? 'תשמע' : 'ישמע'} את הצליל שבחרתם.</div></div>`;
  $$('[data-bg]', el).forEach((b) => b.onclick = () => { setS(c, 'theme.bg', b.dataset.bg); TAB.look(c, el); toast('הרקע עודכן'); });
  onSeg(el, 'rsnd', (v) => { setS(c, 'rewardSound', v); toast(v === 'moto' ? '🏍️ ברררום!' : 'נשמר'); });
  if ($('#famevery', el)) onSeg(el, 'famevery', (v) => { setS(c, 'theme.familyEvery', +v); toast('נשמר'); });
  loadMedia().then(async () => {
    const u = await mediaUrl('bg/custom').catch(() => null);
    const t = $('#custbg', el);
    if (u && t) { t.style.backgroundImage = `url('${u}')`; t.textContent = ''; }
    // תמונה לדוגמה לרקע המשפחה: התמונה הראשונה שהועלתה
    const fk = Object.keys(S.media || {}).find((k) => /^img\/(ima|aba|saba|savta|ach|achot|baby)(_\d)?$/.test(k));
    const fu = fk && (await mediaUrl(fk).catch(() => null));
    const ft = $('#fambg', el);
    if (fu && ft) { ft.style.backgroundImage = `url('${fu}')`; ft.textContent = ''; }
  }).catch(() => {});
  $('#pickbg', el).onclick = async () => {
    const f = await pickImage();
    if (!f) return;
    try {
      await uploadMedia('bg/custom', await resizeImage(f, 1080, 2340), 'image/jpeg');
      setS(c, 'theme.bg', 'custom');
      TAB.look(c, el);
    } catch (e) { toast(errText(e)); }
  };
};

// ----- מסך הבית: מה מופיע ובאיזה סדר -----
TAB.home = (c, el) => {
  const order = homeOrder(c);
  const byId = Object.fromEntries(HOME_APPS.map((a) => [a.id, a]));
  el.innerHTML = `
    <div class="small muted" style="margin:2px 4px 12px;line-height:1.6">מה ${esc(c.name)} רואה במסך הבית ובאיזה סדר. החצים מזיזים למעלה ולמטה, והמתג מסתיר או מחזיר. השינוי מגיע לטאבלט תוך כמה שניות.</div>
    <div class="card tight">${order.map((id, i) => { const a = byId[id]; const on = homeOn(c, id);
      return `<div class="li" style="${on ? '' : 'opacity:.55'}"><div style="font-size:26px;width:40px;text-align:center">${esc(a.e)}</div>
        <div class="grow"><div class="t">${esc(a.n)}</div><div class="s">${on ? 'מופיע' : 'מוסתר'}</div></div>
        <button class="chip-btn" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="למעלה">▲</button>
        <button class="chip-btn" data-down="${i}" ${i === order.length - 1 ? 'disabled' : ''} aria-label="למטה">▼</button>
        <label class="sw"><input type="checkbox" data-on="${esc(id)}" ${on ? 'checked' : ''}><span></span></label></div>`; }).join('')}</div>
    <button class="btn secondary" id="horeset" style="margin-top:10px">↺ סדר רגיל</button>
    <div class="small muted" style="margin:10px 4px;line-height:1.6">"סרטונים", "מדברים" ו"משחקים" נשארים תמיד בשורה התחתונה. אפשר לכבות אותם בלשוניות שלהם.</div>`;
  const move = (i, d) => { const o = order.slice(); [o[i], o[i + d]] = [o[i + d], o[i]]; setS(c, 'homeOrder', o); TAB.home(c, el); };
  $$('[data-up]', el).forEach((b) => b.onclick = () => move(+b.dataset.up, -1));
  $$('[data-down]', el).forEach((b) => b.onclick = () => move(+b.dataset.down, 1));
  $$('[data-on]', el).forEach((b) => b.onchange = (e) => { setHomeOn(c, b.dataset.on, e.target.checked); TAB.home(c, el); });
  $('#horeset', el).onclick = () => { setS(c, 'homeOrder', []); TAB.home(c, el); toast('חזר לסדר הרגיל'); };
};

// ----- תמונות וקול של המשפחה -----
/** המקומות לתמונות של תפקיד: img/saba, img/saba_2 ... img/saba_9 */
const famSlots = (role) => ['img/' + role].concat(Array.from({ length: FAMILY_MAX - 1 }, (_, n) => `img/${role}_${n + 2}`));
const famName = (c, key) => ((c.settings || {}).familyNames || {})[key.slice(4)] || '';
/** השם של תמונה ("סבא משה") שייך לכל המשפחה: נשמר אצל כל הילדים */
function setFamName(key, name) {
  (S.st?.children || []).forEach((k) => {
    const names = Object.assign({}, (k.settings || {}).familyNames);
    if (name) names[key.slice(4)] = name; else delete names[key.slice(4)];
    setS(k, 'familyNames', names);
  });
  toast('נשמר');
}
TAB.family = (c, el) => {
  if (!S.media) {
    el.innerHTML = '<div class="spinner"></div>';
    loadMedia().then(() => { if (cur() === 'child') render(); }).catch((e) => { el.innerHTML = `<div class="empty">${esc(errText(e))}</div>`; });
    return;
  }
  const g = c.settings.gender === 'f';
  const items = (curriculumData().items || []);
  const fam = items.filter((i) => i.cat === 'family' && i.img);
  const words = items.filter((i) => i.kind === 'word' && !['family', 'sounds', 'vsounds'].includes(i.cat) && i.level <= 1);
  const showAll = S.allWords;
  const wlist = fam.concat(showAll ? words : words.slice(0, 16));
  const thumb = (key, img, emoji) => `<div class="mthumb" data-thumb="${esc(key)}" style="${img && stockImg(img) ? `background-image:url('${stockImg(img)}')` : ''}">${img && stockImg(img) ? '' : esc(emoji || '🙂')}</div>`;
  const praise = [['praise/1', `"כל הכבוד ${c.name}!"`], ['praise/2', '"איזה יופי!"'], ['praise/3', '"אלוף!" / "גיבור!"']];
  el.innerHTML = `
    <div class="section-title">📷 התמונות של המשפחה שלכם</div>
    <div class="small muted" style="margin:-4px 4px 10px;line-height:1.6">במשחקים ובמילים ${esc(c.name)} ${g ? 'תראה' : 'יראה'} את התמונות האמיתיות שלכם במקום תמונות כלליות.</div>
    <div class="small muted" style="margin:-4px 4px 10px;line-height:1.6">יש שני סבים, כמה אחים? מוסיפים לכל אחד תמונה עם ➕. כל פעם תופיע תמונה אחת, ובפעם הבאה תמונה אחרת, לא כולן ביחד.</div>
    <div class="card tight">${fam.map((i) => {
      const slots = famSlots(i.img);
      const used = slots.filter((k) => S.media[k]);
      const free = slots.find((k) => !S.media[k]);
      const rows = used.length ? used.map((k) => `<div class="li">${thumb(k, i.img, i.emoji)}<div class="grow"><div class="t">${esc(i.he)}</div>
          <input class="input" data-name="${esc(k)}" value="${esc(famName(c, k))}" placeholder="שם (לא חובה), למשל: ${esc(i.he)} משה" maxlength="24" style="padding:8px 12px;font-size:15px;margin-top:4px"></div>
          <button class="chip-btn on" data-pick="${esc(k)}">📷</button><button class="chip-btn" data-del="${esc(k)}">🗑️</button></div>`).join('')
        : `<div class="li">${thumb('img/' + i.img, i.img, i.emoji)}<div class="grow"><div class="t">${esc(i.he)}</div><div class="s">תמונה כללית</div></div>
          <button class="chip-btn on" data-pick="${esc('img/' + i.img)}">📷 בחירה</button></div>`;
      const more = used.length && free ? `<div class="li click" data-pick="${esc(free)}"><div class="grow t" style="text-align:center;color:var(--purple-d)">➕ עוד ${esc(i.he)}</div></div>` : '';
      return rows + more;
    }).join('')}</div>

    <div class="section-title">🎙️ מילים בקול שלכם</div>
    <div class="small muted" style="margin:-4px 4px 10px;line-height:1.6">${esc(c.name)} ${g ? 'תשמע' : 'ישמע'} את המילה בקול שלכם במקום הקריין. קול מוכר עוזר ללמוד. לוחצים 🎙️, אומרים את המילה בקול ברור, ולוחצים ⏹️.</div>
    <div class="card tight">${wlist.map((i) => {
      const k = 'voice/' + i.id; const has = S.media[k];
      return `<div class="li"><div style="font-size:24px;width:34px;text-align:center">${esc(i.emoji || '🔤')}</div><div class="grow"><div class="t">${esc(i.he)}</div><div class="s">${has ? 'בקול שלכם ✓' : 'קריין'}</div></div>
        ${has ? `<button class="chip-btn" data-play="${esc(k)}">▶️</button>` : ''}<button class="chip-btn on" data-rec="${esc(k)}">🎙️</button>${has ? `<button class="chip-btn" data-del="${esc(k)}">🗑️</button>` : ''}</div>`;
    }).join('')}
    ${showAll ? '' : `<div class="li click" id="morew"><div class="grow t" style="text-align:center">עוד מילים (${words.length - 16}) ›</div></div>`}</div>

    <div class="section-title">💬 שבחים בקול שלכם</div>
    <div class="small muted" style="margin:-4px 4px 10px;line-height:1.6">כשהוא מצליח, לפעמים ${g ? 'היא תשמע' : 'הוא ישמע'} את השבח בקול שלכם, עם השם ${g ? 'שלה' : 'שלו'}.</div>
    <div class="card tight">${praise.map(([k, l]) => { const has = S.media[k];
      return `<div class="li"><div style="font-size:24px;width:34px;text-align:center">👏</div><div class="grow"><div class="t">${esc(l)}</div><div class="s">${has ? 'הוקלט ✓' : 'עוד לא הוקלט'}</div></div>
        ${has ? `<button class="chip-btn" data-play="${esc(k)}">▶️</button>` : ''}<button class="chip-btn on" data-rec="${esc(k)}">🎙️</button>${has ? `<button class="chip-btn" data-del="${esc(k)}">🗑️</button>` : ''}</div>`; }).join('')}</div>
    <div class="small muted" style="margin:10px 4px;line-height:1.6">התמונות וההקלטות נשמרות רק למשפחה שלכם.</div>`;
  // תמונות מותאמות בתצוגה
  $$('[data-thumb]', el).forEach(async (t) => {
    const u = await mediaUrl(t.dataset.thumb).catch(() => null);
    if (u) { t.style.backgroundImage = `url('${u}')`; t.textContent = ''; }
  });
  if ($('#morew', el)) $('#morew', el).onclick = () => { S.allWords = true; TAB.family(c, el); };
  $$('[data-name]', el).forEach((inp) => inp.onchange = () => setFamName(inp.dataset.name, inp.value.trim()));
  $$('[data-pick]', el).forEach((b) => b.onclick = async () => {
    const f = await pickImage();
    if (!f) return;
    try { await uploadMedia(b.dataset.pick, await resizeImage(f, 600, 600), 'image/jpeg'); TAB.family(c, el); }
    catch (e) { toast(errText(e)); }
  });
  $$('[data-del]', el).forEach((b) => b.onclick = async () => {
    try { await deleteMedia(b.dataset.del); TAB.family(c, el); } catch (e) { toast(errText(e)); }
  });
  $$('[data-play]', el).forEach((b) => b.onclick = async () => { const u = await mediaUrl(b.dataset.play).catch(() => null); if (u) playUrl(u); });
  $$('[data-rec]', el).forEach((b) => b.onclick = async () => {
    if (REC.r) {
      clearTimeout(REC.timer);
      const blob = await recordStop();
      $$('[data-rec]', el).forEach((x) => (x.textContent = '🎙️'));
      if (!blob || blob.size < 800) return toast('ההקלטה קצרה מדי, נסו שוב');
      try { await uploadMedia(REC.key, blob, blob.type || 'audio/webm'); TAB.family(c, el); } catch (e) { toast(errText(e)); }
      return;
    }
    try {
      REC.key = b.dataset.rec;
      await recordStart();
      b.textContent = '⏹️';
      toast('מקליט... לחצו ⏹️ בסוף');
      REC.timer = setTimeout(() => { if (REC.r) b.click(); }, 5000);
    } catch (e) { toast(errText(e)); }
  });
};

// ----- פעילות -----
/** שירים וסיפורים בקול שלכם: נשמרים כ-voice/story_N, והשם באחסון של הילד (settings.stories) */
TAB.music = async (c, el) => {
  el.innerHTML = '<div class="spinner"></div>';
  try { await loadMedia(); } catch (e) { el.innerHTML = `<div class="empty">${esc(errText(e))}</div>`; return; }
  const meta = (c.settings.stories || []);
  const keys = Object.keys(S.media || {}).filter((k) => /^voice\/story_\d+$/.test(k)).sort();
  const name = (k) => (meta.find((m) => m.k === k.replace('voice/', '')) || {});
  el.innerHTML = `
    <div class="small muted" style="margin:0 4px 10px;line-height:1.6">ב"שירים וסיפורים" בטאבלט יש קופסת נגינה עם 6 מנגינות ילדים. כאן מוסיפים סיפורים ושירים בקול שלכם (עד 3 דקות כל אחד).</div>
    <div class="card">
      <label class="f" style="margin-top:0">שם</label>
      <input class="input" id="stt" placeholder="למשל: סיפור לפני השינה של אבא" maxlength="40">
      <div class="chips" style="margin-top:8px">${['📖', '🎶', '🌙', '🐻', '🚗', '🦁', '👑', '🎂'].map((e, i) => `<button class="chip-btn ${i === 0 ? 'on' : ''}" data-se="${e}">${e}</button>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn" id="srec" style="flex:1">🔴 להקליט</button><button class="btn secondary" id="sup" style="flex:1">📁 קובץ מהטלפון</button></div>
    </div>
    <div class="section-title">🎙️ ההקלטות שלכם</div>
    <div class="card tight">${keys.length ? keys.map((k) => `<div class="li"><div style="font-size:26px">${esc(name(k).e || '🎙️')}</div><div class="grow"><div class="t">${esc(name(k).t || 'הקלטה')}</div></div>
      <button class="chip-btn" data-sp="${k}">▶️</button><button class="chip-btn" data-sd="${k}">🗑️</button></div>`).join('') : '<div class="empty small">עוד אין הקלטות</div>'}</div>`;
  let emoji = '📖';
  $$('[data-se]', el).forEach((b) => b.onclick = () => { emoji = b.dataset.se; $$('[data-se]', el).forEach((x) => x.classList.toggle('on', x === b)); });
  const nextKey = () => { let n = 1; while (S.media['voice/story_' + n]) n++; return 'voice/story_' + n; };
  const save = async (blob) => {
    if (blob.size > 890000) return toast('ארוך מדי. עד 3 דקות בערך');
    const k = nextKey();
    try {
      await uploadMedia(k, blob, (blob.type || 'audio/webm').split(';')[0]);
      const list = (c.settings.stories || []).filter((m) => m.k !== k.replace('voice/', ''));
      list.push({ k: k.replace('voice/', ''), t: $('#stt', el).value.trim() || 'הקלטה של אבא ואמא', e: emoji });
      setS(c, 'stories', list);
      TAB.music(c, el);
    } catch (e) { toast(errText(e)); }
  };
  let on = false, t0 = 0, tick = 0;
  $('#srec', el).onclick = async () => {
    const b = $('#srec', el);
    if (!on) {
      try { await recordStart(); } catch (e) { return toast(errText(e)); }
      on = true; t0 = Date.now();
      tick = setInterval(() => { const sec = Math.round((Date.now() - t0) / 1000); b.textContent = `⏹️ לעצור (${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')})`; if (sec >= 180) b.click(); }, 500);
      return;
    }
    clearInterval(tick); on = false;
    const blob = await recordStop();
    if (blob && blob.size > 1500) save(blob); else { toast('קצר מדי'); TAB.music(c, el); }
  };
  $('#sup', el).onclick = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'audio/*'; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) save(f); };
    inp.click();
  };
  $$('[data-sp]', el).forEach((b) => b.onclick = async () => { const u = await mediaUrl(b.dataset.sp); if (u) playUrl(u); });
  $$('[data-sd]', el).forEach((b) => b.onclick = async () => {
    if (!(await confirmBox('למחוק את ההקלטה?', 'היא תימחק גם מהטאבלט.', 'מחיקה', true))) return;
    try {
      await deleteMedia(b.dataset.sd);
      setS(c, 'stories', (c.settings.stories || []).filter((m) => m.k !== b.dataset.sd.replace('voice/', '')));
      TAB.music(c, el);
    } catch (e) { toast(errText(e)); }
  });
};
TAB.activity = (c, el) => {
  const a = S.act[c.id];
  if (!a) {
    el.innerHTML = '<div class="spinner"></div>';
    rpc('child_activity', { p_token: token(), p_child_id: c.id, p_since: new Date(Date.now() - 7 * 86400000).toISOString(), p_limit: 400 })
      .then((r) => { S.act[c.id] = r; if (cur() === 'child') render(); })
      .catch((e) => { el.innerHTML = `<div class="empty">${esc(errText(e))}</div>`; });
    return;
  }
  const evs = a.events || [];
  const todayKey = today();
  // גרף שבועי
  const byDay = {};
  (a.week || []).forEach((w) => (byDay[w.day] = w.minutes));
  byDay[todayKey] = Math.max(byDay[todayKey] || 0, S.st.usage_today?.[c.id] || 0);
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000); days.push({ key: dayKey(d.toISOString()), d }); }
  const max = Math.max(30, ...days.map((x) => byDay[x.key] || 0));
  const todays = evs.filter((e) => dayKey(e.at) === todayKey);
  const speech = evs.filter((e) => e.type === 'speech');
  const speechToday = todays.filter((e) => e.type === 'speech');
  const voices = evs.filter((e) => e.type === 'voice' && e.data?.b64).slice(0, 5);
  const mime = (m) => (/^audio\/[a-z0-9.+-]+$/.test(m || '') ? m : 'audio/mp4');
  el.innerHTML = `
    <div class="card"><div class="row" style="gap:8px"><b class="grow">💬 ${esc(c.name)}</b>
      <button class="chip-btn on" id="vsend">🎤 הודעה</button><button class="chip-btn on" id="tsend">⏲️ טיימר</button></div>
      ${voices.length ? voices.map((e) => `<div class="li"><div style="font-size:24px">🎤</div><div class="grow"><div class="s">${esc(ago(e.at))}</div>
        <audio controls preload="none" style="width:100%;margin-top:4px" src="data:${mime(e.data.mime)};base64,${esc(e.data.b64)}"></audio></div></div>`).join('')
        : `<div class="small muted" style="margin-top:8px">כשהוא ישלח הודעה קולית מהטאבלט, היא תופיע כאן.</div>`}</div>`
    + `
    <div class="card"><div class="row"><b class="grow">זמן מסך השבוע</b><span class="small muted">דקות ביום</span></div>
      <div class="chart">${days.map((x) => { const v = byDay[x.key] || 0; return `<div class="c ${x.key === todayKey ? 'today' : ''}"><span class="v">${v || ''}</span><div class="b" style="height:${Math.max(3, (v / max) * 100)}%"></div><span class="l">${x.key === todayKey ? 'היום' : DAYS[x.d.getDay()]}</span></div>`; }).join('')}</div></div>
    <div class="stats">
      <div class="stat"><b>${fmtMin(S.st.usage_today?.[c.id] || 0).replace(' דק׳', '')}</b><span>${(S.st.usage_today?.[c.id] || 0) >= 60 ? 'זמן היום' : 'דקות היום'}</span></div>
      <div class="stat"><b>${todays.filter((e) => e.type === 'watch').length}</b><span>סרטונים</span></div>
      <div class="stat"><b>${todays.filter((e) => e.type === 'game').length}</b><span>משחקים</span></div>
      <div class="stat"><b>${speechToday.filter((e) => e.data?.ok).length}/${speechToday.length}</b><span>מילים</span></div>
    </div>
    ${homePlay(c, evs)}
    ${speechInsights(speech)}
    <div class="section-title">🕘 מה היה</div>
    ${timeline(evs)}
    <button class="btn secondary" id="more" style="margin-top:8px">🔄 רענון</button>`;
  $('#more', el).onclick = () => { delete S.act[c.id]; render(); };
  $('#vsend', el).onclick = () => voiceSheet(c);
  $('#tsend', el).onclick = () => {
    const d = bestDevice(c);
    if (!d) return toast('אין טאבלט משויך');
    sheet(`<h3>⏲️ טיימר ל${esc(c.name)}</h3>${timerHtml()}<button class="btn" id="tgo" style="margin-top:14px">לשלוח לטאבלט</button>`, (sh, close) => {
      const get = wireTimer(sh);
      $('#tgo', sh).onclick = async () => { close(); try { await sendTimer(d, get()); } catch (e) { toast(errText(e)); } };
    });
  };
};
// טיפים מקלינאות תקשורת להורים (מבוסס על המלצות קלינאיות ומחקרי רכישת שפה, כולל נורמות לעברית)
function slpTips(c) {
  const f = c.settings?.gender === 'f';
  const he = f ? 'היא' : 'הוא', him = f ? 'לה' : 'לו', his = f ? 'שלה' : 'שלו', say = f ? 'אומרת' : 'אומר';
  const tips = [
    ['🐢', 'לאט, קצר ומודגש', `משפטים של 1–3 מילים, קצת יותר לאט, ולהדגיש את המילה החשובה: "כלב… הנה כלב!… כלב גדול".`],
    ['🔁', 'הרבה חזרות', 'אותה מילה הרבה פעמים ביום, בתוך משחק ושגרה: אוכל, מקלחת, לבוש, יציאה.'],
    ['⏳', 'לחכות בשקט', `אחרי שאמרתם משהו, לחכות 5–10 שניות. לתת ${him} זמן לחשוב ולענות.`],
    ['✨', 'לא לתקן, לחזור נכון', `אם ${he} ${say} "פוח", לא לבקש "תגיד נכון". פשוט לחזור בשמחה: "כן! תפוח!".`],
    ['➕', 'להוסיף מילה', `${he} ${say} "אוטו"? אתם: "אוטו נוסע!". מילה אחת יותר ממה ש${he} ${say}.`],
    ['👀', 'פנים מול פנים', `לרדת לגובה ${his}, שיראה את הפה, ובלי טלוויזיה ברקע.`],
  ];
  return `<div class="section-title">💡 איך לעזור ${him} לדבר (מקלינאות תקשורת)</div>
  <div class="card">${tips.map(([e, t, d]) => `<div class="li" style="align-items:flex-start"><div style="font-size:24px;width:36px;text-align:center">${e}</div><div class="grow"><div class="t">${t}</div><div class="s" style="line-height:1.45">${esc(d)}</div></div></div>`).join('')}
    <div class="small" style="margin-top:12px;line-height:1.5;background:#FFF8E1;border-radius:12px;padding:10px 12px">
      <b>זה תקין בגיל 3:</b> ר׳ מגיעה מאוחר, ש/ס/צ/ז מתייצבים רק לקראת גיל בית ספר, וצירופים כמו "סְפָּגֶטִי" בערך בגיל 4. לא מתקנים אותם עכשיו, רק משמיעים נכון.
    </div>
    <div class="small muted" style="margin-top:10px;line-height:1.5">מתי להתייעץ עם קלינאית תקשורת: אם בגיל 3 קשה להבין ${f ? 'ממנה' : 'ממנו'} יותר ממילה אחת מכל חמש, או שאין עדיין משפטים של 3 מילים.</div>
  </div>`;
}
// ----- לשחק בבית: המילים שתורגלו באפליקציה + רעיון קצר למשחק יחד -----
// פעוטות לומדים מילים הרבה יותר טוב באינטראקציה חיה עם מבוגר מאשר ממסך (Roseberry 2014),
// לכן אחרי תרגול באפליקציה ההורה מקבל את אותן מילים ורעיון פשוט להמשיך איתן בבית.
const HOME_PLAY = {
  animals: ['🦁 ספארי בבית', (w, g) => `מחביאים בובות או תמונות של ${w} בחדר ושואלים "איפה ה…?". כש${g('הוא מוצא', 'היא מוצאת')}, אומרים את השם בשמחה ומוסיפים מילה: "כלב גדול!".`],
  food: ['🍽️ מסעדה', (w, g) => `${g('הוא המלצר', 'היא המלצרית')} ואתם מזמינים: "אני רוצה ${w.split(', ')[0]}". בארוחה הבאה מראים על מה שבצלחת ואומרים את השם.`],
  colors: ['🎨 מחפשים צבע', (w) => `בוחרים צבע אחד (${w.split(', ')[0]}) ומחפשים בבית דברים בצבע הזה. כל מציאה: "הנה עוד אחד! כדור ${w.split(', ')[0]}!".`],
  numbers: ['🔢 סופרים יחד', () => 'סופרים מדרגות, כפיות על השולחן או קפיצות. לאט, עם האצבע על כל אחד, ובסוף אומרים את המספר האחרון חזק: "שלוש!".'],
  body: ['🛁 במקלחת', (w) => `בזמן המקלחת או ההתלבשות מצביעים על ${w}, קודם אצלכם ואז אצל הילד, ושואלים "איפה ה…?".`],
  clothes: ['👕 מתלבשים', (w, g) => `בבוקר נותנים ${g('לו', 'לה')} לבחור בין שני בגדים: "חולצה או מכנסיים?". מה ש${g('הוא בוחר', 'היא בוחרת')}, אומרים שוב: "חולצה! חולצה כחולה".`],
  vehicles: ['🚌 מי רואה?', (w) => `בחלון או בטיול: "מי רואה ${w.split(', ')[0]}?". בבית, עם מכונית צעצוע: "נוסע… נוסע… עוצר!".`],
  home: ['🎒 מה בתיק?', (w) => `שמים בתיק כמה חפצים מהבית (${w}) ושולפים אחד אחד בהפתעה: "מה זה? כוס!".`],
  nature: ['🌳 טיול איסוף', () => 'יוצאים לכמה דקות ואוספים עלה, אבן ופרח. על כל אחד אומרים את השם ונוגעים: "עלה. עלה ירוק".'],
  feelings: ['🪞 פרצופים במראה', (w, g) => `עושים יחד פרצוף שמח, עצוב וכועס מול המראה ושואלים "איך אני מרגיש?". כש${g('הוא עונה', 'היא עונה')}, מחזירים במשפט: "נכון, אני שמח!".`],
  family: ['🖼️ מי בתמונה?', () => 'מסתכלים יחד בתמונות של המשפחה בטלפון או באלבום ושואלים "מי זה?". אם אין תשובה, עונים בעצמכם בשמחה ומחכים לתמונה הבאה.'],
  polite: ['🧸 בבקשה ותודה', () => 'בארוחה משחקים עם בובה שמבקשת "בבקשה" ואומרת "תודה". הילדים מחקים את הבובה הרבה יותר בקלות מאשר בקשה ישירה.'],
  needs: ['🙌 מחכים לבקשה', (w, g) => `שמים צעצוע אהוב קצת רחוק ומחכים בשקט כמה שניות ש${g('יבקש', 'תבקש')}. כל ניסיון, גם מילה אחת, מחזירים במשפט מלא: "רוצה כדור? הנה הכדור!".`],
};
function homePlay(c, evs) {
  const cur = curriculum();
  const byId = {};
  (cur.items || []).forEach((i) => (byId[i.id] = i));
  const f = c.settings?.gender === 'f';
  const g = (m, w) => (f ? w : m);
  const name = (i) => (f && i.he_f ? i.he_f : i.he);
  // היום האחרון שבו היה תרגול מילים (בדרך כלל היום)
  const words = evs.filter((e) => e.type === 'speech' || (e.type === 'game' && e.data?.game === 'find' && Array.isArray(e.data?.items)));
  if (!words.length) return '';
  const day = words.map((e) => dayKey(e.at)).sort().pop();
  const seen = new Map();
  words.filter((e) => dayKey(e.at) === day).forEach((e) => {
    const ids = e.type === 'speech' ? [e.data?.item] : e.data.items;
    ids.forEach((id) => {
      const it = byId[id];
      if (!it || it.cat === 'sounds' || it.cat === 'vsounds' || seen.has(id)) return; // חיקוי קולות לא נחשב תרגול מילים
      seen.set(id, it);
    });
  });
  const items = [...seen.values()];
  if (!items.length) return '';
  const cnt = {};
  items.forEach((i) => (cnt[i.cat] = (cnt[i.cat] || 0) + 1));
  const cat = Object.keys(cnt).filter((k) => HOME_PLAY[k]).sort((a, b) => cnt[b] - cnt[a])[0];
  const inCat = items.filter((i) => i.cat === cat).slice(0, 3).map(name).join(', ');
  const idea = cat ? HOME_PLAY[cat] : ['🔁 להחזיר את המילים', () => 'במהלך היום משלבים את המילים האלה בשיחה, בלי לבקש לחזור עליהן. פשוט להשמיע, להראות ולחכות.'];
  const label = day === today() ? 'היום' : day === dayKey(new Date(Date.now() - 86400000).toISOString()) ? 'אתמול' : 'בפעם האחרונה';
  return `<div class="section-title">🏡 לשחק בבית</div><div class="card">
    <div class="small muted" style="margin-bottom:8px">המילים ש${esc(c.name || g('הוא', 'היא'))} ${g('תרגל', 'תרגלה')} ${label}:</div>
    <div class="row wrap" style="gap:6px">${items.slice(0, 12).map((i) => `<span class="chip">${esc(i.emoji || '')} ${esc(name(i))}</span>`).join('')}</div>
    <div style="margin-top:14px;background:#F1F8E9;border-radius:14px;padding:12px 14px">
      <div class="t" style="font-weight:800;margin-bottom:4px">${idea[0]} · 5 דקות</div>
      <div class="small" style="line-height:1.55">${esc(idea[1](inCat, g))}</div>
    </div>
  </div>`;
}
function speechInsights(speech) {
  if (!speech.length) return '';
  const m = {};
  speech.forEach((e) => {
    const k = e.data?.text || '?';
    m[k] = m[k] || { text: k, emoji: e.data?.emoji || '', n: 0, ok: 0 };
    m[k].n++;
    if (e.data?.ok) m[k].ok++;
  });
  const list = Object.values(m).sort((x, y) => y.n - x.n);
  const hard = list.filter((x) => x.n >= 2 && x.ok / x.n < 0.5).slice(0, 6);
  const good = list.filter((x) => x.ok / x.n >= 0.7).slice(0, 8);
  return `<div class="section-title">🗣️ התקדמות בדיבור (7 ימים)</div><div class="card">
    <div class="row wrap" style="gap:6px">${good.map((x) => `<span class="chip">${esc(x.emoji)} ${esc(x.text)} <span class="badge ok">${Math.round((x.ok / x.n) * 100)}%</span></span>`).join('') || '<span class="muted small">עוד אין מילים שהצליחו</span>'}</div>
    ${hard.length ? `<div class="small muted" style="margin:12px 0 6px">מילים שכדאי להשמיע הרבה בבית (בלי לבקש לחזור):</div><div class="row wrap" style="gap:6px">${hard.map((x) => `<span class="chip">${esc(x.emoji)} ${esc(x.text)}</span>`).join('')}</div>` : ''}
  </div>`;
}
function eventRow(e) {
  const d = e.data || {};
  const t = hhmm(e.at);
  const g = [...GAMES, ...WORD_GAMES, ...KID_APPS, ...WEB_GAMES].find((x) => x.id === d.game);
  switch (e.type) {
    case 'watch':
      return `<div class="li">${d.thumb ? `<img class="vthumb" src="${esc(d.thumb)}" alt="">` : '<div style="font-size:28px">▶️</div>'}<div class="grow"><div class="t" style="font-size:14px;line-height:1.35">${esc(d.title || 'סרטון')}</div><div class="s">${esc(d.channel || '')} · ${fmtSec(d.seconds)} · ${t}</div></div></div>`;
    case 'game':
      return `<div class="li"><div style="font-size:28px;width:44px;text-align:center">${g ? g.e : '🎮'}</div><div class="grow"><div class="t">${esc(g ? g.n : d.game || 'משחק')}</div><div class="s">${fmtSec(d.seconds)}${d.score ? ' · ⭐ ' + d.score : ''} · ${t}</div></div></div>`;
    case 'speech':
      return `<div class="li"><div style="font-size:28px;width:44px;text-align:center">${esc(d.emoji || '🗣️')}</div><div class="grow"><div class="t">${esc(d.text || '')} ${d.ok ? '<span class="badge ok">✓ הצליח</span>' : '<span class="badge">ניסיון</span>'}</div><div class="s">${d.heard ? 'שמעתי: "' + esc(d.heard) + '" · ' : ''}${t}</div></div></div>`;
    case 'heart':
      return `<div class="li"><div style="font-size:28px;width:44px;text-align:center">💌</div><div class="grow"><div class="t">שלח לב</div><div class="s">${t}</div></div></div>`;
    case 'voice':
      return `<div class="li"><div style="font-size:28px;width:44px;text-align:center">🎤</div><div class="grow"><div class="t">הודעה קולית${d.sec ? ' · ' + d.sec + ' שנ׳' : ''}</div><div class="s">${t}</div></div></div>`;
    default:
      return '';
  }
}
function timeline(evs) {
  if (!evs.length) return '<div class="card empty"><span class="e">🌱</span>עוד אין פעילות. היא תופיע כאן תוך דקה מהשימוש.</div>';
  const groups = {};
  evs.forEach((e) => (groups[dayKey(e.at)] = groups[dayKey(e.at)] || []).push(e));
  return Object.keys(groups).sort().reverse().map((k) => {
    const d = new Date(k + 'T12:00:00');
    const label = k === today() ? 'היום' : k === dayKey(new Date(Date.now() - 86400000).toISOString()) ? 'אתמול' : 'יום ' + DAYS[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
    const rows = groups[k].map(eventRow).filter(Boolean);
    return rows.length ? `<div class="day-h">${label}</div><div class="card tight">${rows.slice(0, 60).join('')}</div>` : '';
  }).join('');
}

// ----- סרטונים -----
// ----- סרטונים: מה הילד רואה, הוספת תוכן, הגדרות -----
const fmtDur = (sec) => {
  sec = +sec || 0;
  if (!sec) return '';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = String(sec % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
const fmtCount = (n) => n == null ? '' : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' מיליון' : n >= 1e3 ? Math.round(n / 1e3) + ' אלף' : String(n);
function videoIdFrom(text) {
  const t = String(text || '').trim();
  const m = t.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || t.match(/^([\w-]{11})$/);
  return m ? m[1] : null;
}
function blockedRegexes(words) {
  const esc2 = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return words.map((w) => { try { return new RegExp('(^|[^\\p{L}\\p{N}])[והבלכמש]?' + esc2(w) + '(?![\\p{L}\\p{N}])', 'iu'); } catch (e) { return null; } }).filter(Boolean);
}
// אותם מסננים כמו באפליקציה של הילד
function filterFeed(c, videos) {
  const s = c.settings;
  const words = blockedRegexes(Array.isArray(s.blockedWords) ? s.blockedWords : DEFAULT_BLOCKED);
  const hidden = new Set((s.hiddenVideos || []).map((h) => h.id || h));
  const out = [], why = { words: 0, kids: 0, shorts: 0, hidden: 0 };
  const seen = new Set();
  for (const v of (s.extraVideos || []).map((x) => Object.assign({ extra: true }, x)).concat(videos)) {
    if (seen.has(v.id)) continue;
    seen.add(v.id);
    if (hidden.has(v.id)) { why.hidden++; continue; }
    if (!v.extra) {
      if (words.some((r) => r.test(v.title))) { why.words++; continue; }
      if (s.kidsOnly && !v.kids) { why.kids++; continue; }
      const short = v.duration > 0 && v.duration <= 60;
      if ((s.shorts === 'none' && short) || (s.shorts === 'only' && !short)) { why.shorts++; continue; }
    }
    out.push(v);
  }
  out.sort((a, b) => (b.extra ? 1 : 0) - (a.extra ? 1 : 0) || String(b.published || '').localeCompare(String(a.published || '')));
  return { list: out, why };
}
function vcard(v, i) {
  return `<div class="vcard ${v.hiddenNow ? 'off' : ''}" data-vi="${i}">
    <div class="th" style="background-image:url('${esc(v.thumb)}')">${v.duration ? `<span class="dur">${fmtDur(v.duration)}</span>` : ''}${v.extra ? '<span class="tag">⭐ הוספתם</span>' : ''}</div>
    <div class="vt">${esc(v.title)}</div><div class="vc ellipsis">${esc(v.channel || '')}</div></div>`;
}
function playerSheet(v, c, opts = {}) {
  const name = esc(c.name);
  sheet(`<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <b style="line-height:1.4;display:block">${esc(v.title)}</b>
    <div class="small muted" style="margin-top:4px">${esc(v.channel || '')}${v.duration ? ' · ' + fmtDur(v.duration) : ''}${v.kids ? ' · 👶 לילדים' : ''}</div>
    ${(c.settings.extraVideos || []).some((x) => x.id === v.id) ? `<div class="small muted" style="margin-top:12px">המדף אצל ${name}:</div><div class="chips" style="margin-top:6px">${SHELVES.map(([k, l]) => `<button class="chip-btn ${((c.settings.extraVideos.find((x) => x.id === v.id) || {}).shelf || 'picks') === k ? 'on' : ''}" data-shelf="${k}">${l}</button>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">
      ${opts.add ? `<button class="btn small" id="pa">＋ הוספה ל${name}</button>` : ''}
      ${opts.hide ? `<button class="btn secondary small" id="ph">🚫 להסתיר מ${name}</button>` : ''}
      <button class="btn secondary small" id="po">↗ ביוטיוב</button>
    </div>`, (el, close) => {
    if ($('#pa')) $('#pa').onclick = () => { close(); opts.add(v); };
    if ($('#ph')) $('#ph').onclick = () => { close(); opts.hide(v); };
    $('#po').onclick = () => { const u = 'https://www.youtube.com/watch?v=' + v.id; if (A.openUrl) A.openUrl(u); else window.open(u, '_blank'); };
    $$('[data-shelf]', el).forEach((b) => b.onclick = () => {
      const list = (c.settings.extraVideos || []).map((x) => (x.id === v.id ? Object.assign({}, x, { shelf: b.dataset.shelf }) : x));
      setS(c, 'extraVideos', list);
      $$('[data-shelf]', el).forEach((x) => x.classList.toggle('on', x === b));
      toast('הועבר למדף ' + b.textContent);
    });
  });
}
const SHELVES = [['moto', '🏍️ אופנועים'], ['songs', '🎵 שירים'], ['animals', '🐾 חיות'], ['vehicles', '🚚 כלי רכב'], ['learn', '📚 לומדים'], ['kids', '📺 ערוצי ילדים'], ['picks', '⭐ נבחרים']];
function addExtraVideo(c, v) {
  const s = c.settings;
  const list = (s.extraVideos || []).filter((x) => x.id !== v.id);
  list.unshift({ id: v.id, title: v.title, channel: v.channel, thumb: v.thumb, duration: v.duration || 0, published: v.published || '' });
  setS(c, 'extraVideos', list.slice(0, 200));
  setS(c, 'hiddenVideos', (s.hiddenVideos || []).filter((h) => (h.id || h) !== v.id));
  toast('נוסף לפיד של ' + c.name + ' ⭐');
}
function hideVideo(c, v) {
  const s = c.settings;
  const list = (s.hiddenVideos || []).filter((h) => (h.id || h) !== v.id);
  list.unshift({ id: v.id, title: v.title, thumb: v.thumb });
  setS(c, 'hiddenVideos', list.slice(0, 500));
  setS(c, 'extraVideos', (s.extraVideos || []).filter((x) => x.id !== v.id));
  toast('הוסתר מ' + c.name);
}
async function loadFeed(c, force) {
  S.feed = S.feed || {};
  const chans = (c.settings.channels || []).filter((ch) => ch.uploads);
  const sig = chans.map((ch) => ch.id).join(',');
  const f = S.feed[c.id];
  if (!force && f && f.sig === sig && Date.now() - f.at < 15 * 60000) return f;
  const r = chans.length ? await yt({ action: 'videos', pages: 2, channels: chans.map((ch) => ({ id: ch.id, uploads: ch.uploads, title: ch.title })) }) : { videos: [] };
  return (S.feed[c.id] = { sig, at: Date.now(), videos: r.videos || [], errors: r.errors || [] });
}
async function channelPreview(c, x, onAdd) {
  sheet(`<div class="row" style="gap:12px;align-items:center"><img class="ch-thumb" src="${esc(x.thumb)}" alt=""><div class="grow"><b>${esc(x.title)}</b>
      <div class="small muted">${x.subs != null ? fmtCount(x.subs) + ' מנויים · ' : ''}${x.videos ? fmtCount(x.videos) + ' סרטונים' : ''}</div></div></div>
    <div id="cpv" style="margin-top:12px"><div class="spinner" style="margin:24px auto"></div></div>
    ${onAdd ? '<button class="btn" id="cpa" style="margin-top:12px">＋ הוספת הערוץ</button>' : ''}`, async (el, close) => {
    if ($('#cpa')) $('#cpa').onclick = () => { close(); onAdd(); };
    try {
      const ch = x.uploads ? x : (await yt({ action: 'resolve', id: x.id })).channel;
      if (!ch) throw { message: 'הערוץ לא נמצא' };
      const r = await yt({ action: 'videos', pages: 1, channels: [{ id: ch.id, uploads: ch.uploads, title: ch.title }] });
      const vids = (r.videos || []).sort((a, b) => String(b.published).localeCompare(String(a.published))).slice(0, 12);
      const box = $('#cpv');
      if (!box) return;
      box.innerHTML = vids.length ? `<div class="small muted" style="margin-bottom:8px">הסרטונים האחרונים בערוץ (לחיצה לצפייה):</div><div class="vgrid">${vids.map(vcard).join('')}</div>` : '<div class="empty">אין סרטונים שאפשר לנגן</div>';
      $$('[data-vi]', box).forEach((b) => b.onclick = () => playerSheet(vids[+b.dataset.vi], c, {}));
    } catch (e) { const box = $('#cpv'); if (box) box.innerHTML = `<div class="err">${esc(errText(e))}</div>`; }
  });
}

TAB.videos = (c, el) => {
  S.vmode = S.vmode || {};
  const mode = S.vmode[c.id] || 'feed';
  el.innerHTML = `${seg('vmode', [['feed', '👀 מה רואים'], ['add', '➕ הוספה'], ['set', '⚙️ הגדרות']], mode)}<div id="vb" style="margin-top:14px"></div>`;
  onSeg(el, 'vmode', (v) => { S.vmode[c.id] = v; TAB.videos(c, el); });
  VTAB[mode](c, $('#vb', el), el);
};
const VTAB = {};

VTAB.feed = async (c, el, root) => {
  const s = c.settings;
  if (s.videos === false) {
    el.innerHTML = `<div class="empty"><span class="e">📺</span>הסרטונים כבויים ל${esc(c.name)}. אפשר להפעיל ב"⚙️ הגדרות".</div>`;
    return;
  }
  el.innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
  let f;
  try { f = await loadFeed(c); } catch (e) { el.innerHTML = `<div class="err">${esc(errText(e))}</div>`; return; }
  if (!el.isConnected) return;
  const { list, why } = filterFeed(c, f.videos);
  const chans = s.channels || [];
  S.vfilter = S.vfilter || {};
  const sel = S.vfilter[c.id] || 'all';
  const shown = sel === 'all' ? list : sel === 'extra' ? list.filter((v) => v.extra) : list.filter((v) => !v.extra && v.channelId === sel);
  const filtered = why.words + why.kids + why.shorts;
  S.vpage = S.vpage || {};
  const limit = S.vpage[c.id] || 30;
  if (!list.length) {
    el.innerHTML = `<div class="empty"><span class="e">📺</span>עוד אין סרטונים בפיד של ${esc(c.name)}.<br>הוסיפו ערוצים או סרטונים ב"➕ הוספה".</div>`;
    return;
  }
  el.innerHTML = `
    <div class="card small" style="line-height:1.7">
      <b>${list.length}</b> סרטונים בפיד של ${esc(c.name)}, מ-${chans.length} ערוצים${(s.extraVideos || []).length ? ` ו-${s.extraVideos.length} שהוספתם` : ''}.
      ${filtered ? `<br><span class="muted">${filtered} סוננו (${[why.words && why.words + ' מילים חסומות', why.shorts && why.shorts + ' לפי אורך', why.kids && why.kids + ' לא לילדים'].filter(Boolean).join(', ')})</span>` : ''}
      ${why.hidden ? `<br><span class="muted">${why.hidden} הוסתרו על ידיכם</span>` : ''}
      <div class="muted" style="margin-top:4px">באפליקציה הסדר מתערבב בכל כניסה. כאן מוצגים החדשים קודם.</div>
    </div>
    <div class="chips hscroll" style="margin:4px 0 12px">
      <button class="chip-btn ${sel === 'all' ? 'on' : ''}" data-f="all">הכל</button>
      ${(s.extraVideos || []).length ? `<button class="chip-btn ${sel === 'extra' ? 'on' : ''}" data-f="extra">⭐ שהוספתם</button>` : ''}
      ${chans.map((ch) => `<button class="chip-btn ${sel === ch.id ? 'on' : ''}" data-f="${esc(ch.id)}">${esc(ch.title)}</button>`).join('')}
    </div>
    <div class="vgrid">${shown.slice(0, limit).map(vcard).join('')}</div>
    ${shown.length > limit ? `<button class="btn secondary" id="more" style="margin-top:14px">עוד סרטונים (${shown.length - limit})</button>` : ''}
    <button class="btn secondary small" id="rf" style="margin-top:12px">🔄 רענון</button>`;
  const visible = shown.slice(0, limit);
  $$('[data-f]', el).forEach((b) => b.onclick = () => { S.vfilter[c.id] = b.dataset.f; S.vpage[c.id] = 30; VTAB.feed(c, el, root); });
  $$('[data-vi]', el).forEach((b) => b.onclick = () => {
    const v = visible[+b.dataset.vi];
    playerSheet(v, c, { hide: (vv) => { hideVideo(c, vv); VTAB.feed(c, el, root); } });
  });
  if ($('#more', el)) $('#more', el).onclick = () => { S.vpage[c.id] = limit + 30; VTAB.feed(c, el, root); };
  $('#rf', el).onclick = async () => { el.innerHTML = '<div class="spinner" style="margin:30px auto"></div>'; try { await loadFeed(c, true); } catch (e) {} VTAB.feed(c, el, root); };
};

VTAB.add = (c, el, root) => {
  const s = c.settings;
  S.addmode = S.addmode || 'ch';
  const chans = s.channels || [];
  const extra = s.extraVideos || [];
  el.innerHTML = `
    ${seg('am', [['ch', '📺 ערוצים'], ['vid', '🎬 סרטון בודד']], S.addmode)}
    <div class="card" style="margin-top:12px">
      <div class="row"><input class="input grow" id="q" placeholder="${S.addmode === 'ch' ? 'חיפוש ערוץ...' : 'חיפוש סרטון או הדבקת קישור מיוטיוב'}" maxlength="200"><button class="btn small" id="qb">חיפוש</button></div>
      <div class="chips" style="margin-top:10px">${(S.addmode === 'ch' ? SEARCH_TIPS : VIDEO_TIPS).map((t) => `<button class="chip-btn" data-tip="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div id="res"></div>
    </div>
    ${S.addmode === 'ch' ? `
      <div class="section-title">✅ ערוצים מאושרים (${chans.length})</div>
      <div class="card tight">${chans.map((ch, i) => `<div class="li"><img class="ch-thumb" src="${esc(ch.thumb)}" alt=""><div class="grow t ellipsis">${esc(ch.title)}</div>
        <button class="chip-btn" data-pv="${i}">👀</button><button class="chip-btn" data-rm="${i}">הסרה</button></div>`).join('') || '<div class="empty"><span class="e">📺</span>עוד אין ערוצים</div>'}</div>
      <div class="small muted" style="margin:10px 4px;line-height:1.6">לפני שמוסיפים, לחצו 👀 כדי לראות את הסרטונים האחרונים של הערוץ. כל יום נכנסים לפיד הסרטונים החדשים מהערוצים המאושרים.</div>`
    : `
      <div class="section-title">⭐ סרטונים שהוספתם (${extra.length})</div>
      <div class="card tight">${extra.map((v, i) => `<div class="li"><img class="vthumb" src="${esc(v.thumb)}" alt="" data-xp="${i}"><div class="grow" data-xp="${i}"><div class="t ellipsis2">${esc(v.title)}</div><div class="s ellipsis">${esc(v.channel || '')}${v.duration ? ' · ' + fmtDur(v.duration) : ''}</div></div>
        <button class="chip-btn" data-xr="${i}">הסרה</button></div>`).join('') || '<div class="empty"><span class="e">🎬</span>אפשר להוסיף סרטון מסוים, למשל שיר שהוא אוהב, גם בלי כל הערוץ.</div>'}</div>`}`;
  onSeg(el, 'am', (v) => { S.addmode = v; VTAB.add(c, el, root); });
  const res = $('#res', el);
  const doSearch = async (q) => {
    if (!q) return;
    res.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
    try {
      if (S.addmode === 'ch') {
        const list = (await yt({ action: 'search', q })).channels || [];
        res.innerHTML = list.length ? `<div style="margin:12px -16px 0">${list.map((x, i) => {
          const has = (s.channels || []).some((ch) => ch.id === x.id);
          return `<div class="li"><img class="ch-thumb" src="${esc(x.thumb)}" alt="" data-cp="${i}"><div class="grow" data-cp="${i}"><div class="t ellipsis">${esc(x.title)}</div>
            <div class="s">${x.subs != null ? fmtCount(x.subs) + ' מנויים · ' : ''}${x.videos ? fmtCount(x.videos) + ' סרטונים' : ''}</div><div class="s ellipsis">${esc(x.description || '')}</div></div>
            <button class="chip-btn" data-cp="${i}">👀</button>
            <button class="chip-btn ${has ? '' : 'on'}" data-add="${i}" ${has ? 'disabled' : ''}>${has ? '✓' : '＋'}</button></div>`;
        }).join('')}</div>` : '<div class="empty">לא נמצאו ערוצים</div>';
        const addCh = async (x, b) => {
          if (b) { b.disabled = true; b.textContent = '...'; }
          try {
            const rr = await yt({ action: 'resolve', id: x.id });
            if (!rr.channel) throw { message: 'הערוץ לא נמצא' };
            const list2 = s.channels || [];
            if (!list2.some((ch) => ch.id === rr.channel.id)) list2.push(rr.channel);
            setS(c, 'channels', list2);
            if (S.feed) delete S.feed[c.id];
            toast('נוסף: ' + rr.channel.title);
            VTAB.add(c, el, root);
          } catch (e) { if (b) { b.disabled = false; b.textContent = '＋'; } toast(errText(e)); }
        };
        $$('[data-add]', res).forEach((b) => b.onclick = () => addCh(list[+b.dataset.add], b));
        $$('[data-cp]', res).forEach((b) => b.onclick = () => {
          const x = list[+b.dataset.cp];
          const has = (s.channels || []).some((ch) => ch.id === x.id);
          channelPreview(c, x, has ? null : () => addCh(x));
        });
      } else {
        const id = videoIdFrom(q);
        let list;
        if (id) { const r = await yt({ action: 'video', id }); list = r.video ? [r.video] : []; if (r.video && r.video.playable === false) { res.innerHTML = '<div class="err">את הסרטון הזה אי אפשר לנגן בתוך אפליקציות (בעל הסרטון חסם).</div>'; return; } }
        else list = (await yt({ action: 'search_videos', q })).videos || [];
        res.innerHTML = list.length ? `<div style="margin:12px -16px 0">${list.map((v, i) => {
          const has = (s.extraVideos || []).some((x) => x.id === v.id);
          return `<div class="li"><img class="vthumb" src="${esc(v.thumb)}" alt="" data-vp="${i}"><div class="grow" data-vp="${i}"><div class="t ellipsis2">${esc(v.title)}</div>
            <div class="s ellipsis">${esc(v.channel || '')}${v.duration ? ' · ' + fmtDur(v.duration) : ''}${v.kids ? ' · 👶' : ''}</div></div>
            <button class="chip-btn ${has ? '' : 'on'}" data-va="${i}" ${has ? 'disabled' : ''}>${has ? '✓' : '＋'}</button></div>`;
        }).join('')}</div>` : '<div class="empty">לא נמצאו סרטונים</div>';
        const addV = (v) => { addExtraVideo(c, v); VTAB.add(c, el, root); };
        $$('[data-va]', res).forEach((b) => b.onclick = () => addV(list[+b.dataset.va]));
        $$('[data-vp]', res).forEach((b) => b.onclick = () => {
          const v = list[+b.dataset.vp];
          const has = (s.extraVideos || []).some((x) => x.id === v.id);
          playerSheet(v, c, has ? {} : { add: addV });
        });
      }
    } catch (e) { res.innerHTML = `<div class="err">${esc(errText(e))}</div>`; }
  };
  $('#qb', el).onclick = () => doSearch($('#q', el).value.trim());
  $('#q', el).onkeydown = (e) => { if (e.key === 'Enter') doSearch(e.target.value.trim()); };
  $('#q', el).addEventListener('paste', () => setTimeout(() => { if (S.addmode === 'vid' && videoIdFrom($('#q', el).value)) doSearch($('#q', el).value.trim()); }, 50));
  $$('[data-tip]', el).forEach((b) => b.onclick = () => { $('#q', el).value = b.dataset.tip; doSearch(b.dataset.tip); });
  $$('[data-rm]', el).forEach((b) => b.onclick = () => { const l = s.channels || []; l.splice(+b.dataset.rm, 1); setS(c, 'channels', l); if (S.feed) delete S.feed[c.id]; VTAB.add(c, el, root); });
  $$('[data-pv]', el).forEach((b) => b.onclick = () => channelPreview(c, (s.channels || [])[+b.dataset.pv], null));
  $$('[data-xr]', el).forEach((b) => b.onclick = () => { const l = s.extraVideos || []; l.splice(+b.dataset.xr, 1); setS(c, 'extraVideos', l); VTAB.add(c, el, root); });
  $$('[data-xp]', el).forEach((b) => b.onclick = () => playerSheet((s.extraVideos || [])[+b.dataset.xp], c, {}));
};

VTAB.set = (c, el, root) => {
  const s = c.settings;
  const blocked = Array.isArray(s.blockedWords) ? s.blockedWords : DEFAULT_BLOCKED;
  const hidden = s.hiddenVideos || [];
  el.innerHTML = `
    <div class="card tight">${sw('vid', s.videos !== false, '📺 סרטונים פעילים', 'הלחצן "סרטונים" במסך של הילד')}</div>
    <div class="section-title">🎬 סוג הסרטונים</div>
    <div class="card">
      ${seg('shorts', [['all', 'הכל'], ['none', 'בלי קצרים'], ['only', 'רק קצרים (רילס)']], s.shorts || 'all')}
      <div style="margin:6px -16px -10px">${sw('kids', !!s.kidsOnly, '👶 רק סרטונים שמסומנים "לילדים"', 'יוטיוב מסמן סרטונים שהיוצר הגדיר כתוכן לילדים')}</div>
    </div>
    <div class="section-title">🖼️ גודל התמונות</div>
    <div class="card">${seg('cols', [['1', 'ענק (אחת בשורה)'], ['2', 'גדול'], ['3', 'רגיל']], s.videoColumns || 1)}
      <div class="small muted" style="margin-top:8px">בטאבלט "ענק" מוצג אוטומטית בשתי עמודות.</div></div>
    <div class="section-title">📚 מדפים (לשוניות עם תמונה אצל הילד)</div>
    <div class="card tight">${(s.channels || []).map((ch, i) => `<div class="li"><div class="grow t ellipsis2">${esc(ch.title)}</div>
      <select class="input" style="width:auto;padding:6px 8px" data-chs="${i}">${SHELVES.map(([k, l]) => `<option value="${k}" ${(ch.shelf || 'kids') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('') || '<div class="empty">אין ערוצים</div>'}
      <div class="small muted" style="padding:8px 16px 12px;line-height:1.5">סרטונים שהוספתם אחד-אחד: לוחצים על הסרטון ב"👀 מה רואים" ובוחרים מדף.</div></div>
    <div class="section-title">🚫 מילים חסומות בכותרת ${Array.isArray(s.blockedWords) ? '' : '<span class="badge">ברירת מחדל</span>'}</div>
    <div class="card">
      <div class="chips" id="bw">${blocked.map((w, i) => `<span class="chip">${esc(w)}<button data-bw="${i}" aria-label="הסרה">✕</button></span>`).join('')}</div>
      <div class="row" style="margin-top:12px"><input class="input grow" id="nw" placeholder="מילה לחסימה" maxlength="30"><button class="btn small" id="addw">הוספה</button></div>
      <button class="btn secondary small" id="resetw" style="margin-top:10px">החזרה לרשימת ברירת המחדל</button>
    </div>
    <div class="section-title">🙈 סרטונים מוסתרים (${hidden.length})</div>
    <div class="card tight">${hidden.map((h, i) => `<div class="li"><img class="vthumb" src="${esc(h.thumb || '')}" alt=""><div class="grow t ellipsis2">${esc(h.title || h.id || h)}</div><button class="chip-btn" data-un="${i}">החזרה</button></div>`).join('') || '<div class="empty">אין. ב"👀 מה רואים" אפשר להסתיר סרטון מסוים.</div>'}</div>`;
  $('#vid', el).onchange = (e) => setS(c, 'videos', e.target.checked);
  $('#kids', el).onchange = (e) => setS(c, 'kidsOnly', e.target.checked);
  onSeg(el, 'shorts', (v) => setS(c, 'shorts', v));
  onSeg(el, 'cols', (v) => setS(c, 'videoColumns', +v));
  $$('[data-chs]', el).forEach((sel) => sel.onchange = () => {
    const list = (s.channels || []).map((ch, i) => (i === +sel.dataset.chs ? Object.assign({}, ch, { shelf: sel.value }) : ch));
    setS(c, 'channels', list);
    toast('נשמר');
  });
  const words = blocked.slice();
  $$('[data-bw]', el).forEach((b) => b.onclick = () => { words.splice(+b.dataset.bw, 1); setS(c, 'blockedWords', words); VTAB.set(c, el, root); });
  $('#addw', el).onclick = () => {
    const w = $('#nw', el).value.trim();
    if (!w) return;
    if (!words.includes(w)) words.push(w);
    setS(c, 'blockedWords', words);
    VTAB.set(c, el, root);
  };
  $('#resetw', el).onclick = () => { delete s.blockedWords; scheduleSave(c); VTAB.set(c, el, root); };
  $$('[data-un]', el).forEach((b) => b.onclick = () => { const l = hidden.slice(); l.splice(+b.dataset.un, 1); setS(c, 'hiddenVideos', l); VTAB.set(c, el, root); });
};

// ----- משחקים ולימוד -----
TAB.play = (c, el) => {
  const s = c.settings;
  const enabled = Array.isArray(s.games) ? s.games : ALL_GAME_IDS.slice();
  const cur = curriculum();
  const cats = cur.categories || [];
  const chosen = s.learn?.cats || [];
  const mic = A.micGranted();
  el.innerHTML = `
    <div class="card tight">${sw('gon', s.gamesOn !== false, '🎮 משחקים', 'הלחצן "משחקים" במסך של הילד')}</div>
    <div class="card tight">${GAMES.map((g) => sw('g_' + g.id, enabled.includes(g.id), `${g.e} ${g.n}`, g.d)).join('')}</div>
    <div class="section-title">🕹️ משחקים גדולים</div>
    <div class="small muted" style="margin:-4px 4px 10px;line-height:1.6">נפתחים מעצמם מהגיל שכתוב ליד כל משחק${c.birth_year ? ` (${esc(c.name)} ${c.settings.gender === 'f' ? 'בת' : 'בן'} ${childAge(c)})` : ''}. אפשר להדליק לפני הגיל או לכבות.</div>
    <div class="card tight">${WEB_GAMES.map((g) => sw('wg_' + g.id, webOn(c, g), `${g.e} ${g.n} <span class="badge${childAge(c) >= g.age ? ' ok' : ''}">מגיל ${g.age}</span>`, g.d)).join('')}</div>
    <div class="section-title">📱 אפליקציות במסך הבית</div>
    <div class="card tight">${KID_APPS.map((a) => sw('ap_' + a.id, !(s.appsOff || []).includes(a.id), `${a.e} ${a.n}`, a.d)).join('')}${sw('wfo', !!s.kidWifiOff, '📵 הילד יכול גם לכבות אינטרנט', 'בלי אינטרנט לא רואים את הטאבלט ולא מגדירים אותו מרחוק. כבוי = הילד רק מדליק')}</div>
    <div class="section-title">🗣️ מילים ודיבור</div>
    <div class="card tight">${sw('won', s.words !== false, '🗣️ מילים ודיבור', 'הלחצן "מדברים" במסך של הילד')}${WORD_GAMES.map((g) => sw('g_' + g.id, enabled.includes(g.id), `${g.e} ${g.n}`, g.d)).join('')}</div>
    <div class="card">
      <label class="f" style="margin-top:0">רמה</label>
      ${seg('lvl', [['1', 'מילים'], ['2', '+ משפטים קצרים'], ['3', 'הכל']], s.learn?.level || 1)}
      <label class="f">ניסוח המשפטים</label>
      ${seg('gnd', [['m', '👦 בן'], ['f', '👧 בת']], s.gender || 'm')}
      <label class="f">נושאים ${chosen.length ? '' : '<span class="badge">כולם</span>'}</label>
      <div class="chips">${cats.map((k) => `<button class="chip-btn ${chosen.includes(k.id) ? 'on' : ''}" data-cat="${esc(k.id)}">${esc(k.emoji)} ${esc(k.title)}${k.id === 'tongue' ? ' <span class="badge">מגיל 5</span>' : ''}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:10px">${(cur.items || []).length} מילים ומשפטים מוקלטים. בלי בחירה, כל הנושאים פתוחים.</div>
    </div>
    ${slpTips(c)}
    <div class="card"><div class="row"><div class="grow"><b>🎤 מיקרופון בטלפון הזה</b><div class="small muted">${mic ? 'מאושר ✓ הטלפון יקשיב לילד וייתן כוכבים' : 'לא מאושר. בלי מיקרופון הילד שומע וחוזר, בלי בדיקה'}</div></div>${mic ? '' : '<button class="chip-btn on" id="mic">אישור</button>'}</div>
      <div class="small muted" style="margin-top:8px">בטאבלט של הילד מאשרים את המיקרופון במסך "הורים" שבו.</div></div>`;
  $('#gon', el).onchange = (e) => setS(c, 'gamesOn', e.target.checked);
  KID_APPS.forEach((a) => {
    $('#ap_' + a.id, el).onchange = (e) => {
      const off = (s.appsOff || []).filter((x) => x !== a.id);
      if (!e.target.checked) off.push(a.id);
      setS(c, 'appsOff', off);
    };
  });
  $('#wfo', el).onchange = (e) => setS(c, 'kidWifiOff', e.target.checked);
  $('#won', el).onchange = (e) => setS(c, 'words', e.target.checked);
  WEB_GAMES.forEach((g) => { $('#wg_' + g.id, el).onchange = (e) => setS(c, 'webGames.' + g.id, e.target.checked); });
  [...GAMES, ...WORD_GAMES].forEach((g) => {
    $('#g_' + g.id, el).onchange = (e) => {
      const list = (Array.isArray(s.games) ? s.games : ALL_GAME_IDS.slice()).filter((x) => x !== g.id);
      if (e.target.checked) list.push(g.id);
      setS(c, 'games', list);
    };
  });
  onSeg(el, 'lvl', (v) => setS(c, 'learn.level', +v));
  onSeg(el, 'gnd', (v) => setS(c, 'gender', v));
  $$('[data-cat]', el).forEach((b) => b.onclick = () => {
    const list = (s.learn?.cats || []).slice();
    const i = list.indexOf(b.dataset.cat);
    if (i >= 0) list.splice(i, 1); else list.push(b.dataset.cat);
    setS(c, 'learn.cats', list);
    TAB.play(c, el);
  });
  if ($('#mic', el)) $('#mic', el).onclick = () => A.requestMic();
};

// ----- זמן -----
TAB.time = (c, el) => {
  const s = c.settings;
  const bt = s.bedtime || { on: false, from: '19:30', to: '07:00' };
  const used = S.st.usage_today?.[c.id] || 0;
  const lim = s.dailyLimit || 0;
  const skip = bt.skipDay === today();
  el.innerHTML = `
    <div class="card">
      <div class="row"><div class="grow"><div class="t" style="font-weight:800">היום: ${fmtMin(used)}</div>
      <div class="small muted">${lim ? 'מגבלה: ' + fmtMin(lim) + (extraToday(c) ? ' + ' + extraToday(c) + ' דק׳ בונוס' : '') : 'אין מגבלה יומית'}</div></div></div>
      <div class="row wrap" style="margin-top:12px"><button class="chip-btn" data-x="15">＋15 דק׳</button><button class="chip-btn" data-x="30">＋30 דק׳</button><button class="chip-btn" data-x="60">＋שעה</button><button class="chip-btn" data-x="0">ביטול בונוס</button></div>
    </div>
    <div class="section-title">⏳ זמן מסך יומי</div>
    <div class="card"><div class="chips">${[[0, 'ללא'], [30, '30 דק׳'], [45, '45 דק׳'], [60, 'שעה'], [90, 'שעה וחצי'], [120, 'שעתיים'], [180, '3 שעות']].map(([v, l]) => `<button class="chip-btn ${lim === v ? 'on' : ''}" data-lim="${v}">${l}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:10px">כשנגמר הזמן, הילד רואה מסך "נגמר הזמן להיום" עם הדמות ישנה. הספירה משותפת לכל המכשירים של הילד.</div>
      <div class="small" style="margin-top:8px;line-height:1.5">💡 ההמלצה של איגוד רופאי הילדים האמריקאי (AAP) ושל ארגון הבריאות העולמי לגילאי 2–5: עד שעה ביום, ועדיף לצפות יחד ולדבר על מה שרואים.</div></div>
    <div class="section-title">🌙 שעת שינה</div>
    <div class="card">
      <div style="margin:-10px -16px 0">${sw('bon', bt.on, 'שעת שינה פעילה', 'בשעות האלה המכשיר מציג "לילה טוב"')}</div>
      <div class="row" style="margin-top:10px"><div class="grow"><label class="f">מ-</label><input class="input" type="time" id="bf" value="${esc(bt.from)}"></div><div class="grow"><label class="f">עד</label><input class="input" type="time" id="bto" value="${esc(bt.to)}"></div></div>
      <button class="btn secondary small" id="skip" style="margin-top:12px">${skip ? '↩ החזרת שעת השינה להיום' : '🎉 ביטול שעת השינה להיום בלבד'}</button>
    </div>
    <div class="section-title">👀 הפסקה לעיניים</div>
    <div class="card"><div class="chips">${[[0, 'ללא'], [15, 'כל 15 דק׳'], [20, 'כל 20 דק׳'], [30, 'כל 30 דק׳'], [45, 'כל 45 דק׳']].map(([v, l]) => `<button class="chip-btn ${(s.breakEvery || 0) === v ? 'on' : ''}" data-brk="${v}">${l}</button>`).join('')}</div>
      <div class="small muted" style="margin-top:10px">אחרי זמן רצוף, הפסקה של 2 דקות עם תרגיל קטן לעיניים.</div></div>`;
  $$('[data-x]', el).forEach((b) => b.onclick = async () => {
    try {
      const r = await rpc('give_extra', { p_token: token(), p_child_id: c.id, p_day: today(), p_minutes: +b.dataset.x });
      Object.assign(c, r);
      toast(+b.dataset.x ? 'נוסף ✓' : 'בוטל ✓');
      TAB.time(c, el);
    } catch (e) { toast(errText(e)); }
  });
  $$('[data-lim]', el).forEach((b) => b.onclick = () => { setS(c, 'dailyLimit', +b.dataset.lim); TAB.time(c, el); });
  $$('[data-brk]', el).forEach((b) => b.onclick = () => { setS(c, 'breakEvery', +b.dataset.brk); TAB.time(c, el); });
  const saveBt = () => setS(c, 'bedtime', Object.assign({}, s.bedtime || {}, { on: $('#bon', el).checked, from: $('#bf', el).value || '19:30', to: $('#bto', el).value || '07:00' }));
  $('#bon', el).onchange = saveBt;
  $('#bf', el).onchange = saveBt;
  $('#bto', el).onchange = saveBt;
  $('#skip', el).onclick = () => {
    const b = Object.assign({ on: false, from: '19:30', to: '07:00' }, s.bedtime || {});
    b.skipDay = skip ? '' : today();
    setS(c, 'bedtime', b);
    TAB.time(c, el);
  };
};

// ----- פרופיל -----
TAB.profile = (c, el) => {
  const years = [];
  for (let y = new Date().getFullYear(); y >= new Date().getFullYear() - 14; y--) years.push(y);
  el.innerHTML = `<div class="card">
      <div class="center">${avatar(c, 'lg')}</div>
      <label class="f">שם</label><input class="input" id="nm" value="${esc(c.name)}" maxlength="24">
      <label class="f">דמות</label><div class="emoji-grid">${AVATARS.map((a) => `<button data-a="${a}" class="${a === c.avatar ? 'on' : ''}">${a}</button>`).join('')}</div>
      <label class="f">צבע</label><div class="swatches">${COLORS.map((x) => `<button data-c="${x}" style="background:${x}" class="${x === c.color ? 'on' : ''}"></button>`).join('')}</div>
      <label class="f">שנת לידה</label><select class="input" id="by"><option value="">לא צוין</option>${years.map((y) => `<option ${y === c.birth_year ? 'selected' : ''}>${y}</option>`).join('')}</select>
    </div>
    <button class="btn danger" id="del">מחיקת הפרופיל של ${esc(c.name)}</button>`;
  $('#nm', el).onchange = (e) => { const v = e.target.value.trim(); if (v) { c.name = v; scheduleSave(c); topbar({ title: `${esc(c.avatar)} ${esc(c.name)}`, sub: esc(ageText(c)), back: true }); } };
  $$('[data-a]', el).forEach((b) => b.onclick = () => { c.avatar = b.dataset.a; scheduleSave(c); render(); });
  $$('[data-c]', el).forEach((b) => b.onclick = () => { c.color = b.dataset.c; scheduleSave(c); render(); });
  $('#by', el).onchange = (e) => { c.birth_year = e.target.value ? +e.target.value : null; scheduleSave(c); };
  $('#del', el).onclick = async () => {
    if (await confirmBox(`למחוק את ${c.name}?`, 'כל ההגדרות וההיסטוריה של הילד יימחקו. אי אפשר לבטל.', 'מחיקה', true)) {
      try { await rpc('delete_child', { p_token: token(), p_child_id: c.id }); toast('נמחק'); await refresh(true); replace('home'); }
      catch (e) { toast(errText(e)); }
    }
  };
};

// ---------- המשפחה והגדרות ----------
VIEWS.family = () => {
  const st = S.st;
  const boot = (() => { try { return JSON.parse(A.boot()); } catch (e) { return S.boot; } })();
  topbar({ title: '⚙️ המשפחה', back: true });
  app().innerHTML = `
    ${pushSection()}
    <div class="card"><label class="f" style="margin-top:0">שם המשפחה</label>
      <div class="row"><input class="input grow" id="fn" value="${esc(st.family?.name)}" maxlength="40"><button class="btn small" id="sfn">שמירה</button></div></div>
    <div class="section-title">👥 הורים</div>
    <div class="card tight">${(st.parents || []).map((p) => `<div class="li"><div style="font-size:26px">🧑</div><div class="grow"><div class="t">${esc(p.name)}${p.id === st.me?.id ? ' <span class="badge">אני</span>' : ''}</div><div class="s">נראה ${ago(p.last_seen)}</div></div></div>`).join('')}</div>
    <button class="btn" id="addme">📱 חיבור מכשיר נוסף שלי (QR)</button>
    <button class="btn secondary" id="addp">＋ הוספת הורה</button>
    <div class="section-title">👤 החשבון שלי</div>
    <div class="card tight"><div class="li click" id="acct"><div style="font-size:26px">🔐</div><div class="grow"><div class="t">שם משתמש וסיסמה</div><div class="s" id="acct_s">בודק...</div></div><span class="muted">›</span></div></div>
    <div class="section-title">🔢 קוד הורים</div>
    <div class="card"><div class="row"><input class="input code-input grow" id="p1" type="password" inputmode="numeric" maxlength="8" placeholder="קוד חדש"></div>
      <div class="row" style="margin-top:10px"><input class="input code-input grow" id="p2" type="password" inputmode="numeric" maxlength="8" placeholder="שוב"></div>
      <button class="btn small" id="sp" style="margin-top:12px">החלפת קוד</button>
      <div class="small muted" style="margin-top:8px">הקוד מתעדכן בכל המכשירים של המשפחה תוך דקה.</div></div>
    ${WEB() ? webInstallCard() : `<div class="section-title">📱 הטלפון הזה</div>
    <div class="card tight">
      ${sw('lock', boot.kidLock, '🔒 נעילת מסך במצב ילד', 'הילד לא יכול לצאת מ"הטלוויזיה שלי"')}
      <div class="li"><div class="grow"><div class="t">🎤 מיקרופון</div><div class="s">${boot.mic ? 'מאושר ✓' : 'לא מאושר'}</div></div>${boot.mic ? '' : '<button class="chip-btn on" id="mic">אישור</button>'}</div>
      <div class="li click" id="sec"><div class="grow"><div class="t">🛡️ "בקש קוד לפני ביטול הצמדה"</div><div class="s">מומלץ להפעיל בהגדרות הטלפון: אבטחה ← הצמדת אפליקציה</div></div><span class="muted">›</span></div>
      ${boot.isOwner ? '<div class="li click" id="apps"><div class="grow"><div class="t">📲 אפליקציות מותרות</div><div class="s">מצב Device Owner</div></div><span class="muted">›</span></div>' : ''}
    </div>`}
    ${managedSection()}${screenAccessSection()}
    ${updateSection()}
    ${boot.fromKid ? '<button class="btn" id="kid">↩ חזרה לילד</button><button class="btn secondary" id="exit">🚪 יציאה ממצב ילד</button>' : ''}
    <div class="section-title">🔐 קוד שחזור</div>
    <div class="card"><div class="small muted" style="line-height:1.6">אם תחליפו טלפון, הקוד הזה מחזיר את הגישה למשפחה. שמרו אותו במקום בטוח ואל תשלחו אותו לאף אחד.</div>
      <div id="rc" class="hidden" style="direction:ltr;font-family:monospace;background:#F4EFFA;border-radius:14px;padding:12px;margin-top:10px;word-break:break-all;font-size:13px">${esc(token())}</div>
      <div class="row" style="margin-top:10px"><button class="btn secondary small grow" id="show">👁️ הצגה</button><button class="btn secondary small grow" id="cpy">📋 העתקה</button></div></div>
    <div class="section-title">ℹ️ על האפליקציה</div>
    <div class="card tight"><div class="li click" id="credits"><div style="font-size:26px">📷</div><div class="grow"><div class="t">קרדיטים לתמונות ולקולות</div><div class="s">התמונות וקולות החיות, מוויקישיתוף ברישיונות חופשיים</div></div><span class="muted">›</span></div></div>
    <div class="card small muted" style="line-height:1.7">${WEB() ? 'גרסת דפדפן' : 'גרסה ' + esc(boot.version)} · מסונכרן לענן<br>
      סרטונים מגיעים רק מהערוצים ומהסרטונים שאישרתם. מה שהילד אומר למיקרופון לא נשמר ולא נשלח. הקלטות שאתם מקליטים בקולכם נשמרות רק למשפחה שלכם.</div>
    <button class="btn danger" id="delf" style="margin-top:10px">מחיקת המשפחה כולה</button>`;
  $('#sfn').onclick = async () => {
    try { await rpc('set_family', { p_token: token(), p_name: $('#fn').value.trim(), p_pin_salt: null, p_pin_hash: null }); toast('נשמר ✓'); refresh(true); }
    catch (e) { toast(errText(e)); }
  };
  $('#addp').onclick = () => showCode('parent');
  $('#addme').onclick = () => showCode('session');
  wirePush();
  wireUpdate();
  wireManaged();
  if (myVersion() && !S.upd.checked && !S.upd.busy) { S.upd.busy = true; A.updateCheck(); setTimeout(() => (S.upd.busy = false), 8000); }
  $('#credits').onclick = () => {
    let cr = {}, sc = {};
    try { if (!S.curriculum) S.curriculum = JSON.parse(A.curriculum()); cr = S.curriculum.photo_credits || {}; sc = S.curriculum.sound_credits || {}; } catch (e) {}
    const rows = Object.entries(cr).sort((a, b) => a[0].localeCompare(b[0]));
    const srows = Object.entries(sc).sort((a, b) => a[0].localeCompare(b[0]));
    const line = ([k, c]) => `<div style="padding:6px 0;border-bottom:1px solid #eee"><b>${esc(k)}</b>: ${esc(c.artist || 'unknown')} · ${esc(c.license || '')}<br><span class="muted" style="word-break:break-all">${esc(c.page || '')}</span></div>`;
    sheet(`<h3>📷 קרדיטים לתמונות ולקולות</h3>
      <div class="small muted" style="line-height:1.6;margin-bottom:8px">תודה לצלמים ולמקליטים של ויקישיתוף (Wikimedia Commons). התמונות נחתכו לריבוע, וההקלטות קוצרו ועוצמתן הותאמה.</div>
      <div style="max-height:60vh;overflow:auto;direction:ltr;text-align:left;font-size:13px;line-height:1.55">
      ${srows.length ? `<div style="font-weight:800;margin:4px 0">🔊 Animal sounds</div>${srows.map(line).join('')}<div style="font-weight:800;margin:12px 0 4px">📷 Photos</div>` : ''}
      ${rows.length ? rows.map(line).join('') : '<div class="muted">אין תמונות</div>'}
      </div>`);
  };
  let acct = null;
  rpc('account_info', { p_token: token() }).then((i) => {
    acct = i;
    if ($('#acct_s')) $('#acct_s').textContent = i.login ? 'שם משתמש: ' + i.login : 'לא הוגדר. הגדירו כדי להתחבר מטלפון אחר';
  }).catch(() => { if ($('#acct_s')) $('#acct_s').textContent = 'לחצו להגדרה'; });
  $('#acct').onclick = () => accountSheet(acct || { name: S.st?.me?.name });
  $('#sp').onclick = async () => {
    const a = $('#p1').value, b = $('#p2').value;
    if (!/^\d{4,8}$/.test(a)) return toast('4 עד 8 ספרות');
    if (a !== b) return toast('הקודים לא זהים');
    const h = JSON.parse(A.hashPin(a));
    try { await rpc('set_family', { p_token: token(), p_name: null, p_pin_salt: h.salt, p_pin_hash: h.hash }); toast('הקוד הוחלף ✓'); $('#p1').value = $('#p2').value = ''; }
    catch (e) { toast(errText(e)); }
  };
  if ($('#lock')) $('#lock').onchange = (e) => A.setKidLock(e.target.checked);
  if ($('#mic')) $('#mic').onclick = () => A.requestMic();
  if ($('#sec')) $('#sec').onclick = () => A.openSecurity();
  if ($('#logout')) $('#logout').onclick = async () => {
    if (!(await confirmBox('להתנתק בדפדפן הזה?', 'המשפחה נשארת כמו שהיא. כדי לחזור תצטרכו קוד הורה חדש או את קוד השחזור.', 'התנתקות', true))) return;
    try { await rpc('logout', { p_token: token() }); } catch (e) {}
    A.disconnect(); S.boot.parentToken = null; S.st = null; replace('onboard');
  };
  if ($('#apps')) $('#apps').onclick = () => go('apps');
  if ($('#kid')) $('#kid').onclick = () => A.close();
  if ($('#exit')) $('#exit').onclick = () => A.exitKidMode();
  $('#show').onclick = () => $('#rc').classList.toggle('hidden');
  $('#cpy').onclick = () => { A.copy(token()); toast('הועתק ✓'); };
  $('#delf').onclick = async () => {
    if (!(await confirmBox('למחוק את כל המשפחה?', 'כל הילדים, המכשירים וההיסטוריה יימחקו מהענן. אי אפשר לבטל.', 'מחיקה סופית', true))) return;
    try {
      await rpc('delete_family', { p_token: token(), p_confirm: 'DELETE' });
      A.disconnect();
      S.boot.parentToken = S.boot.deviceToken = null;
      S.st = null;
      replace('onboard');
      toast('המשפחה נמחקה');
    } catch (e) { toast(errText(e)); }
  };
};

function webInstallCard() {
  const standalone = window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
  return `<div class="section-title">📲 הדפדפן הזה</div>
    <div class="card tight">
      ${standalone ? '' : `<div class="li"><div style="font-size:26px">🏠</div><div class="grow"><div class="t">הוספה למסך הבית</div>
        <div class="s" style="line-height:1.6">בספארי: כפתור השיתוף <b>⬆︎</b> ← "הוספה למסך הבית". תקבלו סמל כמו של אפליקציה.</div></div></div>`}
      <div class="li click" id="logout"><div style="font-size:26px">🚪</div><div class="grow"><div class="t">התנתקות מהדפדפן הזה</div><div class="s">המשפחה לא נמחקת</div></div><span class="muted">›</span></div>
    </div>`;
}

VIEWS.apps = () => {
  topbar({ title: '📲 אפליקציות מותרות', back: true });
  let list = [];
  try { list = JSON.parse(A.apps()); } catch (e) {}
  list.sort((a, b) => a.label.localeCompare(b.label));
  app().innerHTML = `<div class="card tight">${list.map((x, i) => sw('ap' + i, x.on, esc(x.label))).join('')}</div>`;
  list.forEach((x, i) => ($('#ap' + i).onchange = (e) => A.setAppAllowed(x.pkg, e.target.checked)));
};

// ---------------- התחלה ----------------
function start() {
  try { S.boot = JSON.parse(A.boot()); } catch (e) { app().innerHTML = '<div class="empty">שגיאה בטעינה</div>'; return; }
  if (S.boot.parentToken) {
    replace('home');
    if (WEB()) webPushSubscribe().catch(() => {});
    else if (myVersion()) A.updateCheck();
    loadLatest();
  }
  else if (S.boot.deviceToken) replace('device');
  else replace('onboard');
  setInterval(() => {
    if (document.visibilityState === 'visible' && S.boot.parentToken && cur() === 'home' && !$('.scrim')) refresh(true);
  }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.boot.parentToken && cur() === 'home' && !$('.scrim')) refresh(true);
  });
}
start();
