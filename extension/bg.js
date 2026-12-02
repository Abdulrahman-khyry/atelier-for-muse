/* ============================================================
   bg.js (v8) — hardened service worker
   - Absolutely no network in local mode (offlineOnly in chrome.storage)
   - Optional host permissions (optional_host_permissions)
   - fetch: credentials omit · no-referrer · cache no-store · redirect manual
   - Every redirect is rejected (opaqueredirect) — no SSRF via redirect
   - Streaming size caps: 512KB JSON · 4MB image (getReader + abort)
   - Magic-byte sniffing: PNG/JPEG/WEBP/GIF only — every other format (including SVG) is rejected
   - Images cached in IndexedDB on the extension origin (LRU 40 items / 40MB)
   ============================================================ */

'use strict';

/* ---------------- Host policy ---------------- */
const API_HOSTS = ['wallhaven.cc', 'www.wallhaven.cc'];
const CDN_HOSTS = ['w.wallhaven.cc', 'th.wallhaven.cc',
                   'danbooru.donmai.us', 'cdn.donmai.us',
                   'nekos.best', 'cdn.nekos.best'];
const ALLOW_HOSTS = new Set([...API_HOSTS, ...CDN_HOSTS]);
// Must match optional_host_permissions in manifest.json exactly
const OPT_ORIGINS = [
  'https://wallhaven.cc/*', 'https://w.wallhaven.cc/*', 'https://th.wallhaven.cc/*',
  'https://danbooru.donmai.us/*', 'https://cdn.donmai.us/*',
  'https://nekos.best/*', 'https://cdn.nekos.best/*'
];

const CAP_JSON = 512 * 1024;
const CAP_IMG = 4 * 1024 * 1024;

function hostAllowed(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:') return false;
    if (x.username || x.password) return false;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(x.hostname)) return false;
    if (x.hostname === 'localhost' || x.hostname === '0.0.0.0') return false;
    if (/^\[.*\]$/.test(x.hostname)) return false;                    // IPv6 literal
    if (/\.(local|internal|localhost|home\.arpa)$/i.test(x.hostname)) return false;
    if (/^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.hostname)) return false;
    return ALLOW_HOSTS.has(x.hostname);
  } catch (e) { return false; }
}

/* ---------------- Offline flag ---------------- */
self.__initErr = null;
let offlineCache = null;
const flagReady = new Promise((res) => {
  try {
    chrome.storage.local.get({ offlineOnly: true }, (o) => { offlineCache = !!o.offlineOnly; res(); });
  } catch (e) { self.__initErr = 'storage:' + e.message; res(); }
});
try {
  chrome.storage.onChanged.addListener((ch, area) => {
    // Note: the change field is newValue (there is no value) — default when removed is blocked
    if (area === 'local' && ch.offlineOnly) offlineCache = ch.offlineOnly.newValue !== false;
  });
} catch (e) { self.__initErr = 'onChanged:' + e.message; }

/* ---------------- IndexedDB (extension origin) ---------------- */
const DB_NAME = 'mts_cache_ext';
const DB_VER = 1;
const MAX_ITEMS = 40;
const MAX_BYTES = 40 * 1024 * 1024;

let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('imgs')) {
        const s = d.createObjectStore('imgs', { keyPath: 'id' });
        s.createIndex('ts', 'ts');
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const tx = async (mode, fn) => {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('imgs', mode);
    const store = t.objectStore('imgs');
    let out;
    try { out = fn(store); } catch (e) { rej(e); return; }
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
};
const imgAll = () => tx('readonly', (s) => s.getAll()).then((r) => r || []);
const imgDel = (id) => tx('readwrite', (s) => s.delete(id));

async function imgPut(rec) {
  const all = await imgAll();
  let bytes = all.reduce((a, b) => a + (b.bytes || 0), 0) + (rec.bytes || 0);
  let list = all.concat([rec]).sort((a, b) => a.ts - b.ts);
  const droppable = list.filter((x) => x.id !== rec.id);
  while ((list.length > MAX_ITEMS || bytes > MAX_BYTES) && droppable.length) {
    const v = droppable.shift();
    list = list.filter((x) => x.id !== v.id);
    bytes -= v.bytes || 0;
    await imgDel(v.id);
  }
  await tx('readwrite', (s) => s.put(rec));
  return true;
}

/* ---------------- Helpers ---------------- */
const b64encode = (u8) => {
  let out = '';
  const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) out += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(out);
};
const b64decode = (b64) => {
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
};

