/* ============================================================
   packs.js (v8) — hardened
   - Settings live in chrome.storage.local (zero localStorage on the muse.ai origin)
   - Images cached in IndexedDB inside the service worker (extension origin)
   - Online gate: optional permissions + a "Fully local mode" kill switch
   - Zero innerHTML · URL/CDN validation · magic-byte check on upload · dimension caps
   ============================================================ */

window.MusePacks = (function () {
  'use strict';

  /* ================= Catalog ================= */
  const CATS = [
    { id: 'anime', label: 'Anime' },
    { id: 'games', label: 'Games' },
    { id: 'comics', label: 'Comics' },
    { id: 'movies', label: 'Movies' },
    { id: 'vibes', label: 'Moods' }
  ];

  const MK = (id, cat, label, pal, series, chips, o) => Object.assign({
    id, cat, label, pal, series, chips, radius: 1.2, glow: true, scrim: ['#000000', 58]
  }, o || {});

  const PACKS = [
    MK('naruto', 'anime', 'Naruto', ['#1A1208', '#2A1D0C', '#FFF3DE', '#FF8A1F', '#2AA3C7'],
      'naruto', ['Naruto Uzumaki', 'Sasuke Uchiha', 'Itachi Uchiha', 'Kakashi Hatake', 'Sakura Haruno', 'Akatsuki']),
    MK('onepiece', 'anime', 'One Piece', ['#071A2B', '#0D2942', '#F3FAFF', '#F2C230', '#E2523F'],
      'one_piece', ['Monkey D. Luffy', 'Roronoa Zoro', 'Sanji', 'Nami', 'Gear 5', 'Thousand Sunny'], { radius: 1.25 }),
    MK('aot', 'anime', 'Attack on Titan', ['#14140F', '#20201A', '#EDEEE6', '#8C9A52', '#B4553F'],
      'shingeki_no_kyojin', ['Eren Yeager', 'Levi Ackerman', 'Mikasa Ackerman', 'Survey Corps'], { scrim: ['#0A0A07', 64] }),
    MK('jjk', 'anime', 'Jujutsu Kaisen', ['#0E0A12', '#1A1220', '#F3EAFE', '#6D5BD0', '#D946EF'],
      'jujutsu_kaisen', ['Gojo Satoru', 'Ryomen Sukuna', 'Itadori Yuuji', 'Megumi Fushiguro', 'Nobara Kugisaki']),
    MK('demonslayer', 'anime', 'Demon Slayer', ['#12100E', '#1E1A16', '#FFF1E8', '#2E8B7A', '#C6413B'],
      'kimetsu_no_yaiba', ['Kamado Tanjirou', 'Kamado Nezuko', 'Rengoku Kyoujurou', 'Hashira', 'Zenitsu Agatsuma']),
    MK('dragonball', 'anime', 'Dragon Ball', ['#0B1020', '#141B2E', '#FFF8E7', '#FF7A1A', '#3B82F6'],
      'dragon_ball', ['Son Goku', 'Vegeta', 'Ultra Instinct', 'Frieza', 'Bulma'], { radius: 1.5 }),
    MK('bleach', 'anime', 'Bleach', ['#0A0E12', '#141B21', '#EFF4F8', '#7FBFDF', '#D14B4B'],
      'bleach', ['Kurosaki Ichigo', 'Aizen Sousuke', 'Rukia Kuchiki', 'Soul Society']),
    MK('hxh', 'anime', 'Hunter x Hunter', ['#0A1410', '#12211A', '#EAF7F0', '#4ADE80', '#F472B6'],
      'hunter_x_hunter', ['Gon Freecss', 'Killua Zoldyck', 'Kurapika', 'Hisoka', 'Leorio']),
    MK('deathnote', 'anime', 'Death Note', ['#0B0B0D', '#151518', '#F0EFF3', '#C9C9CF', '#8B1E2D'],
      'death_note', ['Yagami Light', 'L (Death Note)', 'Ryuk', 'Misa Amane']),
    MK('steinsgate', 'anime', 'Steins;Gate', ['#0E1116', '#161B22', '#E8EEF6', '#FF8A3D', '#59C3D8'],
      'steins;gate', ['Okabe Rintarou', 'Makise Kurisu', 'Shiina Mayuri', 'Amane Suzuha', 'Hiyajo Maho'], { scrim: ['#080B10', 64] }),
    MK('fma', 'anime', 'Fullmetal Alchemist', ['#14100A', '#201810', '#F7EDDC', '#C9A227', '#B23A2E'],
      'fullmetal_alchemist', ['Edward Elric', 'Alphonse Elric', 'Roy Mustang', 'Winry Rockbell']),
    MK('chainsaw', 'anime', 'Chainsaw Man', ['#12080A', '#1E0E12', '#FFEFF2', '#E23A45', '#F0A03C'],
      'chainsaw_man', ['Denji (Chainsaw Man)', 'Makima', 'Power (Chainsaw Man)', 'Aki Hayakawa']),
    MK('mobpsycho', 'anime', 'Mob Psycho 100', ['#12081A', '#1E0F2B', '#F6ECFF', '#B983FF', '#40E0D0'],
      'mob_psycho_100', ['Kageyama Shigeo', 'Reigen Arataka', 'Dimple', 'Hanazawa Teruki'], { radius: 1.6 }),
    MK('onepunch', 'anime', 'One Punch Man', ['#1B0A0A', '#2B1010', '#FFF0EC', '#FF4B3E', '#FFD23F'],
      'one-punch_man', ['Saitama', 'Genos', 'Tatsumaki', 'Speed-o-Sound Sonic', 'Mumen Rider'], { radius: 1.7 }),
    MK('berserk', 'anime', 'Berserk', ['#0B0A09', '#171310', '#EDE3D8', '#C2410C', '#8B1E12'],
      'berserk', ['Guts (Berserk)', 'Griffith', 'Casca', 'Skull Knight'],
      { radius: 1.0, glow: false, scrim: ['#050403', 72] }),
    MK('vinland', 'anime', 'Vinland Saga', ['#0D1218', '#161E26', '#E9F0F6', '#7FA3B8', '#D6A15A'],
      'vinland_saga', ['Thorfinn', 'Askeladd', 'Canute', 'Thors']),
    MK('blackclover', 'anime', 'Black Clover', ['#0A0A12', '#141420', '#F2F0FF', '#7C6CF0', '#3FBF8F'],
      'black_clover', ['Asta (Black Clover)', 'Yuno', 'Noelle Silva', 'Yami Sukehiro']),
    MK('evangelion', 'anime', 'Neon Genesis Evangelion', ['#100814', '#1A0F20', '#F6E9FF', '#7B2FBE', '#7CE04A'],
      'neon_genesis_evangelion', ['Evangelion Unit-01', 'Souryuu Asuka Langley', 'Ayanami Rei', 'Ikari Shinji'], { radius: 1.15 }),
    MK('ghibli', 'anime', 'Studio Ghibli / Cozy', ['#10180F', '#1A2618', '#F2F7E9', '#7FB069', '#E8B44A'],
      'studio_ghibli', ['Spirited Away', 'Totoro', 'Howl\'s Moving Castle', 'Kiki\'s Delivery Service'], { radius: 1.6, scrim: ['#0B120A', 56] }),

    MK('souls', 'games', 'Soulsborne', ['#0A0908', '#16120F', '#EFE6DA', '#E07A2B', '#9AA7B0'],
      'dark_souls', ['Dark Souls', 'Elden Ring', 'Bloodborne', 'Sekiro', 'Bonfire (Dark Souls)'],
      { radius: 1.0, glow: false, scrim: ['#050403', 70] }),
    MK('hollowknight', 'games', 'Hollow Knight', ['#07090D', '#101520', '#E6EDF7', '#7FB3E8', '#B9A0F0'],
      'hollow_knight', ['The Knight (Hollow Knight)', 'Hornet Hollow Knight', 'Hollow Knight', 'Hallownest']),
    MK('ff', 'games', 'Final Fantasy', ['#070E1C', '#0F1B33', '#EAF2FF', '#7FD4FF', '#C9A7FF'],
      'final_fantasy_vii', ['Cloud Strife', 'Tifa Lockhart', 'Sephiroth', 'Aerith Gainsborough'], { radius: 1.3 }),
    MK('godofwar', 'games', 'God of War', ['#12100C', '#1E1A14', '#F5EBDA', '#C0392B', '#7FA0B8'],
      'god_of_war', ['Kratos', 'Atreus', 'Norse Mythology', 'God of War Ragnarok']),
    MK('witcher', 'games', 'The Witcher', ['#0C0F0B', '#161B14', '#EDF2E6', '#8FA86B', '#C9A15B'],
      'the_witcher_3', ['Geralt of Rivia', 'Ciri', 'Yennefer', 'Triss Merigold']),
    MK('rockstar', 'games', 'Red Dead & GTA', ['#140F0A', '#201812', '#F5E9D8', '#D08A3A', '#7E9AB0'],
      'red_dead_redemption_2', ['Arthur Morgan', 'John Marston', 'GTA Vice City', 'GTA VI']),
    MK('cyberpunk', 'games', 'Cyberpunk / Synthwave', ['#08060F', '#141024', '#F5EEFF', '#F0ABFC', '#22D3EE'],
      'cyberpunk_2077', ['Cyberpunk 2077', 'Edgerunners', 'Night City', 'Synthwave']),
    MK('residentevil', 'games', 'Resident Evil / Horror', ['#0B0A0A', '#151111', '#F0E4E4', '#B23A3A', '#6E7F6A'],
      'resident_evil', ['Resident Evil', 'Silent Hill', 'Leon Kennedy', 'Jill Valentine'],
      { radius: 1.0, glow: false, scrim: ['#050404', 70] }),
    MK('minecraft', 'games', 'Minecraft', ['#0D1410', '#16211A', '#EFF7EE', '#7BC96F', '#8AB4E0'],
      'minecraft', ['Minecraft Shaders', 'Cozy Voxel', 'Minecraft Landscape'], { radius: 1.4 }),
    MK('tactical', 'games', 'PUBG & Tactical', ['#12100C', '#1E1A13', '#F2EBDD', '#D9812B', '#6E7A6A'],
      'playerunknowns_battlegrounds', ['PUBG', 'Call of Duty', 'Battlefield', 'Counter-Strike'], { radius: 1.0, glow: false }),
    MK('fortval', 'games', 'Fortnite & Valorant', ['#0B0A1A', '#161433', '#EDEBFF', '#38BDF8', '#F472B6'],
      'fortnite', ['Fortnite', 'Valorant', 'Apex Legends', 'Battle Royale'], { radius: 1.5 }),
    MK('lol', 'games', 'League of Legends / Arcane', ['#08121A', '#0F2030', '#EAF6FF', '#2FB6C9', '#C77DD6'],
      'league_of_legends', ['Arcane', 'Jinx (League of Legends)', 'Vi (League of Legends)', 'Ahri', 'Yasuo']),
    MK('assassins', 'games', "Assassin's Creed / Ghost of Tsushima", ['#0F0E0C', '#1A1815', '#F0EDE6', '#A8B0B8', '#B23A48'],
      'ghost_of_tsushima', ["Assassin's Creed", 'Ghost of Tsushima', 'Samurai', 'Jin Sakai']),
    MK('zelda', 'games', 'Zelda & Nintendo', ['#0B140F', '#141F18', '#EFF7EE', '#6FBF73', '#E0C05A'],
      'the_legend_of_zelda', ['Breath of the Wild', 'Tears of the Kingdom', 'Zelda', 'Link', 'Super Mario'], { radius: 1.3 }),

    MK('gotham', 'comics', 'DC / Gotham', ['#0A0C10', '#141821', '#E9EEF6', '#E3B341', '#5B7FBF'],
      'dc_comics', ['Batman', 'Joker', 'Superman', 'Wonder Woman', 'Justice League'],
      { radius: 1.0, glow: false, scrim: ['#05070A', 70] }),
    MK('marvel', 'comics', 'Marvel', ['#0B0A12', '#171528', '#F2F0FF', '#E23636', '#2E6BE6'],
      'marvel_comics', ['Spider-Man', 'Iron Man', 'Captain America', 'Deadpool', 'Venom', 'Avengers'], { radius: 1.35 }),

    MK('scifi', 'movies', 'Sci-Fi Cinema', ['#0A0A0B', '#15151A', '#EFEFF3', '#C9A227', '#7C8BFF'],
      'science_fiction', ['Dune', 'Interstellar', 'Blade Runner 2049', 'The Matrix', 'Star Wars'], { radius: 1.0, glow: false }),
    MK('fantasy', 'movies', 'Fantasy Epics', ['#0E0B08', '#191410', '#F2E9DA', '#C79A3E', '#6E8C5A'],
      'fantasy', ['Lord of the Rings', 'Game of Thrones', 'Harry Potter']),
    MK('series', 'movies', 'Iconic Series', ['#0B0D0C', '#151A18', '#EAF0EC', '#C9A227', '#5F9EA0'],
      'television', ['Breaking Bad', 'Stranger Things', 'Peaky Blinders', 'Mr. Robot']),
    MK('noir', 'movies', 'Noir & Action', ['#0B0B0D', '#16161B', '#E6E6EA', '#8892A6', '#C0554B'],
      'film_noir', ['John Wick', 'Fight Club', 'Inception'], { radius: 1.0, glow: false }),

    MK('lofi', 'vibes', 'Lo-Fi & Cozy Rain', ['#101318', '#1A1F27', '#E8EEF6', '#8FA3C0', '#C9A27E'],
      'lofi', ['lofi', 'rainy window', 'cozy room', 'anime rain'], { radius: 1.4, scrim: ['#080A0E', 56] }),
    MK('space', 'vibes', 'Space & Nebula', ['#06070F', '#0D1020', '#E9ECFF', '#7C6BF0', '#42C7D8'],
      'space', ['nebula', 'galaxy', 'deep space'], { radius: 1.3 }),
    MK('nature', 'vibes', 'Nature & Mountains', ['#0B1410', '#141F19', '#EDF6F0', '#6FAF7E', '#C9D8A6'],
      'nature', ['mountains', 'forest fog', 'lake nature']),
    MK('japan', 'vibes', 'Japanese Streets / Neon Tokyo', ['#0A0710', '#140E1C', '#F5E9FF', '#F0439E', '#3BC9DB'],
      'tokyo', ['tokyo neon', 'japanese street', 'akihabara night'], { radius: 1.15 }),
    MK('minimal', 'vibes', 'Minimalist Abstract', ['#0A0A0C', '#15151A', '#EEEFF3', '#BFC3CC', '#6E7681'],
      'abstract', ['minimalist abstract', 'gradient abstract', 'geometric'], { radius: 1.0, glow: false }),
    MK('jdm', 'vibes', 'Cars & JDM', ['#0A0B0D', '#141619', '#F0F2F5', '#D6433E', '#4A90D9'],
      'cars', ['jdm', 'nissan skyline', 'toyota supra'], { radius: 1.0, glow: false })
  ];

  /* ================= Security constants ================= */
  const OK_MIME = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  const MAX_IMG = 4 * 1024 * 1024;          // Same cap as bg.js
  const MAX_DIM = 4096;
  const MAX_PIXELS = 16 * 1024 * 1024;
  const TARGET_W = 1920, TARGET_H = 1080;
  const BAD_TAGS = [
    'bikini', 'swimsuit', 'swimwear', 'lingerie', 'underwear', 'panties', 'bra', 'no_bra',
    'ecchi', 'nudity', 'nude', 'naked', 'topless', 'nipples', 'cleavage', 'sideboob',
    'underboob', 'suggestive', 'questionable', 'nsfw', 'see-through', 'see_through',
    'wet_clothes', 'gravure', 'pin-up', 'pinup', 'bunny_girl', 'playboy_bunny',
    'covered_nipples', 'cameltoe', 'spread_legs', 'presenting', 'breasts_out', 'ass_focus'
  ];
  const CDN_HOSTS = new Set(['w.wallhaven.cc', 'th.wallhaven.cc', 'danbooru.donmai.us', 'cdn.donmai.us', 'nekos.best', 'cdn.nekos.best']);
  const OPT_ORIGINS = [
    'https://wallhaven.cc/*', 'https://w.wallhaven.cc/*', 'https://th.wallhaven.cc/*',
    'https://danbooru.donmai.us/*', 'https://cdn.donmai.us/*',
    'https://nekos.best/*', 'https://cdn.nekos.best/*'
  ];

  /* ================= SFW policy ================= */
// Anything matching these tags is dropped before a thumbnail is ever rendered,
// even if the upstream API ignores the query filters.
function dq(tags) {
  // Danbooru allows anonymous users only TWO tags per search (a third returns HTTP 422),
  // so we fold multi-word names into a single tag and rely on rating:g plus the local
  // tag deny-list (BAD_TAGS) instead of server-side negations.
  let t = String(tags || '').trim().toLowerCase();
  if (!t) return 'rating:g';
  if (t.indexOf('*') !== -1) return t + ' rating:g';
  const words = t.replace(/_/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length > 1) t = words.join('_');
  return t + ' rating:g';
}
const SFW_EXCLUDE = '-bikini -swimsuit -swimwear -lingerie -underwear -panties -ecchi -nudity -nude -nsfw -suggestive -cleavage -topless';

/* ================= Object-URL bookkeeping ================= */
const liveUrls = new Set();
function mkUrl(blob) {
  const u = URL.createObjectURL(blob);
  liveUrls.add(u);
  return u;
}
function dropUrl(u) {
  if (!u || !liveUrls.has(u)) return;
  try { URL.revokeObjectURL(u); } catch (e) {}
  liveUrls.delete(u);
}
function dropAllUrls() {
  for (const u of Array.from(liveUrls)) dropUrl(u);
}

/* ================= Helpers ================= */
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
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

  /*Sanitize any network-provided text: no control/BiDi characters, bounded length */
  const clean = (s, max = 120) => String(s == null ? '' : s)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
    .slice(0, max);

  const hostOk = (u) => {
    try {
      const x = new URL(u);
      return x.protocol === 'https:' && CDN_HOSTS.has(x.hostname);
    } catch (e) { return false; }
  };
  const isBlob = (u) => typeof u === 'string' && u.slice(0, 5) === 'blob:';

  /* ================= Settings storage (chrome.storage) ================= */
  const cfgGet = (k, dflt) => new Promise((res) => {
    try { chrome.storage.local.get({ [k]: dflt }, (o) => res(o[k])); } catch (e) { res(dflt); }
  });
  const cfgSet = (k, v) => new Promise((res) => {
    try { chrome.storage.local.set({ [k]: v }, () => res(true)); } catch (e) { res(false); }
  });

  /* ================= Wallhaven pacing ================= */
  // Wallhaven allows 45 requests/minute (docs: /help/api#limits). We stay well under it,
  // serialise requests, and back off for 30s on a 429 instead of hammering.
  const WH_MIN_GAP = 1150;
  const WH_WINDOW = 60000;
  const WH_MAX_PER_WINDOW = 36;
  let whLast = 0;
  let whTimes = [];
  let whCoolUntil = 0;

  const whCoolLeft = () => Math.max(0, Math.ceil((whCoolUntil - Date.now()) / 1000));

  async function whFetch(url) {
    const left = whCoolLeft();
    if (left > 0) throw new Error('rate-limited:' + left);

    let now = Date.now();
    whTimes = whTimes.filter((t) => now - t < WH_WINDOW);
    if (whTimes.length >= WH_MAX_PER_WINDOW) {
      const wait = WH_WINDOW - (now - whTimes[0]) + 300;
      whCoolUntil = now + wait;
      throw new Error('rate-limited:' + Math.ceil(wait / 1000));
    }
    const gap = now - whLast;
    if (gap < WH_MIN_GAP) await new Promise((r) => setTimeout(r, WH_MIN_GAP - gap));
    whLast = Date.now();
    whTimes.push(whLast);
    try {
      return await viaSW({ type: 'mts:fetch', url });
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (/429/.test(msg)) {
        whCoolUntil = Date.now() + 30000;
        throw new Error('rate-limited:30');
      }
      throw e;
    }
  }

  /* ================= Service worker ================= */
  let swOk = null;
  const viaSW = (payload, attempt) => new Promise((res, rej) => {
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.sendMessage) return rej(new Error('no-extension'));
    try {
      chrome.runtime.sendMessage(payload, (r) => {
        const err = chrome.runtime.lastError;
        if (err) {
          const msg = err.message || '';
          // MV3 service-worker wake race: retry once after 150ms
          if ((attempt || 0) < 1 && /port closed|Receiving end does not exist|message port/i.test(msg)) {
            return setTimeout(() => viaSW(payload, (attempt || 0) + 1).then(res, rej), 150);
          }
          return rej(new Error(msg));
        }
        if (!r) return rej(new Error('empty-response'));
        if (!r.ok) return rej(new Error(r.error || 'sw-fail'));
        res(r);
      });
    } catch (e) { rej(e); }
  });

  async function pingSW() {
    if (swOk !== null) return swOk;
    try { await viaSW({ type: 'mts:ping' }); swOk = true; } catch (e) { swOk = false; }
    return swOk;
  }

  /* ================= Image cache (SW) ================= */
  const b64Of = (blob) => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const s = String(fr.result || '');
      const i = s.indexOf(',');
      res(i === -1 ? '' : s.slice(i + 1));
    };
    fr.onerror = () => rej(new Error('read-fail'));
    fr.readAsDataURL(blob);
  });
  const blobOf = (b64, mime) => {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: mime });
  };

  async function cachePut(id, blob, src, note) {
    const b64 = await b64Of(blob);
    return viaSW({ type: 'mts:imgPut', rec: { id, b64, src: src || '', note: note || '' } });
  }
  async function cacheGet(id) {
    const r = await viaSW({ type: 'mts:imgGet', id });
    return { blob: blobOf(r.b64, r.mime), mime: r.mime, bytes: r.bytes };
  }
  async function cacheList() {
    const r = await viaSW({ type: 'mts:imgList' });
    return r.items || [];
  }
  const cacheDel = (id) => viaSW({ type: 'mts:imgDel', id });

  /* ================= CDR / image sanitization ================= */
  function sniffBytes(u8) {
    const b = u8;
    if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
    if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';
    if (b.length >= 12 && b[0] === 0x52 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
    return null;
  }

  async function normalize(blob, mime) {
    const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    const sniffed = sniffBytes(head);
    if (!sniffed) throw new Error('unsupported-image');
    if (sniffed === 'image/gif') return { blob, mime: sniffed, note: 'gif' };

    let bmp;
    try { bmp = await createImageBitmap(blob); } catch (e) { throw new Error('decode-fail'); }
    const w = bmp.width, h = bmp.height;
    if (w > MAX_DIM || h > MAX_DIM || w * h > MAX_PIXELS) {
      if (bmp.close) bmp.close();
      throw new Error('too-big-dimensions');
    }
    let out = blob, outMime = sniffed, note = 'as-is';
    if (w > TARGET_W || h > TARGET_H) {
      const scale = Math.min(TARGET_W / w, TARGET_H / h);
      const tw = Math.max(1, Math.round(w * scale)), th = Math.max(1, Math.round(h * scale));
      if (typeof OffscreenCanvas !== 'undefined') {
        const cv = new OffscreenCanvas(tw, th);
        const cx = cv.getContext('2d');
        cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        cx.drawImage(bmp, 0, 0, tw, th);
        out = await cv.convertToBlob({ type: 'image/webp', quality: 0.92 });
      } else {
        const cv = document.createElement('canvas');
        cv.width = tw; cv.height = th;
        const cx = cv.getContext('2d');
        cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
        cx.drawImage(bmp, 0, 0, tw, th);
        out = await new Promise((r) => cv.toBlob(r, 'image/webp', 0.92));
      }
      outMime = 'image/webp';
      note = 'resized';
    }
    if (bmp.close) bmp.close();
    if (!out) throw new Error('encode-fail');
    if (out.size > MAX_IMG) throw new Error('image-too-large');
    return { blob: out, mime: outMime, note };
  }

  /* ================= API response validation ================= */
  const num = (v, min, max) => (typeof v === 'number' && isFinite(v) && v >= min && v <= max ? v : null);
  const sfwOk = (t) => { const s = String(t || '').toLowerCase(); return !BAD_TAGS.some((b) => s.includes(b)); };

  function wallhavenRows(json) {
    let data;
    try { data = safeJson(json); } catch (e) { return []; }
    if (!data || !Array.isArray(data.data)) return [];
    const out = [];
    for (const it of data.data.slice(0, 48)) {
      if (!it || typeof it.id !== 'string' || !/^[a-z0-9]{4,12}$/i.test(it.id)) continue;
      const w = num(it.dimension_x, 1, 8192), h = num(it.dimension_y, 1, 8192);
      const path = typeof it.path === 'string' ? it.path : '';
      const thumb = it.thumbs && typeof it.thumbs === 'object' ? (it.thumbs.small || it.thumbs.original) : '';
      if (!w || !h || w > 3840 || h > 2160) continue;
      if (!hostOk(path)) continue;
      if (thumb && !hostOk(thumb)) continue;
      if ((num(it.file_size, 0, 1e9) || 0) > MAX_IMG) continue;
      const tags = Array.isArray(it.tags) ? it.tags.slice(0, 12).map((t) => clean(t && t.name, 40)) : [];
      if (!sfwOk(tags.join(' '))) continue;
      out.push({ key: 'wh-' + it.id, thumb: thumb || path, full: path, w, h,
        res: clean(it.resolution, 16), tag: tags.slice(0, 3).join(', ').slice(0, 44) });
    }
    return out;
  }

  function danbooruRows(json) {
    let arr;
    try { arr = safeJson(json); } catch (e) { return []; }
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (const p of arr.slice(0, 60)) {
      if (!p || typeof p.id !== 'number') continue;
      const w = num(p.image_width, 1, 8192), h = num(p.image_height, 1, 8192);
      const full = typeof p.file_url === 'string' ? p.file_url : '';
      const thumb = typeof p.preview_file_url === 'string' ? p.preview_file_url : '';
      if (!w || !h || w < 1600 || w > 3840 || h > 3840) continue;
      if (!hostOk(full)) continue;
      if (thumb && !hostOk(thumb)) continue;
      if ((num(p.file_size, 0, 1e9) || 0) > MAX_IMG) continue;
      if (!sfwOk(p.tag_string) || !sfwOk(p.tag_string_general) || !sfwOk(p.tag_string_character)) continue;
      out.push({ key: 'db-' + p.id, thumb: thumb || full, full, w, h,
        res: w + 'x' + h, tag: clean(String(p.tag_string_character || '').replace(/_/g, ' '), 44) });
    }
    return out;
  }

  function nekosRows(json) {
    let data;
    try { data = safeJson(json); } catch (e) { return []; }
    if (!data || !Array.isArray(data.results)) return [];
    const out = [];
    for (const it of data.results.slice(0, 24)) {
      const url = it && typeof it.url === 'string' ? it.url : '';
      if (!hostOk(url)) continue;
      out.push({ key: 'nk-' + clean(url.split('/').pop(), 60), thumb: url, full: url,
        w: 0, h: 0, res: 'nekos', tag: clean(it.artist_name, 32) });
    }
    return out;
  }

  /* ================= State ================= */
  const state = {
    on: false, wallId: '', pack: '', scrim: 0, scrimColor: '#000000', blur: 0, fw: 400, ts: 'soft',
    alpha: 62, focal: 'center', sticker: '', hiRead: false,
    source: 'auto', colGlass: false, fit: 'contain', fx: 'none'
  };
  let wallUrl = null, stickerUrl = null;
  const urlCache = new Map();
  let onlineGranted = false;
  let offlineOnly = true;
  let onNetChange = null;

  async function refreshNet() {
    try {
      const r = await viaSW({ type: 'mts:netStatus' });
      offlineOnly = !!r.offline;
      onlineGranted = !!r.granted;
    } catch (e) { /* SW unavailable: stay on the safe default */ }
    if (onNetChange) { try { onNetChange(); } catch (e) {} }
  }

  /* ================= Layers ================= */
  function layerStyle() {
    return `
    #mts-wall, #mts-wall-amb, #mts-scrim, #mts-overlay, #mts-vig, #mts-sticker { position: fixed; inset: 0; pointer-events: none; }
    #mts-wall-amb { z-index: -6; background-repeat: no-repeat; background-size: cover; background-position: center;
      filter: blur(38px) saturate(115%) brightness(.85); transform: scale(1.12); }
    #mts-wall { z-index: -5; background-repeat: no-repeat; background-position: center; }
    #mts-scrim { z-index: -4; }
    #mts-overlay { z-index: -3; opacity: 0; }
    #mts-vig { z-index: -3; background: radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(0,0,0,.28) 100%); }
    #mts-sticker { z-index: 2147482001; }
    #mts-sticker img { position: absolute; width: 132px; height: 132px; object-fit: contain; }
    html[data-mts-wall="1"] body { background-color: transparent !important; }
    html[data-mts-scrim="0"] #mts-scrim { opacity: 0 !important; background: none !important; }
    html[data-mts-fit="contain"] #mts-wall {
      -webkit-mask-image: radial-gradient(ellipse 130% 130% at 50% 50%, #000 74%, rgba(0,0,0,.6) 90%, transparent 100%);
              mask-image: radial-gradient(ellipse 130% 130% at 50% 50%, #000 74%, rgba(0,0,0,.6) 90%, transparent 100%);
    }`;
  }
  function ensureLayers() {
    if (!document.getElementById('mts-wall-css')) {
      const s = document.createElement('style');
      s.id = 'mts-wall-css';
      s.textContent = layerStyle();
      (document.head || document.documentElement).appendChild(s);
    }
    ['mts-wall-amb', 'mts-wall', 'mts-scrim', 'mts-overlay', 'mts-vig', 'mts-sticker'].forEach((id) => {
      if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); }
    });
  }

  function overlayCss(kind, accent) {
    switch (kind) {
      case 'grain': return 'repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 1px, transparent 1px 3px)';
      case 'stars': return `radial-gradient(1.6px 1.6px at 18% 22%, ${accent}cc, transparent 60%), radial-gradient(1.8px 1.8px at 42% 76%, ${accent}bb, transparent 60%)`;
      case 'embers': return 'radial-gradient(2px 2px at 24% 78%, rgba(224,122,43,.85), transparent 60%)';
      default: return '';
    }
  }

  function paint() { try { paintInner(); } catch (e) { document.documentElement.setAttribute('data-mts-err', 'paint:' + ((e && e.message) || e)); } }
  function paintInner() {
    ensureLayers();
    const root = document.documentElement;
    root.setAttribute('data-mts-wall', state.on ? '1' : '0');
    root.setAttribute('data-mts-pack', clean(state.pack, 40));
    root.setAttribute('data-mts-hiread', state.hiRead ? '1' : '0');
    root.setAttribute('data-mts-colglass', state.colGlass ? '1' : '0');
    root.setAttribute('data-mts-fit', state.fit || 'contain');
    root.style.setProperty('--mts-fw', String([400, 500, 600].indexOf(Number(state.fw)) !== -1 ? Number(state.fw) : 400));
    root.style.setProperty('--mts-ts', state.ts === 'none' ? 'none'
      : (state.ts === 'strong'
        ? '0 1px 2px rgba(0,0,0,.9), 0 0 12px rgba(0,0,0,.65)'
        : '0 1px 2px rgba(0,0,0,.55)'));

    const wall = document.getElementById('mts-wall');
    const amb = document.getElementById('mts-wall-amb');
    const scrim = document.getElementById('mts-scrim');
    const ov = document.getElementById('mts-overlay');
    const stick = document.getElementById('mts-sticker');
    if (!wall) return;

    const okUrl = state.on && isBlob(wallUrl) ? `url("${wallUrl}")` : 'none';
    wall.style.backgroundImage = okUrl;
    // Safety net: if the blob died after a refresh, refetch it from cache instead of a black screen
    if (state.on && isBlob(wallUrl) && wall.getAttribute('data-src') !== wallUrl) {
      wall.setAttribute('data-src', wallUrl);
      const probe = new Image();
      probe.onerror = async () => {
        if (wall.getAttribute('data-retry') === wallUrl) {
          root.setAttribute('data-mts-wallerr', '1');
          return;
        }
        wall.setAttribute('data-retry', wallUrl);
        try {
          const rec = state.wallId ? await cacheGet(state.wallId) : null;
          if (rec && rec.blob) {
            const url = mkUrl(rec.blob);
            if (isBlob(url)) { wallUrl = url; paint(); }
          }
        } catch (e) { /* ignore */ }
      };
      probe.src = wallUrl;
    }
    wall.style.filter = state.blur ? `blur(${state.blur}px)` : 'none';
    wall.style.backgroundPosition = ['center', 'top', 'bottom', 'left', 'right'].indexOf(state.focal) !== -1 ? state.focal : 'center';
    const fit = ['contain', 'cover', 'stretch'].indexOf(state.fit) !== -1 ? state.fit : 'contain';
    wall.style.backgroundSize = fit === 'contain' ? 'contain' : (fit === 'stretch' ? '100% 100%' : 'cover');
    if (amb) amb.style.backgroundImage = (okUrl !== 'none' && fit === 'contain') ? okUrl : 'none';

    const pct = state.on ? Math.min(85, Math.max(0, Math.round(Number(state.scrim) || 0))) : 0;
    scrim.style.setProperty('background', state.on ? (state.scrimColor || '#000000') : 'none', 'important');
    scrim.style.setProperty('opacity', String(pct / 100), 'important');
    scrim.setAttribute('data-pct', String(pct));
    document.documentElement.setAttribute('data-mts-scrim', String(pct));
    try {
      const sIn = document.querySelector('#mts-wp .sl2 input');
      if (sIn && String(sIn.value) !== String(pct)) sIn.value = String(pct);
    } catch (e) {}

    const css = state.fx !== 'none' ? overlayCss(state.fx, '#ffffff') : '';
    ov.style.background = state.on && css ? css : 'none';
    ov.style.opacity = css ? '.22' : '0';

    stick.replaceChildren();
    if (state.on && isBlob(stickerUrl)) {
      const im = document.createElement('img');
      im.alt = '';
      im.setAttribute('src', stickerUrl);
      im.style.cssText = 'right:16px;top:16px';
      stick.appendChild(im);
    }
  }

  async function setWallById(id) {
    let url = urlCache.get(id) || null;
    if (!url) {
      const rec = await cacheGet(id);
      if (!rec || !rec.blob) return false;
      url = mkUrl(rec.blob);
      urlCache.set(id, url);
    }
    if (wallUrl && wallUrl !== url) {
      const oldKey = [...urlCache.entries()].find(([, u]) => u === wallUrl);
      if (oldKey) urlCache.delete(oldKey[0]); else URL.revokeObjectURL(wallUrl);
    }
    wallUrl = url; state.wallId = id; state.on = true;
    paint(); await cfgSet('wallState', state);
    return true;
  }

  async function saveWall(blob, meta) {
    const id = (meta && meta.key) || ('w-' + Date.now().toString(36));
    const n = await normalize(blob, blob.type || 'image/jpeg');
    await cachePut(id, n.blob, (meta && meta.src) || 'local', n.note);
    return setWallById(id);
  }

  /* ================= UI ================= */
  const UI = {
    cat: 'anime', page: 1, busy: false, offline: false, packFilter: '',
    seen: new Set(), blocked: new Set(), exhausted: false, io: null, chip: '', mode: 'all'
  };

  const thumbQ = [];
  let thumbBusy = 0;
  function queueThumb(url, id, img) { thumbQ.push({ url, id, img, tries: 0 }); pumpThumbs(); }
  function pumpThumbs() {
    while (thumbBusy < 3 && thumbQ.length) {
      const job = thumbQ.shift(); thumbBusy++;
      viaSW({ type: 'mts:fetch', url: job.url })
        .then((r) => {
          const u = mkUrl(blobOf(r.b64, r.mime));
          job.img.setAttribute('src', u);
          if (job.img.parentElement) job.img.parentElement.classList.add('loaded');
        })
        .catch(() => {
          if (job.tries < 2) { job.tries++; thumbQ.push(job); }
          else if (job.img.parentElement) job.img.parentElement.classList.add('failed');
        })
        .finally(() => { thumbBusy--; setTimeout(pumpThumbs, 140); });
    }
  }

  function uiCss() {
    return `
    #mts-wp { display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto; min-height: 0; }
    #mts-wp .wp-head { display: flex; flex-direction: column; gap: 6px; flex: 0 0 auto; }
    #mts-wp .label { font-size: 10.5px; color: var(--text-tertiary,#999); margin: 2px; }
    #mts-wp .chip { font: inherit; font-size: 11px; padding: 5px 9px; border-radius: 9px; cursor: pointer;
      background: transparent; color: var(--text-secondary,#bbb); border: 1px solid var(--fill-divider,#333); white-space: nowrap; }
    #mts-wp .chip.on, #mts-wp .chip:hover { background: var(--hatch-accent,#34D399); color: var(--text-on-accent,#111); border-color: transparent; }
    #mts-wp .chip.danger { color: #ff8f8f; border-color: #ff8f8f55; }
    #mts-wp .cats { display: flex; gap: 5px; flex-wrap: wrap; }
    #mts-wp .packs { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; max-height: 104px; overflow-y: auto; }
    #mts-wp .packs button { font: inherit; font-size: 11px; padding: 6px; border-radius: 9px; cursor: pointer;
      background: var(--fill-tertiary,#222); color: var(--text-primary,#eee); border: 1px solid var(--fill-divider,#333);
      line-height: 1.2; white-space: normal; min-height: 32px; }
    #mts-wp .packs button.on { border-color: var(--hatch-accent,#34D399); }
    #mts-wp .chips { display: flex; gap: 5px; overflow-x: auto; overflow-y: hidden; padding-bottom: 2px; flex-wrap: nowrap; }
    #mts-wp .chips .chip { font-size: 10.5px; padding: 4px 9px; border-radius: 999px; flex: 0 0 auto; }
    #mts-wp .row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    #mts-wp input[type="search"], #mts-wp input[type="url"] {
      flex: 1; min-width: 0; font: inherit; font-size: 12px; padding: 6px 9px; border-radius: 9px;
      background: var(--fill-tertiary,#222); border: 1px solid var(--fill-divider,#333); color: var(--text-primary,#fff); direction: rtl; }
    #mts-wp .go { font: inherit; font-size: 11.5px; padding: 6px 10px; border-radius: 9px; cursor: pointer;
      background: var(--hatch-accent,#34D399); color: var(--text-on-accent,#111); border: none; }
    #mts-wp .srcrow { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
    #mts-wp .gal { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: max-content;
      gap: 7px; align-content: start; align-items: start; padding: 2px 4px 4px 2px; scrollbar-width: thin; }
    #mts-wp .gal .th { position: relative; width: 100%; height: 0; padding-bottom: 100%;
      border-radius: 10px; overflow: hidden; background: var(--fill-tertiary,#222);
      cursor: pointer; border: 1px solid var(--fill-divider,#333); box-sizing: border-box; }
    #mts-wp .gal .th img { position: absolute; inset: 0; width: 100%; height: 100%;
      object-fit: cover; display: block; opacity: 0; transition: opacity .2s; }
    #mts-wp .gal .th.loaded img { opacity: 1; }
    #mts-wp .gal .th.on { border-color: var(--hatch-accent,#34D399); }
    #mts-wp .gal .th .res { position: absolute; inset: auto 0 0 0; font-size: 9px; padding: 1px 4px; background: #000a; color: #fff; text-align: center; }
    #mts-wp .gal .th .cached { position: absolute; top: 3px; left: 3px; font-size: 9px; padding: 1px 4px;
      border-radius: 6px; background: var(--hatch-accent,#34D399); color: var(--text-on-accent,#111); }
    #mts-wp .gal .th .hide { position: absolute; top: 3px; right: 3px; width: 18px; height: 18px; border-radius: 50%;
      display: none; align-items: center; justify-content: center; font-size: 11px; cursor: pointer; background: #000b; color: #fff; }
    #mts-wp .gal .th:hover .hide { display: flex; }
    #mts-wp .gal .th.loading::before { content: ''; position: absolute; inset: 0; z-index: 2; background: #0008; }
    #mts-wp .gal .th.loading::after { content: ''; position: absolute; top: 50%; left: 50%; width: 18px; height: 18px;
      margin: -9px 0 0 -9px; z-index: 3; border-radius: 50%; border: 2px solid #fff6; border-top-color: #fff; animation: mtsSpin .8s linear infinite; }
    @keyframes mtsSpin { to { transform: rotate(360deg); } }
    #mts-wp .sk { border-radius: 10px; height: 0; padding-bottom: 100%; background: linear-gradient(100deg,
      var(--fill-tertiary,#222) 30%, var(--fill-secondary,#2a2a2a) 50%, var(--fill-tertiary,#222) 70%);
      background-size: 220% 100%; animation: mtsSk 1.1s linear infinite; }
    @keyframes mtsSk { from { background-position: 120% 0; } to { background-position: -20% 0; } }
    #mts-wp .msg { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 8px; align-items: center;
      justify-content: center; text-align: center; font-size: 11.5px; color: var(--text-secondary,#bbb);
      padding: 14px 8px; border: 1px dashed var(--fill-divider,#333); border-radius: 10px; }
    #mts-wp .msg button { font: inherit; font-size: 11.5px; padding: 6px 12px; border-radius: 9px; cursor: pointer;
      background: var(--hatch-accent,#34D399); color: var(--text-on-accent,#111); border: none; }
    #mts-wp .sentinel { grid-column: 1 / -1; height: 24px; }
    #mts-wp details { border: 1px solid var(--fill-divider,#333); border-radius: 10px; padding: 6px 8px;
      flex: 0 0 auto; max-height: 46vh; overflow-y: auto; overscroll-behavior: contain;
      scrollbar-width: thin; scrollbar-color: var(--hatch-accent,#34D399) transparent; }
    #mts-wp details::-webkit-scrollbar { width: 8px; }
    #mts-wp details::-webkit-scrollbar-thumb { background: var(--hatch-accent,#34D399); border-radius: 8px; }
    #mts-wp summary { cursor: pointer; font-size: 11px; color: var(--text-secondary,#bbb);
      position: sticky; top: -6px; z-index: 2; padding: 4px 0;
      background: var(--fill-secondary-elevated, #1A2E28); }
    #mts-wp .sec { border-top: 1px solid var(--fill-divider,#333); padding-top: 8px; margin-top: 8px; display: flex; flex-direction: column; gap: 8px; }
    #mts-wp .sec:first-of-type { border-top: 0; padding-top: 0; margin-top: 4px; }
    #mts-wp .sec-title { font-size: 10px; letter-spacing: .3px; color: var(--text-tertiary,#999); }
    #mts-wp .sl2 { display: flex; flex-direction: column; gap: 4px; }
    #mts-wp .sl2-top { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--text-secondary,#bbb); }
    #mts-wp .sl2-top b { color: var(--hatch-accent,#34D399); font-weight: 600; font-size: 10.5px; direction: ltr; }
    #mts-wp input[type="range"] { width: 100%; direction: ltr; accent-color: var(--hatch-accent,#34D399); }
    #mts-wp .seg { display: flex; gap: 6px; flex-wrap: wrap; }
    #mts-wp .seg button { flex: 1 1 28%; min-width: 76px; font: inherit; font-size: 11px; padding: 7px 6px;
      border-radius: 9px; cursor: pointer; background: transparent; color: var(--text-secondary,#bbb); border: 1px solid var(--fill-divider,#333); }
    #mts-wp .seg button.on { background: var(--hatch-accent,#34D399); color: var(--text-on-accent,#111); border-color: transparent; }
    #mts-wp .note { font-size: 10px; color: var(--text-quaternary,#777); direction: rtl; line-height: 1.5; }
    `;
  }

  /* ================= UI construction ================= */
  function mountUI(box, api) {
    if (!document.getElementById('mts-wp-css')) {
      const s = document.createElement('style');
      s.id = 'mts-wp-css';
      s.textContent = uiCss();
      (document.head || document.documentElement).appendChild(s);
    }
    box.id = 'mts-wp';
    box.replaceChildren();

    const head = el('div', 'wp-head');
    box.appendChild(head);

    const cats = el('div', 'cats');
    CATS.forEach((c) => {
      const b = el('button', 'chip' + (UI.cat === c.id ? ' on' : ''), c.label);
      b.addEventListener('click', () => {
        UI.cat = c.id;
        [...cats.children].forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        renderPacks();
      });
      cats.appendChild(b);
    });
    head.appendChild(cats);

    const packSearch = document.createElement('input');
    packSearch.type = 'search';
    packSearch.placeholder = 'Filter packs…';
    head.appendChild(packSearch);

    const packsBox = el('div', 'packs');
    head.appendChild(packsBox);
    const chipsWrap = el('div', 'chips');
    head.appendChild(chipsWrap);

    const row = el('div', 'row');
    const q = document.createElement('input');
    q.type = 'search';
    const go = el('button', 'go', 'Search');
    row.appendChild(q); row.appendChild(go);
    head.appendChild(row);

    const srcRow = el('div', 'srcrow');
    const srcBtn = el('button', 'chip', 'Source: Auto');
    const offlineBtn = el('button', 'chip', 'Saved');
    srcRow.appendChild(srcBtn); srcRow.appendChild(offlineBtn);
    head.appendChild(srcRow);

    const gal = el('div', 'gal');
    box.appendChild(gal);
    const sentinel = el('div', 'sentinel');
    gal.appendChild(sentinel);

    /* ---------- Settings ---------- */
    const det = document.createElement('details');
    const sum = document.createElement('summary');
    sum.textContent = 'Wallpaper settings';
    det.appendChild(sum);

    const sec = (title) => {
      const d = el('div', 'sec');
      if (title) d.appendChild(el('div', 'sec-title', title));
      det.appendChild(d);
      return d;
    };

    const secA = sec('Adjust');
    const ranges = [];
    const mkSlider = (host, label, key, min, max, fmt) => {
      const r = el('div', 'sl2');
      const top = el('div', 'sl2-top');
      top.appendChild(el('span', '', label));
      const out = el('b', '', fmt(state[key]));
      top.appendChild(out);
      r.appendChild(top);
      const inp = document.createElement('input');
      inp.type = 'range'; inp.min = min; inp.max = max; inp.value = state[key];
      inp.addEventListener('input', () => {
        state[key] = Number(inp.value);
        out.textContent = fmt(inp.value);
        paint(); cfgSet('wallState', state);
      });
      r.appendChild(inp);
      host.appendChild(r);
      ranges.push({ key, inp, out, fmt });
    };
    mkSlider(secA, 'Wallpaper dim', 'scrim', 0, 85, (v) => v + '%');
    mkSlider(secA, 'Wallpaper blur', 'blur', 0, 20, (v) => v + 'px');

    const secB = sec('Chat view');
    const seg = (host, items, isOn, onPick) => {
      const wrap = el('div', 'seg');
      const btns = [];
      items.forEach(([v, t]) => {
        const b = el('button', isOn(v) ? 'on' : '', t);
        b.addEventListener('click', () => { onPick(v); btns.forEach((x) => x.classList.toggle('on', x === b)); });
        btns.push(b); wrap.appendChild(b);
      });
      host.appendChild(wrap);
      return { sync: (fn) => btns.forEach((b, i) => b.classList.toggle('on', fn(items[i][0]))) };
    };
    const segChat = seg(secB, [['clear', 'Clear'], ['blur', 'Frosted glass']],
      (v) => (v === 'blur') === !!state.colGlass,
      (v) => { state.colGlass = (v === 'blur'); paint(); cfgSet('wallState', state); });
    const segFit = seg(secB, [['contain', 'Contain'], ['cover', 'Cover'], ['stretch', 'Stretch']],
      (v) => (state.fit || 'contain') === v,
      (v) => { state.fit = v; paint(); cfgSet('wallState', state); });
    const segFocal = seg(secB, [['center', 'Center'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']],
      (v) => state.focal === v,
      (v) => { state.focal = v; paint(); cfgSet('wallState', state); });

    const secC = sec('Custom image');
    const rowUp = el('div', 'row');
    const up = el('button', 'chip', 'Upload from device');
    const fi = document.createElement('input');
    fi.type = 'file'; fi.accept = 'image/png,image/jpeg,image/webp,image/gif'; fi.style.display = 'none';
    up.addEventListener('click', () => fi.click());
    const st = el('button', 'chip', 'Corner sticker');
    const si = document.createElement('input');
    si.type = 'file'; si.accept = 'image/png,image/webp,image/gif'; si.style.display = 'none';
    st.addEventListener('click', () => si.click());
    rowUp.appendChild(up); rowUp.appendChild(st); rowUp.appendChild(fi); rowUp.appendChild(si);
    secC.appendChild(rowUp);

    const rowSt = el('div', 'row');
    const stClear = el('button', 'chip danger', 'Remove sticker');
    stClear.addEventListener('click', async () => {
      if (state.sticker) await cacheDel(state.sticker);
      if (stickerUrl) { URL.revokeObjectURL(stickerUrl); stickerUrl = null; }
      state.sticker = ''; paint(); cfgSet('wallState', state); syncSticker();
    });
    rowSt.appendChild(stClear);
    secC.appendChild(rowSt);

    const rowUrl = el('div', 'row');
    const urlInput = document.createElement('input');
    urlInput.type = 'url';
    urlInput.placeholder = 'Direct image URL…';
    const urlGo = el('button', 'chip', 'Apply');
    rowUrl.appendChild(urlInput); rowUrl.appendChild(urlGo);
    secC.appendChild(rowUrl);

    /* ---------- Typography ---------- */
    const secF = sec('Typography');
    const segWeight = seg(secF, [['400', 'Regular'], ['500', 'Medium'], ['600', 'Bold']],
      (v) => String(state.fw || 400) === v,
      (v) => { state.fw = Number(v); paint(); cfgSet('wallState', state); });
    const segShadow = seg(secF, [['none', 'No shadow'], ['soft', 'Soft'], ['strong', 'Strong']],
      (v) => (state.ts || 'soft') === v,
      (v) => { state.ts = v; paint(); cfgSet('wallState', state); });

    /* ---------- Network gate ---------- */
    const secN = sec('Network & privacy');
    const netState = el('div', 'note');
    const rowNet = el('div', 'row');
    const grantBtn = el('button', 'chip', 'Enable online gallery');
    const killBtn = el('button', 'chip danger', 'Fully local mode');
    rowNet.appendChild(grantBtn); rowNet.appendChild(killBtn);
    secN.appendChild(rowNet);
    secN.appendChild(netState);

    /* ---------- General ---------- */
    const secD = sec('General');
    secD.appendChild(el('div', 'sec-title', 'Visual effect (optional)'));
    const segFx = seg(secD, [['none', 'None'], ['grain', 'Noise'], ['stars', 'Stars'], ['embers', 'Embers']],
      (v) => (state.fx || 'none') === v,
      (v) => { state.fx = v; paint(); cfgSet('wallState', state); });

    const rowGen = el('div', 'row');
    const hi = el('button', 'chip' + (state.hiRead ? ' on' : ''), 'High readability');
    hi.addEventListener('click', () => { state.hiRead = !state.hiRead; hi.classList.toggle('on', state.hiRead); paint(); cfgSet('wallState', state); });
    const clearBtn = el('button', 'chip danger', 'Remove wallpaper');
    clearBtn.addEventListener('click', async () => { state.on = false; state.wallId = ''; dropUrl(wallUrl); wallUrl = null; paint(); await cfgSet('wallState', state); syncSticker(); });

    const resetRow = document.createElement('button');
    resetRow.type = 'button'; resetRow.className = 'btn';
    resetRow.textContent = 'Reset all wallpaper layers (dim / blur / effect)';
    resetRow.addEventListener('click', async () => {
      state.scrim = 0; state.blur = 0; state.fx = 'none';
      paint();
      await cfgSet('wallState', state);
      syncRanges(); syncControls();
      if (segFx.sync) segFx.sync((v) => (state.fx || 'none') === v);
      resetRow.textContent = 'Reset done ✓';
      setTimeout(() => { resetRow.textContent = 'Reset all wallpaper layers (dim / blur / effect)'; }, 1600);
    });
    secD.appendChild(resetRow);
    secD.appendChild(Object.assign(document.createElement('div'), { className: 'note', textContent: 'Note: the reset button sets dim to 0%, blur to 0px and effect to "none" — handy if an old value got stuck.' }));


    rowGen.appendChild(hi); rowGen.appendChild(clearBtn);
    secD.appendChild(rowGen);

    det.appendChild(el('div', 'note', 'Quality ≤1080p · SFW · cached inside the extension · no network in local mode.'));
    box.appendChild(det);

    function syncSticker() {
      stClear.disabled = !state.sticker;
      stClear.style.opacity = state.sticker ? '1' : '.45';
      stClear.textContent = state.sticker ? 'Sticker removed ✓' : 'No sticker';
    }
    function syncRanges() { ranges.forEach((r) => { r.inp.value = state[r.key]; r.out.textContent = r.fmt(state[r.key]); }); }
    function syncSegs() {
      segChat.sync((v) => (v === 'blur') === !!state.colGlass);
      segFit.sync((v) => (state.fit || 'contain') === v);
      segFocal.sync((v) => state.focal === v);
      segFx.sync((v) => (state.fx || 'none') === v);
      segWeight.sync((v) => String(state.fw || 400) === v);
      segShadow.sync((v) => (state.ts || 'soft') === v);
    }
    function syncNet() {
      killBtn.classList.toggle('on', !!offlineOnly);
      killBtn.textContent = offlineOnly ? 'Local mode: on ✓' : 'Turn on local mode';
      grantBtn.style.display = onlineGranted ? 'none' : '';
      netState.textContent = offlineOnly
        ? 'Status: fully local — zero network requests (packs + upload + saved images work).'
        : (onlineGranted ? 'Status: online — the gallery works and you can block it at any time.' : 'Status: no network permission — click "Enable online gallery".');
    }
    function syncControls() { syncRanges(); syncSegs(); syncSticker(); syncNet(); }

    function normalizeScrimOnApply() {
      // Automatic dim = 0 by default (the user raises it if they want)
      if (!Number.isFinite(Number(state.scrim))) state.scrim = 0;
      state.scrim = Math.min(85, Math.max(0, Number(state.scrim) || 0));
      paint();
      syncRanges();
    }

    /* ================= Behavior ================= */
    function packOf() { return PACKS.find((p) => p.id === state.pack) || null; }

    function renderPacks() {
      packsBox.replaceChildren();
      const f = (UI.packFilter || '').toLowerCase();
      PACKS.filter((p) => p.cat === UI.cat && (!f || (p.label + ' ' + p.chips.join(' ')).toLowerCase().includes(f)))
        .forEach((p) => {
          const b = el('button', state.pack === p.id ? 'on' : '', p.label);
          b.addEventListener('click', () => selectPack(p));
          packsBox.appendChild(b);
        });
    }

    function renderChips(pack, activeChip) {
      chipsWrap.replaceChildren();
      if (!pack) return;
      const all = el('button', 'chip' + (!activeChip ? ' on' : ''), 'All (' + pack.label + ')');
      all.addEventListener('click', () => { UI.mode = 'all'; UI.chip = ''; q.value = ''; renderChips(pack, ''); resetGallery(); startQuery(pack, 'all'); });
      chipsWrap.appendChild(all);
      pack.chips.forEach((c) => {
        const b = el('button', 'chip' + (activeChip === c ? ' on' : ''), c);
        b.addEventListener('click', () => { UI.mode = 'chip'; UI.chip = c; q.value = ''; renderChips(pack, c); resetGallery(); startQuery(pack, c); });
        chipsWrap.appendChild(b);
      });
    }

    function selectPack(pack) {
      state.pack = pack.id;
      [...packsBox.children].forEach((c) => c.classList.remove('on'));
      const btn = [...packsBox.children].find((c) => c.textContent === pack.label);
      if (btn) btn.classList.add('on');
      if (UI.onApplyPack) { try { UI.onApplyPack(pack); } catch (e) { document.documentElement.setAttribute('data-mts-err', 'apply:' + e.message); } }
      cfgSet('wallState', state);
      UI.mode = 'all'; UI.chip = '';
      normalizeScrimOnApply();
      q.value = ''; q.placeholder = pack.label;
      renderChips(pack, '');
      resetGallery();
      startQuery(pack, 'all');
    }

    function resetGallery() {
      if (UI.io) { UI.io.disconnect(); UI.io = null; }
      UI.seen = new Set(); UI.page = 1; UI.exhausted = false; UI.busy = false;
      // Revoke every thumbnail blob URL before the cards leave the DOM.
      gal.querySelectorAll('img').forEach((im) => { if (im.src && im.src.indexOf('blob:') === 0) dropUrl(im.src); });
      [...gal.children].forEach((n) => { if (n !== sentinel) n.remove(); });
    }
    function skeleton(n) { for (let i = 0; i < (n || 9); i++) gal.insertBefore(el('div', 'sk'), sentinel); }

    function message(text, retry, actionLabel, action) {
      [...gal.children].forEach((n) => { if (n !== sentinel) n.remove(); });
      const b = el('div', 'msg');
      b.appendChild(el('span', '', text));
      if (actionLabel && action) {
        const a = el('button', '', actionLabel);
        a.addEventListener('click', action);
        b.appendChild(a);
      }
      if (retry) {
        const r = el('button', '', 'Retry');
        r.addEventListener('click', () => startQuery(packOf(), UI.mode === 'all' ? 'all' : UI.chip));
        b.appendChild(r);
      }
      gal.insertBefore(b, sentinel);
    }

    function offlineBlocked() {
      if (offlineOnly) return 'offline';
      if (!onlineGranted) return 'no-perm';
      return null;
    }

    /* ================= Queries ================= */
    function effSource(pack) {
      if (state.source !== 'auto') return state.source;
      return pack && pack.cat === 'anime' ? 'danbooru' : 'wallhaven';
    }

    async function queryOnce(pack, mode, page) {
      const src = effSource(pack);
      if (src === 'nekos') {
        const r = await viaSW({ type: 'mts:fetch', url: 'https://nekos.best/api/v2/neko?amount=20' });
        return nekosRows(r.json);
      }
      const term = mode === 'all'
        ? (src === 'danbooru' ? pack.series : String(pack.series).replace(/_/g, ' '))
        : mode;

      if (src === 'danbooru') {
        let rows = [];
        if (mode === 'all') {
          rows = danbooruRows((await viaSW({ type: 'mts:fetch',
            url: 'https://danbooru.donmai.us/posts.json?limit=40&page=' + (page || 1) + '&tags=' + encodeURIComponent(dq(pack.series)) })).json);
          if (!rows.length) {
            const lists = await Promise.all(pack.chips.slice(0, 3).map(async (c) => {
              const tag = '*' + String(c).trim().split(/\s+/)[0].toLowerCase() + '*';
              return danbooruRows((await viaSW({ type: 'mts:fetch',
                url: 'https://danbooru.donmai.us/posts.json?limit=40&page=1&tags=' + encodeURIComponent(dq(tag)) })).json);
            }));
            rows = interleave(lists);
          }
        } else {
          const full = '*' + String(term).replace(/\s+/g, '_') + '*';
          rows = danbooruRows((await viaSW({ type: 'mts:fetch',
            url: 'https://danbooru.donmai.us/posts.json?limit=40&page=' + (page || 1) + '&tags=' + encodeURIComponent(dq(full)) })).json);
          if (!rows.length) {
            const short = '*' + String(term).split(/\s+/)[0].toLowerCase() + '*';
            rows = danbooruRows((await viaSW({ type: 'mts:fetch',
              url: 'https://danbooru.donmai.us/posts.json?limit=40&page=1&tags=' + encodeURIComponent(dq(short)) })).json);
          }
        }
        return rows;
      }

      // Wallhaven — scope the character with its series to avoid ambiguity ("Hornet" is also a fighter jet)
      const seriesWords = String(pack.series || '').replace(/_/g, ' ');
      const withSeries = (q0) => {
        const q1 = String(q0 || '').trim();
        if (!q1) return seriesWords;
        const lc = q1.toLowerCase();
        if (seriesWords && lc.indexOf(seriesWords.toLowerCase()) === -1 &&
            seriesWords.toLowerCase().split(' ').every((w) => w.length < 4 || lc.indexOf(w) === -1)) {
          return q1 + ' ' + seriesWords;
        }
        return q1;
      };
      document.documentElement.setAttribute('data-mts-q', withSeries(term).slice(0, 60));
      const p = new URLSearchParams({
        q: withSeries(term) + ' ' + SFW_EXCLUDE + '',
        purity: '100',
        categories: pack && pack.cat === 'anime' ? '010' : '110',
        sorting: 'relevance', order: 'desc',
        atleast: TARGET_W + 'x' + TARGET_H,
        ratios: '16x9,16x10,21x9',
        per_page: '24'
      });
      if (page > 1) p.set('page', String(page));
      if (mode === 'all') {
        const chars = pack.chips.slice(0, 3);
        let firstErr = null;
        const guard = (pr) => pr.catch((e) => { if (!firstErr) firstErr = e; return []; });
        const lists = await Promise.all([
          guard(whFetch('https://wallhaven.cc/api/v1/search?' + p.toString()).then((r) => wallhavenRows(r.json))),
          ...chars.map((c) => {
            const pp = new URLSearchParams(p.toString());
            pp.set('q', withSeries(c) + ' ' + SFW_EXCLUDE + '');
            return guard(whFetch('https://wallhaven.cc/api/v1/search?' + pp.toString()).then((r) => wallhavenRows(r.json)));
          })
        ]);
        // An empty grid must never hide the real reason (429, network, permission).
        if (!lists.some((l) => l && l.length) && firstErr) throw firstErr;
        return interleave(lists.map((l) => l.slice(0, 12)));
      }
      return wallhavenRows((await whFetch('https://wallhaven.cc/api/v1/search?' + p.toString())).json);
    }

    const interleave = (lists) => {
      const out = [], max = Math.max(0, ...lists.map((l) => l.length));
      for (let i = 0; i < max; i++) lists.forEach((l) => { if (l[i]) out.push(l[i]); });
      return out;
    };

    async function startQuery(pack, modeOrChip) {
      const mode = modeOrChip === 'all' ? 'all' : modeOrChip;
      await refreshNet();                 // Permission/mode can change from the settings page
      const gate = offlineBlocked();
      if (gate === 'offline') {
        message('Status: fully local — no network requests at all. Use local upload or saved images, or enable the online gallery.',
          false, 'Enable online', () => grantOnline());
        return;
      }
      if (gate === 'no-perm') {
        message('The online gallery needs a one-time permission (without it the extension makes zero network requests).',
          false, 'Enable gallery', () => grantOnline());
        return;
      }
      if (!pack && mode === 'all') { message('Pick a pack or type a name in the search box.', false); return; }

      UI.busy = true;
      [...gal.children].forEach((n) => { if (n !== sentinel && n.classList && n.classList.contains('msg')) n.remove(); });
      skeleton(9);
      try {
        const rows = await queryOnce(pack, mode, UI.page);
        [...gal.children].forEach((n) => { if (n.classList && n.classList.contains('sk')) n.remove(); });
        if (!rows.length) {
          if (UI.page === 1) message('No results — try another chip or switch the source.', true);
          else UI.exhausted = true;
          return;
        }
        addRows(rows);
        if (gal.querySelectorAll('.th').length < 18 && !UI.exhausted) {
          UI.page++;
          addRows(await queryOnce(pack, mode, UI.page));
        }
        watchScroll(pack, mode);
      } catch (e) {
        const m = String((e && e.message) || e);
        if (m === 'offline-mode') message('Local mode is on — the network is blocked.', false, 'Enable online', () => grantOnline());
        else if (m === 'no-permission') message('Network permission is needed once.', false, 'Enable gallery', () => grantOnline());
        else if (/^rate-limited:(\d+)$/.test(m) || /429/.test(m)) {
          const secs = Number(String(m).split(':')[1]) || 30;
          message('Wallhaven is rate-limiting requests (45/min). Cooling down for ' + secs + 's…', false,
            'Retry now', () => startQuery(pack, mode));
          setTimeout(() => { if (!UI.busy) startQuery(pack, mode); }, (secs + 1) * 1000);
        }
        else message('Gallery failed: ' + clean(m, 60), true);
      } finally { UI.busy = false; }
    }

    async function loadMore(pack, mode) {
      if (UI.busy || UI.exhausted || offlineBlocked()) return;
      UI.busy = true;
      try {
        UI.page++;
        const rows = await queryOnce(pack, mode, UI.page);
        if (!rows.length) { UI.exhausted = true; return; }
        addRows(rows);
        if (gal.querySelectorAll('.th').length > 96) UI.exhausted = true;
      } catch (e) { UI.exhausted = true; }
      finally { UI.busy = false; }
    }

    function addRows(rows) {
      rows.forEach((it) => {
        if (!it || !it.key || UI.seen.has(it.key) || UI.blocked.has(it.key)) return;
        if (!hostOk(it.full) && !hostOk(it.thumb)) return;      // Final image-host check
        UI.seen.add(it.key);
        const th = el('div', 'th');
        th.dataset.k = it.key;
        th.title = clean(it.res, 16) + (it.tag ? ' · ' + clean(it.tag, 44) : '');
        const img = document.createElement('img');
        img.alt = ''; img.loading = 'lazy';
        th.appendChild(img);
        th.appendChild(el('span', 'res', clean(String(it.res || '').split('x')[0], 10)));
        const hid = el('span', 'hide', '✕');
        hid.title = 'Hide image';
        hid.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          UI.blocked.add(it.key);
          await cfgSet('blocked', [...UI.blocked]);
          th.remove();
        });
        th.appendChild(hid);
        gal.insertBefore(th, sentinel);
        queueThumb(it.thumb, it.key, img);
        th.addEventListener('click', async () => {
          [...gal.querySelectorAll('.th')].forEach((c) => c.classList.remove('on'));
          th.classList.add('on', 'loading');
          try {
            if (urlCache.has(it.key) || (await cacheList()).some((x) => x.id === it.key)) {
              await setWallById(it.key); normalizeScrimOnApply(); return;
            }
            const r = await viaSW({ type: 'mts:fetch', url: it.full });
            const blob = blobOf(r.b64, r.mime);
            await saveWall(blob, { key: it.key, src: effSource(packOf()) });
            normalizeScrimOnApply();
          } catch (e) {
            const m = String((e && e.message) || e);
            message(m === 'unsupported-image' ? 'This image has an unsupported format (SVG or corrupted).' : 'Cannot load image: ' + clean(m, 40), false);
          } finally { th.classList.remove('loading'); }
        });
      });
    }

    function watchScroll(pack, mode) {
      if (UI.io) UI.io.disconnect();
      UI.io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore(pack, mode);
      }, { root: gal, rootMargin: '260px' });
      UI.io.observe(sentinel);
    }

    function freeSearch(term) {
      const t = String(term || '').trim();
      if (!t) { message('Type an anime, character or game to search.', false); return; }
      const gate = offlineBlocked();
      if (gate) { message(gate === 'offline' ? 'Local mode — the network is blocked.' : 'Network permission required.', false,
        'Enable gallery', () => grantOnline()); return; }
      resetGallery();
      const pack = packOf();
      UI.busy = true;
      skeleton(9);
      const src = state.source === 'auto' ? 'wallhaven' : state.source;
      const run = src === 'danbooru'
        ? (async () => danbooruRows((await viaSW({ type: 'mts:fetch', url: 'https://danbooru.donmai.us/posts.json?limit=40&tags=' + encodeURIComponent(dq('*' + t.replace(/\s+/g, '_') + '*')) })).json))()
        : (src === 'nekos'
          ? (async () => nekosRows((await viaSW({ type: 'mts:fetch', url: 'https://nekos.best/api/v2/neko?amount=20' })).json))()
          : (async () => wallhavenRows((await whFetch('https://wallhaven.cc/api/v1/search?' + new URLSearchParams({ q: t, purity: '100', categories: '110', sorting: 'relevance', atleast: TARGET_W + 'x' + TARGET_H, per_page: '24' }).toString())).json))());
      run.then((rows) => {
        [...gal.children].forEach((n) => { if (n.classList && n.classList.contains('sk')) n.remove(); });
        if (!rows.length) { message('No results for this term.', true); return; }
        addRows(rows);
        UI.mode = 'chip'; UI.chip = t;
        watchScroll(pack, t);
      }).catch((e) => message('Search failed: ' + clean(e.message || e, 50), true))
        .finally(() => { UI.busy = false; });
    }

    async function showOffline() {
      UI.offline = true; offlineBtn.classList.add('on');
      if (UI.io) { UI.io.disconnect(); UI.io = null; }
      [...gal.children].forEach((n) => { if (n !== sentinel) n.remove(); });
      let all = [];
      try { all = await cacheList(); } catch (e) { all = []; }
      if (!all.length) { message('No saved images yet — download one from the gallery or upload your own.', false); return; }
      for (const rec of all) {
        const th = el('div', 'th loaded');
        const img = document.createElement('img');
        img.alt = '';
        try { const got = await cacheGet(rec.id); img.src = mkUrl(got.blob); } catch (e) { continue; }
        th.appendChild(img);
        th.appendChild(el('span', 'res', Math.round((rec.bytes || 0) / 1024) + 'KB'));
        th.appendChild(el('span', 'cached', '✓'));
        const del = el('span', 'hide', '✕');
        del.style.display = 'flex';
        del.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          await cacheDel(rec.id);
          if (state.wallId === rec.id) { state.on = false; state.wallId = ''; paint(); }
          showOffline();
        });
        th.appendChild(del);
        th.addEventListener('click', () => setWallById(rec.id));
        gal.insertBefore(th, sentinel);
      }
    }

    /* ================= Network permissions ================= */
    async function grantOnline() {
      // Content scripts cannot use chrome.permissions → redirect to the options page
      if (!chrome.permissions || typeof chrome.permissions.request !== 'function') {
        try { await viaSW({ type: 'mts:openOptions' }); } catch (e) {}
        message('The settings page is open — click "Enable network permission" once.', false);
        return;
      }
      try {
        const granted = await new Promise((res) => {
          chrome.permissions.request({ origins: OPT_ORIGINS }, (yes) => {
            const err = chrome.runtime && chrome.runtime.lastError;
            res(!!yes && !err);
          });
        });
        onlineGranted = granted;
        if (granted) { offlineOnly = false; await cfgSet('offlineOnly', false); }
        await refreshNet();
        syncNet();
        if (granted) startQuery(packOf(), UI.mode === 'all' ? 'all' : UI.chip);
        else message('The permission was not granted — the extension stays offline (upload and saved images still work).', false);
      } catch (e) {
        message('The permission request failed from the extension context — try again from the extension page.', false);
      }
    }
    grantBtn.addEventListener('click', grantOnline);
    killBtn.addEventListener('click', async () => {
      offlineOnly = !offlineOnly;
      await cfgSet('offlineOnly', offlineOnly);
      syncNet();
      if (offlineOnly) message('Local mode is on — zero network requests.', false);
      else startQuery(packOf(), UI.mode === 'all' ? 'all' : UI.chip);
    });

    /* ================= Events ================= */
    go.addEventListener('click', () => {
      const t = q.value.trim();
      if (!t) {
        const pack = packOf();
        if (pack) { UI.mode = 'all'; UI.chip = ''; renderChips(pack, ''); resetGallery(); startQuery(pack, 'all'); }
        else message('Type an anime, character or game to search.', false);
        return;
      }
      freeSearch(t);
    });
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });
    q.addEventListener('input', () => {
      if (q.value.trim() === '' && packOf()) { UI.mode = 'all'; UI.chip = ''; renderChips(packOf(), ''); }
    });

    offlineBtn.addEventListener('click', () => {
      if (UI.offline) {
        UI.offline = false; offlineBtn.classList.remove('on');
        const pack = packOf();
        if (pack) { resetGallery(); startQuery(pack, UI.mode === 'all' ? 'all' : UI.chip); }
      } else showOffline();
    });

    const SRC_LABEL = { auto: 'Auto', wallhaven: 'Wallhaven', nekos: 'nekos.best' };
    function paintSrc() { srcBtn.textContent = 'Source: ' + (SRC_LABEL[state.source] || SRC_LABEL.auto); }
    srcBtn.addEventListener('click', () => {
      state.source = state.source === 'auto' ? 'wallhaven' : (state.source === 'wallhaven' ? 'nekos' : 'auto');
      paintSrc(); cfgSet('wallState', state);
      const pack = packOf();
      if (pack) { resetGallery(); startQuery(pack, UI.mode === 'all' ? 'all' : UI.chip); }
    });

    packSearch.addEventListener('input', () => { UI.packFilter = packSearch.value.trim(); renderPacks(); });

    urlGo.addEventListener('click', async () => {
      const u = urlInput.value.trim();
      if (!/^https:\/\/[^\s"'<>]{8,500}$/.test(u)) { message('A direct https image URL is required.', false); return; }
      if (offlineOnly) { message('Local mode — the network is blocked.', false); return; }
      try {
        const r = await viaSW({ type: 'mts:fetch', url: u });
        const blob = blobOf(r.b64, r.mime);
        await saveWall(blob, { key: 'url-' + Date.now().toString(36), src: 'url' });
        urlInput.value = '';
      } catch (e) {
        const m = String((e && e.message) || e);
        message(m === 'host-not-allowed' ? 'This source is not allowlisted — download the image and upload it.' : 'Failed: ' + clean(m, 40), false);
      }
    });

    fi.addEventListener('change', async () => {
      const f = fi.files && fi.files[0]; fi.value = '';
      if (!f) return;
      if (f.size > MAX_IMG) { message('Image is larger than 4MB.', false); return; }
      try {
        await saveWall(f, { key: 'up-' + Date.now().toString(36), src: 'upload' });
      } catch (e) {
        message(e.message === 'unsupported-image' ? 'Unsupported format (PNG/JPEG/WEBP/GIF only).' : 'Upload failed: ' + clean(e.message, 40), false);
      }
    });

    si.addEventListener('change', async () => {
      const f = si.files && si.files[0]; si.value = '';
      if (!f) return;
      if (f.size > MAX_IMG) { message('Sticker is larger than 4MB.', false); return; }
      try {
        const n = await normalize(f, f.type);
        const id = 's-' + Date.now().toString(36);
        await cachePut(id, n.blob, 'sticker', n.note);
        if (stickerUrl) URL.revokeObjectURL(stickerUrl);
        stickerUrl = mkUrl(n.blob);
        state.sticker = id; paint(); cfgSet('wallState', state); syncSticker();
      } catch (e) { message('Sticker failed: ' + clean(e.message, 40), false); }
    });

    /* ================= UI boot ================= */
    paintSrc();
    syncControls();
    onNetChange = () => { try { syncNet(); } catch (e) {} };
    try {
      chrome.storage.onChanged.addListener((ch, area) => {
        if (area !== 'local') return;
        if (ch.offlineOnly) { offlineOnly = !!ch.offlineOnly.newValue; if (onNetChange) onNetChange(); }
      });
    } catch (e) {}
    refreshNet();
    const init = packOf() || PACKS.filter((p) => p.cat === UI.cat)[0];
    if (init) {
      UI.cat = init.cat;
      [...cats.children].forEach((x) => x.classList.toggle('on', x.textContent === (CATS.find((c) => c.id === UI.cat) || {}).label));
      renderPacks();
      q.placeholder = init.label;
      q.value = '';
      renderChips(init, '');
      startQuery(init, 'all');
    } else {
      renderPacks(); renderChips(null);
    }

    return { startQuery, showOffline, syncNet };
  }

  /* ================= Boot ================= */
  /*One-time migration from the old page-origin storage, then wipe it */
  function legacyMigrate() {
    return new Promise((resolve) => {
      let req;
      try { req = indexedDB.open('mts_wall'); } catch (e) { return resolve(null); }   // security-check: allow-migration
      req.onblocked = () => resolve(null);
      req.onerror = () => resolve(null);
      req.onsuccess = () => {
        const d = req.result;
        const finish = (rows) => {
          try { d.close(); } catch (e) {}
          try { indexedDB.deleteDatabase('mts_wall'); } catch (e) {}                  // security-check: allow-migration
          resolve(rows);
        };
        try {
          if (!d.objectStoreNames.contains('kv')) return finish(null);
          const tx = d.transaction('kv', 'readonly').objectStore('kv').getAll();
          tx.onsuccess = () => finish(tx.result || []);
          tx.onerror = () => finish(null);
        } catch (e) { finish(null); }
      };
    });
  }

  async function init(opts) {
    let saved = await cfgGet('wallState', null);
    if (!saved) {
      const rows = await legacyMigrate();
      if (Array.isArray(rows) && rows.length) {
        const st = rows.find((r) => r.k === 'state');
        const bl = rows.find((r) => r.k === 'blocked');
        if (st && st.v && typeof st.v === 'object') { await cfgSet('wallState', st.v); saved = st.v; }
        if (bl && Array.isArray(bl.v)) await cfgSet('blocked', bl.v);
      }
    }
    if (saved && typeof saved === 'object') Object.assign(state, saved);
    // Versioned migration: an upgrade zeroes the old dim once (it could reach 100%)
    if (state.scrimV !== 3) { state.scrim = 0; state.scrimV = 3; state.scrimReset = true; }
    const blocked = await cfgGet('blocked', []);
    if (Array.isArray(blocked)) UI.blocked = new Set(blocked.map((x) => clean(x, 120)));
    offlineOnly = await cfgGet('offlineOnly', true);
    await refreshNet();
    UI.onApplyPack = (opts && opts.onApplyPack) || null;
    if (state.wallId) { try { await setWallById(state.wallId); } catch (e) {} }
    if (state.sticker) {
      try { const got = await cacheGet(state.sticker); stickerUrl = mkUrl(got.blob); } catch (e) {}
    }
    paint();
    setTimeout(paint, 250);
    setTimeout(paint, 900);
    return state;
  }

  return {
    CATS, PACKS, init, mountUI, state, paint, isOn: () => state.on,
    pingSW, cacheList, cacheGet, cacheDel, cfgGet, cfgSet, UI
  };
})();
