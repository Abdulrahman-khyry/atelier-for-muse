<div align="center">

<img src="docs/logo.png" width="132" alt="Atelier for Muse logo">

# Atelier for Muse

**An unofficial, local-first theming layer for [muse.ai](https://muse.ai).**
620+ palettes · 45 visual packs · local & optional online wallpapers · **zero network by default**.

</div>

---

## What it is

Atelier for Muse is a Manifest V3 browser extension that restyles the muse.ai web app with
colour themes, visual packs, wallpapers and readability controls. It is a **passive visual skin**:
it never reads your chats, never touches your session, and never talks to muse.ai's servers.

> Not affiliated with, endorsed by, or supported by Muse. Use at your own risk.

**[⬇ Download Atelier for Muse (ZIP)](https://github.com/Abdulrahman-khyry/atelier-for-muse/archive/refs/heads/main.zip)** — always the latest version; then follow the 5 install steps below.

## Features

| Area | What you get |
| --- | --- |
| **Themes** | 16 hand-made themes + 600+ palettes (Dracula, Catppuccin, Base16, DaisyUI families), instant search and dark/light filters |
| **Packs** | 45 curated packs (anime, games, movies, comics, moods), each with a matching palette, character chips and SFW-filtered queries |
| **Wallpapers** | Local upload (PNG/JPEG/WebP/GIF ≤ 4MB), direct image URL, saved gallery, optional online gallery (Wallhaven / Danbooru / nekos.best) |
| **Wallpaper fit** | Contain (smart fit with ambilight), cover, stretch, focal point, dim 0–85%, blur 0–30px |
| **Typography** | Font weight (regular / medium / bold) and text shadow (none / soft / strong) for text over wallpapers |
| **Readability** | Guaranteed-contrast `inline code`, theme-aware chat bubbles, optional frosted column, high-readability mode, and status chips (Complete / In Progress…) rendered as plain theme-coloured text with no pill |
| **Privacy** | Fully-local mode by default, one-time opt-in for the online gallery, kill switch that blocks every request instantly |

## Install (unpacked)

Works in **Brave**, **Chrome**, **Edge**, **Vivaldi** and any Chromium 110+ browser.

**1. [Download this repository as a ZIP](https://github.com/Abdulrahman-khyry/atelier-for-muse/archive/refs/heads/main.zip) and extract it.**

![Step 1 — the downloaded ZIP and the extracted folder](docs/install/step-1-extract.png)

**2. Inside the extracted folder you will find `extension/` — that is the folder the browser loads.**

![Step 2 — inside the folder: .github, docs, extension, scripts](docs/install/step-2-extension-folder.png)

**3. Open `brave://extensions` (or `chrome://extensions`, `edge://extensions`).**

![Step 3 — the Extensions page, Developer mode still off](docs/install/step-3-extensions-page.png)

**4. Turn on **Developer mode** (top right), click **Load unpacked**, and select the `extension/` folder from step 2.**

![Step 4 — Developer mode on, Load unpacked highlighted](docs/install/step-4-load-unpacked.png)

**5. Open <https://muse.ai> — the 🎨 button appears at the bottom of the left rail, directly above the download button.**

Optional: pin the extension and open **Extension options** to grant the network permission
(the online gallery is disabled until you do).

## Using it

* **🎨 / Alt+M** — toggle the Atelier panel. The 🎨 button sits at the bottom of the left rail, directly above the download button; **Alt+M** toggles the panel from the keyboard.
* **Colors** — search a palette, click to apply. `Esc` closes the panel (it never closes while you type).
* **Packs & wallpapers** — pick a pack, click a character chip or type your own query, click a thumbnail.
  Use **Upload from device** / **Direct image URL…** for your own images, or **Saved** to reuse cached ones.
* **Wallpaper settings** — dim, blur, fit, focal point, readability, typography and a one-click
  **Reset all wallpaper layers** button.
* **Status chips** — over a wallpaper, task/goal labels such as *Complete* or *In Progress* lose
  their coloured pill and render as plain theme text (white on dark themes, near-black on light
  ones), matching only a fixed allow-list of status words. Everything else stays transparent.
* **Network & privacy** — see the live permission state and flip **Fully local mode** on/off.

## Architecture

```
extension/
  manifest.json   MV3 manifest: permissions ["storage"] + optional_host_permissions
  bg.js           service worker: the ONLY place that performs fetch, magic-byte sniffing, CDR
  packs.js        packs, gallery, wallpaper layers, settings UI, IndexedDB bridge to the worker
  theme.js        theme engine, token generation, panel shell, rail button, readability guard
  palettes.js     generated palette library (do not edit by hand)
  options.html/js privacy gate: grant/revoke network permission, clear the cache
```

### Security model (summary)

* **Zero network by default.** `permissions` is exactly `["storage"]`; every image host lives in
  `optional_host_permissions` and is requested only when you click *Enable network permission*.
* **One code path for the network.** Only `bg.js` may `fetch`. Content scripts ask it over
  `chrome.runtime.sendMessage`, and it validates `sender.id`, an allow-list of message types,
  the host, the redirect, the content type and the size.
* **No remote code, no injection.** Zero `innerHTML`, zero `eval`, zero `new Function`,
  no `document.write`, no inline scripts, no web-accessible resources, strict CSP.
* **Hostile-payload hardening.** JSON is parsed with a reviver that drops
  `__proto__`/`constructor`/`prototype` and builds null-prototype objects; images must pass
  magic-byte sniffing (SVG and friends are rejected), a 4MB stream cap, and a
  `4096×4096` / 16MP limit before being re-encoded (CDR) and cached.
* **Storage isolation.** Settings live in `chrome.storage.local`; the image cache lives in
  IndexedDB inside the service worker's origin. Nothing is written on `muse.ai`.
* **No auth/session access.** No cookies, no headers, no `localStorage`/`sessionStorage`,
  no reading of chat text or prompts, no synthetic clicks or keystrokes.

Full details: [SECURITY.md](SECURITY.md).

## Development

```bash
# syntax check
node --check extension/bg.js && node --check extension/packs.js \
  && node --check extension/theme.js && node --check extension/options.js

# security + release gate (fails on isolation, i18n, secret or blob-URL regressions)
python scripts/security_check.py
```

The gate is wired into CI: [`.github/workflows/security-audit.yml`](.github/workflows/security-audit.yml)
runs it on every push and pull request.

## Limitations

* Muse's DOM is a moving target — new components may need extra selectors.
* The online gallery depends on third-party APIs and their rate limits.
* Some served wallpapers are 4K/8K; they are downscaled to ≤1080p before caching to keep memory low.

## Contributions, modifications & disclaimer

Want a feature or a fix? Fork this repo and ask your own coding agent to add or change it.
Any modification you make is at your own responsibility, so review what your agent changes
(especially the permissions in manifest.json) before loading it.

This repository is the only official version of Atelier for Muse; copies or modified builds
from other sources are not reviewed or endorsed by me. The extension is provided "as is",
without warranty of any kind, and is not affiliated with, endorsed by, or supported by Muse.

This repository does not contain or distribute any wallpapers. Images are loaded from your
own device, or from third-party services (Wallhaven, Danbooru, nekos.best) only after you
explicitly enable network access, and they remain the property of their original owners.
Any screenshots shared elsewhere are for demonstration only. If you own content related to
this project and want it removed, please open an issue and I will take it down promptly.

## License

MIT — see [LICENSE](LICENSE). Palette attributions: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Acknowledgments

* [Dracula](https://draculatheme.com), [Catppuccin](https://github.com/catppuccin/catppuccin),
  [tinted-theming](https://github.com/tinted-theming/schemes) (Base16) and
  [DaisyUI](https://daisyui.com) for the palette families used to generate the library.
* [Wallhaven](https://wallhaven.cc), [Danbooru](https://danbooru.donmai.us) and
  [nekos.best](https://nekos.best) for the optional SFW image APIs.
* Everyone who reported layout quirks, dimming mismatches and ambiguous character searches.