/* Parse JSON safely: drop __proto__/constructor/prototype keys and build
   null-prototype objects so a hostile payload cannot pollute Object.prototype. */
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function safeJson(text) {
  return JSON.parse(String(text), (k, v) => {
    if (DANGEROUS_KEYS.has(k)) return undefined;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const o = Object.create(null);
      for (const key of Object.keys(v)) o[key] = v[key];
      return o;
    }
    return v;
  });
}

/*Image sniffed from the first bytes — rejects SVG and every other format */
function sniff(u8) {
  const b = u8;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 &&
      (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return 'image/gif';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

/*Streaming read with a hard cap (never trusts Content-Length) */
async function readCapped(resp, cap) {
  const reader = resp.body && resp.body.getReader ? resp.body.getReader() : null;
  if (!reader) {
    const buf = new Uint8Array(await resp.arrayBuffer());
    if (buf.length > cap) return { tooLarge: true };
    return { bytes: buf };
  }
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > cap) {
      try { await reader.cancel(); } catch (e) {}
      return { tooLarge: true };
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let off = 0;
  chunks.forEach((c) => { out.set(c, off); off += c.length; });
  return { bytes: out };
}

/* ---------------- Fetch ---------------- */
async function handleFetch(url) {
  if (!hostAllowed(url)) return { ok: false, error: 'host-not-allowed' };
  await flagReady;
  if (offlineCache) return { ok: false, error: 'offline-mode' };

  const origin = new URL(url).origin + '/*';
  const granted = await new Promise((res) => {
    try { chrome.permissions.contains({ origins: [origin] }, (yes) => res(!!yes)); }
    catch (e) { res(false); }
  });
  if (!granted) return { ok: false, error: 'no-permission' };

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 15000);
  let resp;
  try {
    resp = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'manual',
      signal: ac.signal,
      headers: { 'Accept': 'application/json,image/*;q=0.9,*/*;q=0.5' }
    });
  } catch (e) {
    return { ok: false, error: 'network:' + ((e && e.name) || 'fail') };
  } finally { clearTimeout(timer); }

  // Any redirect is rejected (redirect:'manual' returns an unreadable opaqueredirect)
  if (resp.type === 'opaqueredirect' || (resp.status >= 300 && resp.status < 400)) {
    return { ok: false, error: 'redirect-blocked' };
  }
  if (resp.status === 429) return { ok: false, error: 'http-429-rate-limit' };
  if (!resp.ok) return { ok: false, error: 'http-' + resp.status };

  const ctype = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const isJson = ctype.indexOf('json') !== -1;
  const isImg = ctype.indexOf('image/') === 0;

  if (isJson) {
    const r = await readCapped(resp, CAP_JSON);
    if (r.tooLarge) return { ok: false, error: 'json-too-large' };
    let text;
    try { text = new TextDecoder('utf-8', { fatal: false }).decode(r.bytes); }
    catch (e) { return { ok: false, error: 'decode-fail' }; }
    return { ok: true, json: text, size: r.bytes.length };
  }

  if (isImg) {
    const r = await readCapped(resp, CAP_IMG);
    if (r.tooLarge) return { ok: false, error: 'image-too-large' };
    const sniffed = sniff(r.bytes);
    if (!sniffed) return { ok: false, error: 'unsupported-image' };   // SVG/HTML and friends = reject
    return { ok: true, mime: sniffed, size: r.bytes.length, b64: b64encode(r.bytes) };
  }

  return { ok: false, error: 'bad-content-type' };
}

