# Security model

Atelier for Muse is a **passive visual skin**. It paints colours and wallpapers on top of
muse.ai; it never participates in the app's functional layer. This document is the threat model
and the exact controls that back every claim.

## 1. Trust boundaries

| Context | Can do | Cannot do |
| --- | --- | --- |
| `content_scripts` (`packs.js`, `theme.js`, `palettes.js`) | read style tokens, inject namespaced `#mts-*` nodes, talk to the service worker | `fetch`, cookies, storage on the page origin, synthetic clicks, reading chat text |
| Service worker (`bg.js`) | `fetch` to an allow-list of hosts, IndexedDB cache on the extension origin | DOM access, reading page data, remote code |
| Options page (`options.html/js`) | request/revoke optional host permissions, toggle local mode, clear the cache | anything network-facing on its own |

Everything else — Muse's chat, prompts, connectors, wallet, VM — is out of scope and out of reach:
the extension never reads or writes it.

## 2. Permissions

* `permissions: ["storage"]` — the only required permission.
* `optional_host_permissions` — 7 origins (Wallhaven, Danbooru, nekos.best API + CDN).
  Requested **only** when the user clicks *Enable network permission* in the options page.
* No `cookies`, `tabs`, `activeTab`, `scripting`, `webRequest`, `debugger`, `clipboardRead`,
  `unlimitedStorage`, `<all_urls>` or `web_accessible_resources`.

## 3. Network controls (`bg.js`)

1. **Offline by default.** `offlineOnly` defaults to `true`; while it is set, `handleFetch`
   returns `offline-mode` before any socket is opened. The UI kill-switch flips it instantly.
2. **Host allow-list.** Only `https`, no credentials in the URL, no IP literals, no
   `localhost` / `.local` / `.internal` / private ranges, and the hostname must be in
   `API_HOSTS ∪ CDN_HOSTS`.
3. **Permission re-check.** Every request verifies `chrome.permissions.contains` for that origin.
4. **SSRF hardening.** `redirect: 'manual'` — any 3xx or `opaqueredirect` response is rejected
   instead of followed.
5. **Fetch flags.** `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `cache: 'no-store'`,
   15s `AbortController` timeout.
6. **Size caps on the stream** (`getReader()`, never trusting `Content-Length`):
   512KB for JSON, 4MB for images.
7. **Content sniffing.** `image/png|jpeg|webp|gif` are accepted only after magic-byte validation;
   SVG/HTML/JS polyglots are rejected with `unsupported-image`.

## 4. Content-Disarm (CDR) pipeline

Remote or uploaded images are never handed to the DOM as-is:

1. magic-byte check → 2. decode via `createImageBitmap` → 3. reject `>4096×4096` or `>16MP` →
4. redraw onto an `OffscreenCanvas`/`canvas` → 5. downscale to ≤1920×1080 →
6. re-encode as WebP 0.92 → 7. store the re-encoded bytes only.

Anything that was appended after the image data (EXIF payloads, trailing archives) is destroyed by
the re-encode, and the stored blob is served to the page as `blob:` (muse.ai's CSP allows `blob:`,
rejects `data:`).

## 5. Hostile-JSON handling

* `safeJson()` parses with a reviver that drops `__proto__`, `constructor` and `prototype` and
  builds **null-prototype** objects, so prototype pollution is impossible.
* Every field is type-checked and length-clamped (`num()`, `clean()`, `str()`), and control/BiDi
  characters are stripped from anything rendered.
* Image URLs returned by an API must be `https` on a CDN host from the allow-list.
* Every upstream query carries hard SFW exclusions (`rating:g` on Danbooru, `purity=100` on
  Wallhaven) **plus** a local deny-list of suggestive tags applied to the returned tags before a
  thumbnail can be rendered.

## 6. Messaging hardening

`chrome.runtime.onMessage` accepts only:

* `sender.id === chrome.runtime.id` (defence in depth — `externally_connectable` is not declared,
  so web pages cannot message the worker at all),
* a message type from a fixed `MSG_TYPES` set,
* identifiers matching `^[A-Za-z0-9._:-]{1,120}$`.

Unknown shapes are ignored; every handler returns a plain `{ ok, error }` object.

## 7. DOM & CSS footprint

* All injected nodes are namespaced `#mts-*` and `pointer-events: none`, except the rail button
  and the panel.
* Only CSS custom properties and namespaced classes are overridden — no React internals, no
  layout mutations, no `z-index` changes outside our own layers.
* The rail watcher is debounced (350ms) and ignores mutations originating from our own nodes,
  so it can never enter a feedback loop with Muse's renderer.
* Over a wallpaper, a status-chip pass compares only very short labels against a fixed
  allow-list (Complete, In Progress, Done, …) and sets a `data-mts-status` attribute so CSS can
  recolour them. No text is stored, rewritten or transmitted, and no other content is inspected.
* Every `URL.createObjectURL` goes through a tracked wrapper and is revoked when the wallpaper,
  ambilight layer or thumbnail is replaced, cleared or unmounted.

## 8. Privacy

* No telemetry, no analytics, no remote config, no remote code.
* No cookies, tokens, chat text or prompts are read, stored or transmitted.
* Settings: `chrome.storage.local`. Image cache: IndexedDB on the extension origin.
  Nothing is written on the `muse.ai` origin (the one-time migration removes the legacy key).
* The only outbound requests are image/JSON queries to the allow-listed hosts, and only with the
  permission granted and local mode off.

## 9. Verifying it yourself

```bash
python scripts/security_check.py --root extension   # 0 violations expected
```

The gate fails on `innerHTML`/`eval`/`cookie`/`localStorage`/`XHR`/`WebSocket`, `world: MAIN`,
`<all_urls>`, fixed host permissions, missing CSP, web-accessible resources, non-English UI
strings, local paths, hardcoded secrets, and any `createObjectURL` without a matching
`revokeObjectURL`. It runs in CI on every push and pull request.

## 10. Reporting

Found a hole? Open a private security advisory (GitHub → *Security* → *Report a vulnerability*)
instead of a public issue. Please include a minimal reproduction.
