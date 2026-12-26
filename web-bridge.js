'use strict';
/* הגשר לדפדפן (אייפון ומחשב). מממש את אותו ממשק window.Android שיש באפליקציית האנדרואיד,
   כך שלוח הבקרה (app.js) רץ בלי שינוי. מצב ילד לא קיים בדפדפן: הפעולות של "המכשיר הזה" לא עושות כלום.
   המפתח כאן הוא המפתח הציבורי של השרת; כל קריאה מאומתת בשרת לפי קוד ההורה הסודי ששמור בדפדפן. */
(function () {
  const URL = 'https://lkfoivrsdvcnycokxsbk.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrZm9pdnJzZHZjbnljb2t4c2JrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4ODY5MTIsImV4cCI6MjExMjQ2MjkxMn0.wYpUfGCGwhEoHZgSg_HC8l2I7yipYxjikF_mn8SXrRo';
  const LS = 'tv-parents';

  function load() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} }
  const done = (id, ok, payload) => setTimeout(() => window.__done && window.__done(id, ok, payload), 0);

  async function post(path, body) {
    let r;
    try {
      r = await fetch(URL + path, {
        method: 'POST',
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
      });
    } catch (e) { throw { message: 'network: ' + (e && e.message || e) }; }
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!r.ok) throw { message: (data && (data.message || data.error)) || ('HTTP ' + r.status), http: r.status };
    return data;
  }

  // SHA-256 סינכרוני (הממשק של hashPin סינכרוני באנדרואיד)
  function sha256(str) {
    const bytes = new TextEncoder().encode(str);
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const l = bytes.length, n = (((l + 9) >> 6) + 1) << 4, W = new Array(n).fill(0);
    for (let i = 0; i < l; i++) W[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
    W[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    W[n - 1] = l * 8;
    const w = new Array(64);
    for (let i = 0; i < n; i += 16) {
      let [a, b, c, d, e, f, g, h] = H;
      for (let j = 0; j < 64; j++) {
        if (j < 16) w[j] = W[i + j] | 0;
        else {
          const x = w[j - 15], y = w[j - 2];
          const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
          const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
          w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
        }
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  window.__sha256 = sha256;

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  let curriculum = null;
  fetch('curriculum.json').then((r) => r.text()).then((t) => (curriculum = t)).catch(() => {});

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).catch(() => fallback()); return; }
    fallback();
    function fallback() {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
      try { document.execCommand('copy'); } catch (e) {}
      t.remove();
    }
  }

  window.Android = {
    boot() {
      const s = load();
      return JSON.stringify({
        web: true, parentToken: s.parent_token || null, deviceToken: null, deviceId: null, familyId: s.family_id || null,
        fromKid: false, version: 'web', deviceName: null, kidLock: false, isOwner: false, mic: true,
        legacy: null, sync: null, activeChild: null,
      });
    },
    rpc(id, name, args) {
      post('/rest/v1/rpc/' + encodeURIComponent(name), JSON.parse(args))
        .then((r) => done(id, true, r)).catch((e) => done(id, false, e));
    },
    yt(id, args) {
      const a = JSON.parse(args);
      if (!a.token) a.token = load().parent_token || '';
      post('/functions/v1/yt', a).then((r) => done(id, true, r)).catch((e) => done(id, false, e));
    },
    saveSession(json) {
      const o = JSON.parse(json), s = load();
      if (o.parent_token) s.parent_token = o.parent_token;
      if (o.family_id) s.family_id = o.family_id;
      save(s);
    },
    syncNow(id) { done(id, true, null); },
    hashPin(pin) { const salt = uuid(); return JSON.stringify({ salt, hash: sha256(salt + pin) }); },
    curriculum() {
      if (curriculum) return curriculum;
      try { const x = new XMLHttpRequest(); x.open('GET', 'curriculum.json', false); x.send(); curriculum = x.responseText; } catch (e) { curriculum = '{}'; }
      return curriculum;
    },
    disconnect() { try { localStorage.removeItem(LS); } catch (e) {} },
    canShare() { return !!navigator.share; },
    share(text) { navigator.share({ text }).catch(() => {}); },
    copy,
    toast() {},
    micGranted() { return true; },
    apps() { return '[]'; },
    // פעולות של "המכשיר הזה" קיימות רק באפליקציית האנדרואיד
    setActiveChild() {}, setKidLock() {}, overrideLocal() {}, exitKidMode() {}, close() {},
    requestMic() {}, openSecurity() {}, setAppAllowed() {},
  };
})();