/* ---------------- Messaging ---------------- */
const MSG_TYPES = new Set([
  'mts:ping', 'mts:fetch', 'mts:imgPut', 'mts:imgGet', 'mts:imgList',
  'mts:netStatus', 'mts:openOptions', 'mts:imgClear', 'mts:imgDel'
]);
const SAFE_ID = /^[A-Za-z0-9._:-]{1,120}$/;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string' || !MSG_TYPES.has(msg.type)) return false;
  // Only our own extension (service worker / options page / content scripts) may call us.
  // externally_connectable is not declared, so web pages cannot reach this handler at all;
  // this id check is defence in depth against another extension spoofing messages.
  if (!sender || sender.id !== chrome.runtime.id) return false;

  const reply = (p) => p.then(sendResponse).catch((e) => sendResponse({ ok: false, error: String((e && e.message) || e) }));

  if (msg.type === 'mts:ping') {
    sendResponse({ ok: true, pong: true, initErr: self.__initErr || null,
      hasStorage: !!(self.chrome && chrome.storage), hasIDB: typeof indexedDB !== 'undefined' });
    return false;
  }

  if (msg.type === 'mts:fetch' && typeof msg.url === 'string') {
    reply(handleFetch(msg.url));
    return true;
  }

  if (msg.type === 'mts:imgPut' && msg.rec && typeof msg.rec.id === 'string' && SAFE_ID.test(msg.rec.id) && typeof msg.rec.b64 === 'string') {
    reply((async () => {
      const bytes = b64decode(msg.rec.b64);
      if (bytes.length > CAP_IMG) return { ok: false, error: 'image-too-large' };
      const mime = sniff(bytes);
      if (!mime) return { ok: false, error: 'unsupported-image' };
      await imgPut({
        id: msg.rec.id.slice(0, 120),
        bytes: bytes.length,
        ts: Date.now(),
        mime,
        src: String(msg.rec.src || '').slice(0, 24),
        note: String(msg.rec.note || '').slice(0, 24),
        blob: new Blob([bytes], { type: mime })
      });
      return { ok: true, mime, bytes: bytes.length };
    })());
    return true;
  }

  if (msg.type === 'mts:imgGet' && typeof msg.id === 'string' && SAFE_ID.test(msg.id)) {
    reply((async () => {
      const all = await imgAll();
      const rec = all.find((x) => x.id === msg.id);
      if (!rec) return { ok: false, error: 'not-found' };
      const u8 = new Uint8Array(await rec.blob.arrayBuffer());
      return { ok: true, mime: rec.mime, bytes: u8.length, b64: b64encode(u8) };
    })());
    return true;
  }

  if (msg.type === 'mts:imgList') {
    reply((async () => {
      const all = await imgAll();
      return { ok: true, items: all.map((x) => ({ id: x.id, bytes: x.bytes, ts: x.ts, mime: x.mime })).sort((a, b) => b.ts - a.ts) };
    })());
    return true;
  }

  if (msg.type === 'mts:netStatus') {
    reply((async () => {
      await flagReady;
      const granted = await new Promise((res) => {
        try { chrome.permissions.contains({ origins: OPT_ORIGINS }, (yes) => res(!!yes)); }
        catch (e) { res(false); }
      });
      return { ok: true, offline: !!offlineCache, granted };
    })());
    return true;
  }

  if (msg.type === 'mts:openOptions') {
    try { chrome.runtime.openOptionsPage(); } catch (e) {}
    sendResponse({ ok: true });
    return false;
  }

  if (msg.type === 'mts:imgClear') {
    reply((async () => {
      const all = await imgAll();
      for (const x of all) await imgDel(x.id);
      return { ok: true, cleared: all.length };
    })());
    return true;
  }

  if (msg.type === 'mts:imgDel' && typeof msg.id === 'string' && SAFE_ID.test(msg.id)) {
    reply(imgDel(msg.id).then(() => ({ ok: true })));
    return true;
  }

  return false;
});
