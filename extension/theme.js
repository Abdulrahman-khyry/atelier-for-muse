/* ============================================================
   Atelier for Muse — theme.js (v4)
   16 native themes + 607 palettes + visual packs + wallpapers + readability guard
   ============================================================ */

(function () {
  'use strict';
  try { document.documentElement.setAttribute('data-mts-v', '5a'); } catch (e) {}

  /* ---------- Color helpers ---------- */
  const hex2rgb = (h) => {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const rgb2hex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A.map((v, i) => v + (B[i] - v) * t));
  };
  const alpha = (h, a) => {
    const [r, g, b] = hex2rgb(h);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  };
  const lum = (h) => {
    const [r, g, b] = hex2rgb(h).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const L1 = lum(a), L2 = lum(b);
    return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  };
  /*Picks a text color that guarantees ≥ 4.5 contrast on the given background */
  const safeText = (bgColor, ...cands) => {
    for (const c of cands) if (c && ratio(c, bgColor) >= 4.5) return c;
    return lum(bgColor) < 0.42 ? '#FFFFFF' : '#0B0B0B';
  };

  /* ---------- Safe storage: chrome.storage.local (no localStorage on the page origin) ---------- */
  const cfgGet = (k, dflt) => new Promise((res) => {
    try { chrome.storage.local.get({ [k]: dflt }, (o) => res(o[k])); } catch (e) { res(dflt); }
  });
  const cfgSet = (k, v) => new Promise((res) => {
    try { chrome.storage.local.set({ [k]: v }, () => res(true)); } catch (e) { res(false); }
  });
  const cfgDel = (k) => new Promise((res) => {
    try { chrome.storage.local.remove(k, () => res(true)); } catch (e) { res(false); }
  });
  let SAVED_THEME = null;

  /* ---------- Native themes (16) ---------- */
  const P = {
    emerald: { label: 'Emerald', group: 'Dark', mode: 'dark', bg: '#0B1412', surface: '#13221E', text: '#EAF4EF', accent: '#34D399' },
    gold:    { label: 'Gold', group: 'Dark', mode: 'dark', bg: '#121110', surface: '#1F1C18', text: '#F6F1E7', accent: '#D4AF37' },
    violet:  { label: 'Violet', group: 'Dark', mode: 'dark', bg: '#0E0E16', surface: '#17172A', text: '#ECEAF7', accent: '#A78BFA' },
    rose:    { label: 'Rose Gold', group: 'Dark', mode: 'dark', bg: '#17100F', surface: '#241A18', text: '#F9EEE9', accent: '#E8A87C' },
    ocean:   { label: 'Navy', group: 'Dark', mode: 'dark', bg: '#06121B', surface: '#0D1E2B', text: '#E3F1F8', accent: '#38BDF8' },
    neon:    { label: 'Neon Cyber', group: 'Dark', mode: 'dark', bg: '#08070E', surface: '#14102A', text: '#F2EAFE', accent: '#F0ABFC', accent2: '#22D3EE', glow: true },

    glassPink:  { label: 'Pink Glass', group: 'Glass', mode: 'dark', bg: '#2A1226', bg2: '#4A1B3A', surface: '#FFFFFF', text: '#FFEAF6', accent: '#FF7AC6', glass: true, gradient: 'linear-gradient(140deg,#2A1226 0%,#48204A 45%,#7A2E5C 100%)', glow: true },
    glassSmoke: { label: 'Smoke Glass', group: 'Glass', mode: 'dark', bg: '#12141A', bg2: '#1B2030', surface: '#FFFFFF', text: '#EAF0F7', accent: '#7DD3FC', glass: true, gradient: 'linear-gradient(150deg,#0E1016 0%,#1A2030 55%,#2A3142 100%)' },
    glassIce:   { label: 'Ice Glass', group: 'Glass', mode: 'light', bg: '#EAF3FF', bg2: '#F7ECFF', surface: '#FFFFFF', text: '#182338', accent: '#6D9CFF', glass: true, gradient: 'linear-gradient(140deg,#E8F4FF 0%,#F3ECFF 60%,#FFEFF7 100%)' },

    paper:  { label: 'Paper', group: 'Light', mode: 'light', bg: '#F7F3EA', surface: '#FFFDF8', text: '#1C1A17', accent: '#0F766E' },
    sakura: { label: 'Sakura', group: 'Light', mode: 'light', bg: '#FFF5F8', surface: '#FFFFFF', text: '#3B2233', accent: '#F472B6', radius: 1.5, glow: true },
    mint:   { label: 'Mint', group: 'Light', mode: 'light', bg: '#F1FAF6', surface: '#FFFFFF', text: '#12302A', accent: '#10B981', radius: 1.35 },
    sky:    { label: 'Sky', group: 'Light', mode: 'light', bg: '#F0F7FF', surface: '#FFFFFF', text: '#12233B', accent: '#3B82F6', radius: 1.2 },

    anime:      { label: 'Cute Anime', group: 'Anime', mode: 'light', bg: '#FFF4FB', surface: '#FFFFFF', text: '#3A2140', accent: '#FF5FA2', accent2: '#8B7CFF', radius: 1.8, glow: true, gradient: 'linear-gradient(160deg,#FFF4FB 0%,#F3F0FF 50%,#EAF7FF 100%)' },
    animeNight: { label: 'Night Anime', group: 'Anime', mode: 'dark', bg: '#0B0A1F', surface: '#171434', text: '#EDE9FF', accent: '#FF5FA2', accent2: '#5EEAD4', radius: 1.8, glow: true, gradient: 'linear-gradient(160deg,#0B0A1F 0%,#1B1038 55%,#2A1145 100%)' },
    candy:      { label: 'Candy Pop', group: 'Anime', mode: 'light', bg: '#FFF8F0', surface: '#FFFFFF', text: '#33261F', accent: '#FF7A59', accent2: '#FFC93C', radius: 1.9, gradient: 'linear-gradient(160deg,#FFF8F0 0%,#FFF0F4 55%,#F3F7FF 100%)' }
  };

  const GROUP_ORDER = ['Dark', 'Glass', 'Light', 'Anime'];

  /* ---------- Token building ---------- */
  function buildFrom(p) {
    const bg = p.bg, surface = p.surface, text = p.text, acc = p.accent;
    const acc2 = p.accent2 || acc;
    const onAcc = safeText(acc, '#14110F', '#FFFFFF');
    const solid = (c, t) => mix(c, text, t);

    // inline code: explicit chip background + guaranteed-contrast text
    const inlineBg = p.glass ? alpha(surface, 0.18) : mix(surface, text, 0.17);
    const inlineBgSolid = mix(surface, text, 0.17);
    const inlineFg = safeText(inlineBgSolid, text, mix(text, acc, 0.25), '#FFFFFF', '#0B0B0B');
    const inlineBorder = alpha(acc, 0.42);

    const v = {
      'bg-primary': bg,
      'bg-secondary': p.bg2 || mix(bg, surface, 0.5),
      'wash': p.bg2 || mix(bg, surface, 0.3),
      'fill-primary': p.glass ? alpha(surface, 0.07) : surface,
      'fill-secondary': p.glass ? alpha(surface, 0.06) : surface,
      'fill-tertiary': p.glass ? alpha(surface, 0.11) : solid(surface, 0.08),
      'fill-secondary-elevated': p.glass ? alpha(surface, 0.10) : solid(surface, 0.05),
      'fill-secondary-elevated-hover': p.glass ? alpha(surface, 0.15) : solid(surface, 0.09),
      'fill-secondary-elevated-pressed': p.glass ? alpha(surface, 0.19) : solid(surface, 0.13),
      'fill-secondary-elevated-sidebar': p.glass ? alpha(surface, 0.08) : solid(surface, 0.06),
      'fill-divider': p.glass ? alpha(text, 0.16) : solid(surface, 0.16),
      'fill-outline': acc,
      'fill-dialog': p.glass ? alpha(bg, 0.72) : surface,
      'text-primary': text,
      'icon-primary': text,
      'text-secondary': mix(text, bg, 0.34),
      'icon-secondary': mix(text, bg, 0.34),
      'text-tertiary': mix(text, bg, 0.5),
      'icon-tertiary': mix(text, bg, 0.5),
      'text-quaternary': mix(text, bg, 0.64),
      'icon-quaternary': mix(text, bg, 0.64),
      'text-secondary-emphasized': mix(text, bg, 0.14),
      'icon-secondary-emphasized': mix(text, bg, 0.14),
      'text-primary-link': acc2,
      'icon-primary-link': acc2,
      'text-on-accent': onAcc,
      'accent-dark': acc,
      'accent-light': acc,
      'hatch-accent': acc,
      'hatch-accent-hover': mix(acc, text, 0.3),
      'hatch-accent-muted': mix(acc, bg, 0.25),
      'hatch-accent-bg': alpha(acc, 0.15),
      'hatch-accent-bg-solid': acc,
      'hatch-accent-border': alpha(acc, 0.38),
      'hatch-accent-caret': acc,
      'hatch-accent-btn-bg': alpha(acc, 0.18),
      'hatch-accent-btn-bg-hover': alpha(acc, 0.3),
      'hatch-accent-btn-border': alpha(acc, 0.45),
      'hatch-accent-gradient-start': acc,
      'hatch-accent-gradient-end': acc2,
      'chat-user-bubble': p.glass ? alpha(acc, 0.24) : mix(acc, bg, 0.72),
      'chat-user-text': text,
      'chat-agent-bubble': p.glass ? alpha(surface, 0.12) : solid(surface, 0.04),
      'chat-agent-text': text,
      'chat-background': bg,
      'fill-code-block': mix(bg, '#000000', 0.22),
      'code-inline': inlineFg,
      'mts-inline-bg': inlineBg,
      'mts-inline-fg': inlineFg,
      'mts-inline-border': inlineBorder,
      'scroll-thumb': alpha(text, 0.28),
      'radius-density': String(p.radius || 1)
    };

    let extra = '';
    if (p.gradient) {
      extra += `html, body { background: ${p.gradient} !important; background-attachment: fixed !important; }\n`;
      extra += `.bg-bg-primary, .bg-bg-secondary { background: transparent !important; }\n`;
    }
    if (p.glass) {
      extra += `[class*="bg-fill"], [class*="bg-bg-secondary"], [class*="elevated"], [class*="fill-secondary"] {
        -webkit-backdrop-filter: blur(18px) saturate(160%);
        backdrop-filter: blur(18px) saturate(160%);
        box-shadow: inset 0 0 0 1px ${alpha(text, 0.1)}, 0 10px 30px ${alpha('#000000', 0.18)} !important;
      }\n`;
    }
    if (p.glow) {
      extra += `h1, h2 { background: linear-gradient(95deg, ${acc}, ${acc2}); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }\n`;

    }
    if (p.radius && p.radius > 1.2) {
      const r = Math.round(p.radius * 10);
      extra += `[class*="rounded-xl"], [class*="rounded-2xl"], [class*="rounded-3xl"], [class*="squircle"] { border-radius: ${r}px !important; }\n`;
    }

    return { label: p.label, group: p.group, mode: p.mode, vars: v, extra };
  }

  /* ---------- Theme assembly ---------- */
  const THEMES = {};
  const ORDER = [];
  Object.keys(P).forEach((k) => { THEMES[k] = buildFrom(P[k]); ORDER.push(k); });

  (function mergeLibrary() {
    const lib = window.__MUSE_PALETTES__;
    if (!lib || !Array.isArray(lib.t)) return;
    lib.t.forEach((row) => {
      const [id, label, gi, bg, surface, text, accent, accent2] = row;
      if (!id || THEMES[id]) return;
      const group = (lib.g && lib.g[gi]) || 'Library';
      const mode = lum(String(bg)) < 0.42 ? 'dark' : 'light';
      THEMES[id] = buildFrom({ label: String(label), group, mode, bg, surface, text, accent, accent2 });
      ORDER.push(id);
      if (GROUP_ORDER.indexOf(group) === -1) GROUP_ORDER.push(group);
    });
  })();

  const KEY = 'muse-theme-studio';
  const DEFAULT_THEME = 'emerald';

  /* ---------- Base CSS (rebuilt per theme) ---------- */
  const BASE_CSS = `
  /* No ring or halo around the composer fields */
  textarea, input[type="text"], input[type="search"], [contenteditable="true"],
  [class*="composer"] textarea, [class*="composer"] [contenteditable="true"] {
    box-shadow: none !important;
    outline: none !important;
    border-color: transparent !important;
  }
  /* inline code — global fix for every theme */
  code:not(pre code), .code-inline, [class*="code-inline"]:not(pre) {
    background: var(--mts-inline-bg, #2b2b2b) !important;
    color: var(--mts-inline-fg, #fff) !important;
    border: 1px solid var(--mts-inline-border, #ffffff33) !important;
    border-radius: 6px !important;
    padding: .08em .34em !important;
    font-weight: 600 !important;
    -webkit-box-decoration-break: clone; box-decoration-break: clone;
  }
  /* Wallpaper-mode layers */
  /* In wallpaper mode make the background tokens transparent instead of chasing the DOM */
  html[data-mts-wall="1"] {
    --bg-primary: rgba(0, 0, 0, 0) !important;
    --bg-secondary: rgba(0, 0, 0, 0) !important;
    --wash: rgba(0, 0, 0, 0) !important;
  }
  #mts-read, #mts-railband { position: fixed; pointer-events: none; z-index: -2; display: none; }
  html[data-mts-wall="1"] #mts-railband { display: block; }
  html[data-mts-wall="1"][data-mts-colglass="1"] #mts-read { display: block; }
  /* High-readability mode: an extra scrim above the wallpaper and the text column */
  html[data-mts-hiread="1"] #mts-scrim::after,
  html[data-mts-hiread="1"] #mts-read::after {
    content: ''; position: absolute; inset: 0; background: #000; pointer-events: none;
  }
  html[data-mts-hiread="1"] #mts-scrim::after { opacity: .26; }
  html[data-mts-hiread="1"] #mts-read::after { opacity: .22; border-radius: inherit; }
  /* Frosted column: optional and off by default — default is a 100% clear wallpaper */
  html[data-mts-colglass="1"] #mts-read { display: block; top: 0; bottom: 0; left: 50%; transform: translateX(-50%);
    width: min(980px, calc(100vw - 150px)); background: var(--mts-read-bg, rgba(18,16,15,.62));
    backdrop-filter: blur(8px); border-radius: 18px;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
            mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%); }
  #mts-railband { top: 0; bottom: 0; left: 0; width: 74px;
    background: var(--mts-rail-bg, rgba(18,16,15,.80)); backdrop-filter: blur(16px);
    border-right: 1px solid rgba(255,255,255,.09); }
  html[data-mts-wall="1"] body,
  html[data-mts-wall="1"] [class*="bg-bg-primary"],
  html[data-mts-wall="1"] [class*="bg-bg-secondary"] { background-color: transparent !important; }
  /* No boxes around the rail icons — only a soft drop-shadow on the SVG itself */
  html[data-mts-wall="1"] [class*="hatch-dock"] button svg,
  html[data-mts-wall="1"] button[class*="hatch-dock"] svg,
  html[data-mts-wall="1"] [class*="hatch-dock"] button img,
  html[data-mts-wall="1"] button[class*="hatch-dock"] img {
    filter: drop-shadow(0 1px 2px rgba(0,0,0,.7)) drop-shadow(0 0 6px rgba(0,0,0,.35));
  }
  html[data-mts-wall="1"] [class*="hatch-dock"] button,
  html[data-mts-wall="1"] button[class*="hatch-dock"],
  html[data-mts-wall="1"] [class*="hatch-dock-reveal-item"] {
    background: transparent !important;
    border-color: transparent !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
  }
  /* Clearer text over wallpapers: weight + text shadow — chat and right panel layout untouched */
  html[data-mts-wall="1"] :is(p, li, td, th, dd, blockquote, figcaption,
      h1, h2, h3, h4, h5, h6, .prose, .prose *) {
    font-weight: var(--mts-fw, 400) !important;
    text-shadow: var(--mts-ts, none) !important;
  }
  html[data-mts-wall="1"] :is(.prose, [class*="chat"], [class*="message"], [class*="side"]) :is(p, li, span, div) {
    text-shadow: var(--mts-ts, none) !important;
  }
  /* The extension UI itself is excluded */
  #mts-panel, #mts-panel * { font-weight: 400 !important; text-shadow: none !important; }
  #mts-fab { text-shadow: none !important; }

  /* Read protection only on real messages (never on the empty screen) */
  html[data-mts-wall="1"] .prose {
    background: var(--mts-msg-bg, rgba(10,10,12,.42)) !important;
    border-radius: 14px !important;
    padding: 10px 14px !important;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.07) !important;
    text-shadow: 0 1px 2px rgba(0,0,0,.55);
  }
  html[data-mts-wall="1"] .prose h1,
  html[data-mts-wall="1"] .prose h2,
  html[data-mts-wall="1"] .prose h3,
  html[data-mts-wall="1"] .prose p,
  html[data-mts-wall="1"] .prose li,
  html[data-mts-wall="1"] .prose td,
  html[data-mts-wall="1"] .prose th { text-shadow: 0 1px 2px rgba(0,0,0,.6); }
  html[data-mts-wall="1"] .prose pre { background: rgba(8,8,10,.82) !important; }
  html[data-mts-wall="1"] [class*="hatch-chat-groupable-bubble"] { box-shadow: 0 2px 10px rgba(0,0,0,.35); }

  html[data-mts-wall="1"] [class*="rounded-22"][class*="z-52"] {
    box-shadow: 0 20px 56px rgba(0,0,0,.62) !important; border: 1px solid rgba(255,255,255,.12) !important;
    backdrop-filter: blur(22px) saturate(140%);
  }
  html[data-mts-wall="1"] [class*="composer"], html[data-mts-wall="1"] [class*="bg-fill-blur"] {
    backdrop-filter: blur(30px) saturate(150%);
  }
  `;

  const VALUE_OK = /^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,%\s]+\)|hsla?\([0-9.,%\s]+(deg)?\)|oklch\([0-9.,%\s]+\)|-?[0-9.]+(px|%|deg|em|rem)?|none|transparent)$/;
  const safeValue = (v) => {
    const x = String(v == null ? '' : v).trim();
    if (!x || x.length > 40) return null;
    if (/url\s*\(|@import|expression|javascript:|[;}]/i.test(x)) return null;
    return VALUE_OK.test(x) ? x : null;
  };

  function cssOf(t, state) {
    const lines = Object.entries(t.vars)
      .map(([k, v]) => { const sv = safeValue(v); return sv ? `  --${k}: ${sv} !important;` : ''; })
      .filter(Boolean).join('\n');
    // Read column: a light scrim only — the main scrim dims the wallpaper
    const surfHex = (t.vars['fill-secondary'] || '').startsWith('#') ? t.vars['fill-secondary']
      : (t.mode === 'dark' ? '#141210' : '#ffffff');
    const a0 = Math.max(0, Math.min(1, (state && state.alpha ? state.alpha : 62) / 100));
    const readBg = alpha(surfHex, Math.min(0.55, 0.14 + a0 * 0.38));
    return `:root, html.light, html.dark {\n${lines}\n}\n`
      + `body, .bg-bg-primary { background-color: var(--bg-primary) !important; color: var(--text-primary) !important; }\n`
      + `.light, .dark { color-scheme: ${t.mode === 'dark' ? 'dark' : 'light'} !important; }\n`
      + `#mts-read { --mts-read-bg: ${readBg}; }\n`
      + BASE_CSS
      + `html[data-mts-wall="1"] {\n  --bg-secondary: rgba(0, 0, 0, 0) !important;\n}\n`
      + `html[data-mts-wall="1"] [data-mts-status="1"],\n`
      + `html[data-mts-wall="1"] [data-mts-status="1"] * {\n  color: var(--text-primary, #fff) !important; background: transparent !important;\n  box-shadow: none !important; border-color: transparent !important;\n  text-shadow: 0 1px 2px rgba(0, 0, 0, .55);\n}\n`
      + `html[data-mts-wall="1"] :is(span, p, a, h1, h2, h3, h4, h5, h6, li, label, small, strong, em, dt, dd, time) {\n`
      + `  text-shadow: var(--mts-ts, 0 1px 2px rgba(0, 0, 0, .55)) !important;\n}\n`
      + `html[data-mts-wall="1"] :is(#mts-panel, #mts-panel *, #mts-fab) { text-shadow: none !important; }\n`
      + `html[data-mts-wall="1"] :is([class*="dialog"], [role="dialog"], [class*="modal"], [class*="tooltip"], [class*="popover"]) { --bg-secondary: ${alpha(surfHex, 0.92)} !important; }\n`
      + String(t.extra || '').replace(/url\s*\([^)]*\)/gi, '').replace(/@import[^;]*;/gi, '');
  }

  function styleEl() {
    let s = document.getElementById('muse-theme-studio-style');
    if (!s) {
      s = document.createElement('style');
      s.id = 'muse-theme-studio-style';
      (document.head || document.documentElement).appendChild(s);
    }
    return s;
  }

  const chips = {};
  function paintChips(active) {
    Object.entries(chips).forEach(([k, el]) => {
      const on = k === active;
      el.style.background = on ? 'var(--hatch-accent, #34D399)' : 'transparent';
      el.style.color = on ? 'var(--text-on-accent, #052E22)' : 'var(--text-secondary, #9FBDB1)';
      el.style.borderColor = on ? 'transparent' : 'var(--fill-divider, #233B34)';
    });
  }

  let current = null;
  function apply(name) {
    const t = THEMES[name];
    if (!t) return;
    current = name;
    const wstate = (window.MusePacks && window.MusePacks.state) || null;
    styleEl().textContent = cssOf(t, wstate);
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(t.mode);
    root.setAttribute('data-muse-theme-studio', name);
    SAVED_THEME = name;
    cfgSet(KEY, name);
    paintChips(name);
    setTimeout(punchThrough, 60);
  }

  /* ---------- 🎨 button: above the "Get app" button in the rail ---------- */
  const labelOf = (b) => String(b.getAttribute('aria-label') || b.title || '').trim();
  function getAppBtn() {
    // 1) Anything that advertises itself as the download/app button.
    const sel = 'a, button, [role="button"], [role="link"], [aria-label], [title]';
    const byLabel = [...document.querySelectorAll(sel)].find((b) => {
      const r = b.getBoundingClientRect();
      const lab = labelOf(b) || String(b.textContent || '').trim().slice(0, 40);
      return r.left < 92 && r.width >= 20 && r.height >= 20 &&
        /get the muse app|download the app|download|install/i.test(lab);
    });
    if (byLabel) return byLabel;

    // 2) Fallback: the bottom-most icon in the left rail column (rail markup changes often).
    const rail = [...document.querySelectorAll('div, nav, ul, aside')].find((e) => {
      const r = e.getBoundingClientRect();
      return r.left < 24 && r.top < 60 && r.height > window.innerHeight * 0.7 &&
        r.width >= 40 && r.width <= 120;
    });
    if (!rail) return null;
    const items = [...rail.querySelectorAll('*')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.left < 92 && r.width >= 18 && r.width <= 92 && r.height >= 18 && r.height <= 84;
    });
    if (!items.length) return null;
    return items.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0];
  }
  let fabEl = null, panelEl = null, fabHost = null, fabTimer = null;

  function positionPanel() {
    if (!panelEl) return;
    panelEl.style.left = '84px';
    panelEl.style.top = '12px';
    panelEl.style.bottom = '12px';
  }

  function injectFab() {
    if (!fabEl) return;
    const anchor = getAppBtn();
    const host = anchor && anchor.parentElement;
    if (host) {
      fabHost = host;
      if (fabEl.parentElement !== host) host.insertBefore(fabEl, anchor);
      fabEl.classList.remove('mts-floating');
      const w = Math.round(anchor.getBoundingClientRect().width);
      fabEl.style.width = w > 24 ? w + 'px' : '';
      fabEl.style.height = Math.round(anchor.getBoundingClientRect().height) + 'px';
    } else {
      if (fabEl.parentElement !== document.body) document.body.appendChild(fabEl);
      fabEl.classList.add('mts-floating');
      fabEl.style.width = '';
      fabEl.style.height = '';
    }
    positionPanel();
  }

  function watchFabHost() {
    const obs = new MutationObserver(() => {
      clearTimeout(fabTimer);
      fabTimer = setTimeout(() => {
        if (!fabEl) return;
        const host = (getAppBtn() || {}).parentElement;
        if (!document.contains(fabEl) || (host && fabEl.parentElement !== host)) injectFab();
      }, 160);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', () => { clearTimeout(fabTimer); fabTimer = setTimeout(injectFab, 120); });
  }

  /* ---------- UI ---------- */
  let listBox, searchBox, countEl, moreBtn, tabColors, tabWall, wpBox;
  let query = '';
  let filter = 'all';
  let limit = 80;
  let tab = 'colors';

  function uiCss() {
    return `
    #mts-fab, #mts-panel { font-family: "Segoe UI", system-ui, sans-serif; }
    /* Inside the rail: same size as Muse icons */
    #mts-fab { display: flex; align-items: center; justify-content: center;
      width: 100%; height: 54px; flex: 0 0 auto; border: 0; background: transparent;
      color: var(--hatch-accent, #34D399); font-size: 20px; line-height: 1; cursor: pointer;
      border-radius: 14px; opacity: .85; transition: background .15s, opacity .15s, transform .15s; }
    #mts-fab:hover { opacity: 1; background: var(--fill-secondary-elevated, #2a2a2a); transform: scale(1.04); }
    /* Fallback placement when the rail is missing */
    #mts-fab.mts-floating { position: fixed; left: 18px; bottom: 96px; z-index: 2147483000;
      width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--fill-divider, #233B34);
      background: var(--fill-secondary-elevated, #1A2E28); font-size: 18px; }
    #mts-panel { position: fixed; left: 84px; top: 12px; bottom: 12px; z-index: 2147483001; display: none;
      flex-direction: column; gap: 8px; padding: 12px; border-radius: 16px; width: 372px;
      max-height: calc(100vh - 24px); box-sizing: border-box;
      background: var(--fill-secondary-elevated, #1A2E28); border: 1px solid var(--fill-divider, #233B34);
      box-shadow: 0 18px 50px #000a; direction: rtl; overflow: hidden; }
    #mts-panel.open { display: flex; }
    #mts-panel *::-webkit-scrollbar { width: 8px; height: 8px; }
    #mts-panel *::-webkit-scrollbar-thumb { background: var(--scroll-thumb, #666); border-radius: 8px; }
    #mts-panel *::-webkit-scrollbar-track { background: transparent; }
    #mts-panel * { scrollbar-width: thin; }
    #mts-panel .mts-head { display: flex; justify-content: space-between; align-items: center;
      font-size: 12px; color: var(--text-primary, #fff); padding: 0 2px; flex: 0 0 auto; }
    #mts-panel .mts-x { cursor: pointer; color: var(--text-tertiary, #888); font-size: 14px; padding: 0 4px; }
    #mts-tabs { display: flex; gap: 6px; flex: 0 0 auto; }
    #mts-tabs button { flex: 1; font: inherit; font-size: 12px; padding: 8px 0; cursor: pointer;
      border-radius: 10px; background: transparent; color: var(--text-tertiary, #999);
      border: 1px solid var(--fill-divider, #233B34); }
    #mts-tabs button.on { background: var(--hatch-accent, #34D399); color: var(--text-on-accent, #111); border-color: transparent; }
    #mts-tab-colors { display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto; min-height: 0;
      overflow-y: auto; overscroll-behavior: contain; }
    /* Wallpaper tab: sticky header, only the gallery scrolls */
    #mts-tab-wall { display: flex; flex-direction: column; gap: 6px; flex: 1 1 auto; min-height: 0; overflow: hidden; }
    #mts-search { width: 100%; box-sizing: border-box; font: inherit; font-size: 12px;
      padding: 7px 9px; border-radius: 9px; outline: none;
      background: var(--fill-tertiary, #222); border: 1px solid var(--fill-divider, #233B34);
      color: var(--text-primary, #fff); direction: rtl; }
    #mts-search::placeholder { color: var(--text-quaternary, #777); }
    #mts-filters { display: flex; gap: 5px; flex: 0 0 auto; }
    #mts-filters button { flex: 1; font: inherit; font-size: 11px; padding: 5px 0; cursor: pointer;
      border-radius: 8px; background: transparent; color: var(--text-tertiary, #999);
      border: 1px solid var(--fill-divider, #233B34); }
    #mts-filters button.on { color: var(--text-on-accent, #111); background: var(--hatch-accent, #34D399); border-color: transparent; }
    #mts-list { overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column;
      gap: 3px; flex: 1 1 auto; padding-left: 2px; }
    #mts-list .mts-group { font-size: 10px; color: var(--text-tertiary, #7A968B); margin: 7px 4px 1px; }
    #mts-list .mts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
    #mts-list button.mts-t { font-size: 11.5px; padding: 6px 6px; border-radius: 8px; cursor: pointer;
      border: 1px solid var(--fill-divider, #233B34); background: transparent;
      color: var(--text-secondary, #9FBDB1); text-align: center; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; }
    #mts-list button.mts-t:hover { border-color: var(--hatch-accent, #34D399); }
    #mts-foot { display: flex; justify-content: space-between; align-items: center; gap: 6px;
      font-size: 10.5px; color: var(--text-tertiary, #888); flex: 0 0 auto; }
    #mts-more { font: inherit; font-size: 11px; padding: 5px 10px; border-radius: 8px; cursor: pointer;
      background: transparent; color: var(--hatch-accent, #34D399);
      border: 1px solid var(--hatch-accent-border, #34d39955); }
    #mts-off { font: inherit; font-size: 11px; padding: 5px 8px; border-radius: 8px; cursor: pointer;
      background: transparent; color: var(--text-tertiary, #888);
      border: 1px solid var(--fill-divider, #233B34); }
    `;
  }

  function matches(id, t) {
    if (filter === 'dark' && t.mode !== 'dark') return false;
    if (filter === 'light' && t.mode !== 'light') return false;
    if (!query) return true;
    return t.label.toLowerCase().indexOf(query) !== -1 || id.toLowerCase().indexOf(query) !== -1;
  }

  function render() {
    if (!listBox) return;
    listBox.replaceChildren();
    Object.keys(chips).forEach((k) => delete chips[k]);
    const byGroup = {};
    let total = 0;
    ORDER.forEach((id) => {
      const t = THEMES[id];
      if (!matches(id, t)) return;
      (byGroup[t.group] = byGroup[t.group] || []).push(id);
      total++;
    });
    let shown = 0, budget = limit;
    GROUP_ORDER.forEach((g) => {
      const ids = byGroup[g];
      if (!ids || !ids.length) return;
      const head = document.createElement('div');
      head.className = 'mts-group';
      head.textContent = g + ' — ' + ids.length;
      listBox.appendChild(head);
      const grid = document.createElement('div');
      grid.className = 'mts-grid';
      ids.forEach((id) => {
        if (budget <= 0) return;
        budget--; shown++;
        const t = THEMES[id];
        const b = document.createElement('button');
        b.className = 'mts-t';
        b.textContent = t.label;
        b.title = t.label + ' · ' + g;
        b.addEventListener('click', () => apply(id));
        chips[id] = b;
        grid.appendChild(b);
      });
      listBox.appendChild(grid);
    });
    if (countEl) countEl.textContent = total + ' themes' + (shown < total ? ' · showing ' + shown : '');
    if (moreBtn) moreBtn.style.display = shown < total ? 'inline-block' : 'none';
    paintChips(document.documentElement.getAttribute('data-muse-theme-studio'));
  }

  function setTab(which) {
    tab = which;
    const on = tab === 'colors';
    tabColors.style.display = on ? 'flex' : 'none';
    tabWall.style.display = on ? 'none' : 'flex';
    [...document.querySelectorAll('#mts-tabs button')].forEach((b, i) => b.classList.toggle('on', (i === 0) === on));
    if (on) render();
  }

  function applyPackPalette(pack) {
    const [bg, surface, text, accent, accent2] = pack.pal;
    const id = '__pack_' + pack.id;
    THEMES[id] = buildFrom({
      label: pack.label, group: 'Packs', mode: lum(bg) < 0.42 ? 'dark' : 'light',
      bg, surface, text, accent, accent2, radius: pack.radius, glow: pack.glow
    });
    if (ORDER.indexOf(id) === -1) ORDER.push(id);
    apply(id);
    // Scrim + overlay + ornament
    const MP = window.MusePacks;
    if (MP) {
      MP.state.scrimColor = pack.scrim[0];
      // Dim stays exactly where the user set it (default 0)
      MP.state.overlay = pack.overlay || 'none';
      MP.state.props = true;
      MP.paint();
    }
  }

  function mount() {
    if (document.getElementById('mts-fab')) return;
    const st = document.createElement('style');
    st.textContent = uiCss();
    (document.head || document.documentElement).appendChild(st);

    fabEl = document.createElement('button');
    fabEl.id = 'mts-fab';
    fabEl.title = 'Atelier for Muse (Alt+M)';
    fabEl.textContent = '🎨';
    fabEl.addEventListener('click', (e) => {
      e.stopPropagation();
      panelEl.classList.toggle('open');
      if (panelEl.classList.contains('open')) { injectFab(); render(); searchBox.focus(); }
    });

    panelEl = document.createElement('div');
    panelEl.id = 'mts-panel';

    const head = document.createElement('div');
    head.className = 'mts-head';
    const title = document.createElement('span');
    title.textContent = 'Atelier for Muse';
    const x = document.createElement('span');
    x.className = 'mts-x';
    x.textContent = '✕';
    x.addEventListener('click', () => panelEl.classList.remove('open'));
    head.appendChild(title); head.appendChild(x);
    panelEl.appendChild(head);

    const tabs = document.createElement('div');
    tabs.id = 'mts-tabs';
    const b1 = document.createElement('button');
    b1.textContent = 'Colors';
    b1.className = 'on';
    const b2 = document.createElement('button');
    b2.textContent = 'Packs & wallpapers';
    b1.addEventListener('click', () => setTab('colors'));
    b2.addEventListener('click', () => setTab('wall'));
    tabs.appendChild(b1); tabs.appendChild(b2);
    panelEl.appendChild(tabs);

    /* ----- Colors tab ----- */
    tabColors = document.createElement('div');
    tabColors.id = 'mts-tab-colors';

    searchBox = document.createElement('input');
    searchBox.id = 'mts-search';
    searchBox.type = 'search';
    searchBox.placeholder = 'Search… (dracula · catppuccin · base16)';
    let tmr = null;
    searchBox.addEventListener('input', () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => { query = searchBox.value.trim().toLowerCase(); limit = 80; render(); }, 120);
    });
    tabColors.appendChild(searchBox);

    const filters = document.createElement('div');
    filters.id = 'mts-filters';
    [['all', 'All'], ['dark', 'Dark'], ['light', 'Light']].forEach(([val, txt]) => {
      const b = document.createElement('button');
      b.textContent = txt;
      if (val === 'all') b.classList.add('on');
      b.addEventListener('click', () => {
        filter = val;
        [...filters.children].forEach((c) => c.classList.remove('on'));
        b.classList.add('on');
        limit = 80;
        render();
      });
      filters.appendChild(b);
    });
    tabColors.appendChild(filters);

    listBox = document.createElement('div');
    listBox.id = 'mts-list';
    tabColors.appendChild(listBox);

    const foot = document.createElement('div');
    foot.id = 'mts-foot';
    countEl = document.createElement('span');
    moreBtn = document.createElement('button');
    moreBtn.id = 'mts-more';
    moreBtn.textContent = 'More';
    moreBtn.addEventListener('click', () => { limit += 120; render(); });
    const off = document.createElement('button');
    off.id = 'mts-off';
    off.textContent = 'Reset to default';
    off.addEventListener('click', () => {
      SAVED_THEME = null;
      cfgDel(KEY);
      styleEl().textContent = BASE_CSS;
      document.documentElement.removeAttribute('data-muse-theme-studio');
      paintChips(null);
    });
    foot.appendChild(countEl); foot.appendChild(moreBtn); foot.appendChild(off);
    tabColors.appendChild(foot);
    panelEl.appendChild(tabColors);

    /* ----- Packs tab ----- */
    tabWall = document.createElement('div');
    tabWall.id = 'mts-tab-wall';
    tabWall.style.display = 'none';
    wpBox = document.createElement('div');
    tabWall.appendChild(wpBox);
    panelEl.appendChild(tabWall);

    document.body.appendChild(fabEl);
    document.body.appendChild(panelEl);

    // The panel never auto-closes while you type or click anything in Muse —
    // it closes only via 🎨, the ✕ button or Esc.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') panelEl.classList.remove('open');
    });

    // Keep the button position across layout changes
    let replTimer = 0;
    // Debounced, loop-guarded layout watcher: it ignores mutations caused by our own
    // nodes (panel, fab, layers, gallery) so Muse's React re-renders can never start a
    // mutation feedback loop, and it runs at most once every 350ms.
    const ownNode = (t) => {
      if (!t || !t.closest) return false;
      const n = t.closest('#mts-panel, #mts-fab, #mts-sticker, #mts-railband, #mts-scrim, #mts-wall');
      return !!n;
    };
    const repl = () => {
      if (replTimer) return;
      replTimer = setTimeout(() => { replTimer = 0; injectFab(); }, 350);
    };
    window.addEventListener('resize', () => {
      if (replTimer) return;
      replTimer = setTimeout(() => { replTimer = 0; injectFab(); }, 150);
    });
    new MutationObserver((muts) => {
      if (muts.length && muts.every((m) => ownNode(m.target))) return;
      repl();
    }).observe(document.body, { childList: true, subtree: false });
  }


  /* ---------- Status chips: readable text, no pill ---------- */
  // Muse paints task/goal statuses (Complete, In Progress, …) as coloured pills that clash with
  // wallpapers. We only compare a short label against this fixed allow-list; nothing is stored,
  // transmitted or added to the page beyond a data attribute.
  const STATUS_WORDS = new Set(['complete', 'completed', 'in progress', 'in-progress', 'done',
    'pending', 'running', 'failed', 'queued', 'cancelled', 'canceled', 'blocked', 'stopped']);
  function markStatusChips() {
    if (document.documentElement.getAttribute('data-mts-wall') !== '1') return;
    // Leaf-only selector keeps the scan small even on a huge chat DOM.
    const nodes = document.querySelectorAll('span:not(:has(*)), div:not(:has(*)), p:not(:has(*)), b, strong, small, button:not(:has(*))');
    let budget = 900;
    for (const e of nodes) {
      if (budget-- <= 0) break;
      if (e.children.length) continue;
      const txt = (e.textContent || '').trim().toLowerCase();
      if (!txt || txt.length > 14 || !STATUS_WORDS.has(txt)) continue;
      const r = e.getBoundingClientRect();
      if (r.height > 34 || r.width > 190) continue;
      let host = e;
      const pr = e.parentElement ? e.parentElement.getBoundingClientRect() : null;
      if (pr && pr.height <= 36 && pr.width <= 200) host = e.parentElement;
      if (!host.hasAttribute('data-mts-status')) host.setAttribute('data-mts-status', '1');
    }
  }
  let statusTimer = 0;
  const statusSoon = () => { clearTimeout(statusTimer); statusTimer = setTimeout(markStatusChips, 600); };
  setInterval(() => { if (document.documentElement.getAttribute('data-mts-wall') === '1') markStatusChips(); }, 6000);

  /* ---------- Punch through opaque surfaces that hide the wallpaper ---------- */
  let punchTimer = null;
  const punched = new Set();

  function bgSet() {
    const root = getComputedStyle(document.documentElement);
    return ['--bg-primary', '--bg-secondary', '--wash', '--fill-primary'].map((k) => {
      const v = root.getPropertyValue(k).trim();
      if (!v.startsWith('#')) return '';
      const [r, g, b] = hex2rgb(v);
      return `rgb(${r}, ${g}, ${b})`;
    }).filter(Boolean);
  }

  function punchThrough() {
    const wallOn = document.documentElement.getAttribute('data-mts-wall') === '1';
    if (!wallOn) {
      punched.forEach((el) => { el.style.removeProperty('background-color'); });
      punched.clear();
      return;
    }
    const solids = bgSet();
    document.querySelectorAll('div,main,section,aside').forEach((e) => {
      if (e.id && e.id.indexOf('mts-') === 0) return;
      if (e.closest && e.closest('#mts-panel')) return;
      const r = e.getBoundingClientRect();
      if (r.width < innerWidth * 0.4 || r.height < innerHeight * 0.4) return;
      const cs = getComputedStyle(e);
      if (cs.borderTopLeftRadius !== '0px') return;
      if (/dialog|modal|sheet|popover|menu|tooltip/i.test((e.className || '').toString())) return;
      if (solids.indexOf(cs.backgroundColor) === -1) return;
      e.style.setProperty('background-color', 'transparent', 'important');
      punched.add(e);
    });
  }
  const replPunch = () => { clearTimeout(punchTimer); punchTimer = setTimeout(() => { punchThrough(); markStatusChips(); }, 200); };

  /* ---------- Stability against re-renders ---------- */
  function keepAlive() {
    if (document.documentElement.getAttribute('data-mts-wall') === '1') replPunch();
    const want = document.documentElement.getAttribute('data-muse-theme-studio');
    if (!want || !THEMES[want]) return;
    const mode = THEMES[want].mode;
    if (!document.documentElement.classList.contains(mode)) {
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(mode);
    }
    if (!document.getElementById('muse-theme-studio-style')) {
      styleEl().textContent = cssOf(THEMES[want], (window.MusePacks && window.MusePacks.state) || null);
    }
  }

  function watch() {
    const root = document.documentElement;
    new MutationObserver(keepAlive).observe(root, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(keepAlive).observe(document.head || root, { childList: true });
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')) {
        const cur = root.getAttribute('data-muse-theme-studio') || ORDER[0];
        const i = ORDER.indexOf(cur);
        apply(ORDER[(i + 1) % ORDER.length]);
        e.preventDefault();
      }
    }, true);
  }

  function savedName() {
    const n = SAVED_THEME;
    return (n && THEMES[n]) ? n : DEFAULT_THEME;
  }
  function savedPackId() {
    const n = SAVED_THEME || '';
    return n.indexOf('__pack_') === 0 ? n.slice(7) : '';
  }

  async function boot() {
  try { await bootInner(); } catch (e) {
    document.documentElement.setAttribute('data-mts-err', 'boot:' + ((e && e.message) || e));
  }
}
async function bootInner() {
  document.documentElement.setAttribute('data-mts-boot', '1');
  try { SAVED_THEME = await cfgGet(KEY, null); } catch (e) { SAVED_THEME = null; }
  // One-time migration from the old version (then the key is wiped from the page origin)
  try {
    if (!SAVED_THEME) {
      const legacy = localStorage.getItem(KEY);           // security-check: allow-migration
      if (legacy) { await cfgSet(KEY, legacy); SAVED_THEME = legacy; }
    }
    localStorage.removeItem(KEY);                         // security-check: allow-migration
  } catch (e) {}
    // Wallpaper layers (driven by packs.js once enabled)
    if (!document.getElementById('mts-read')) {
      const a = document.createElement('div'); a.id = 'mts-read'; document.body.appendChild(a);
      const b = document.createElement('div'); b.id = 'mts-railband'; document.body.appendChild(b);
    }
    const s = savedName();
    apply(THEMES[s] ? s : DEFAULT_THEME);
    mount();
    injectFab();
    setTimeout(injectFab, 700);
    setTimeout(injectFab, 1800);
    watchFabHost();
    watch();

    if (window.MusePacks) {
      try {
        await window.MusePacks.init({ onApplyPack: applyPackPalette });
        window.MusePacks.mountUI(wpBox, { toast: () => {} });
        punchThrough();
        const want = savedPackId() || window.MusePacks.state.pack;
        const pk = window.MusePacks.PACKS.find((p) => p.id === want);
        if (pk) applyPackPalette(pk);
      } catch (e) {
        document.documentElement.setAttribute('data-mts-err', 'packs:' + ((e && e.message) || e));
      }
    }
  }

  try {
    if (document.readyState === 'loading') {
      apply(savedName());
      document.documentElement.setAttribute('data-mts-reg', '1');
      document.addEventListener('DOMContentLoaded', boot);
      // Safety net in case the event is delayed
      setTimeout(() => {
        document.documentElement.setAttribute('data-mts-fallback', '1');
        if (!document.documentElement.getAttribute('data-mts-boot')) boot();
      }, 1200);
    } else {
      boot();
    }
  } catch (e) {
    document.documentElement.setAttribute('data-mts-err', 'init:' + ((e && e.message) || e));
  }
})();
