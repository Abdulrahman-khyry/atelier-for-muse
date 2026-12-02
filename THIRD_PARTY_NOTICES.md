# Third-party notices

Atelier for Muse ships **generated** colour palettes. No third-party source code is bundled:
`extension/palettes.js` contains colour values plus the upstream palette names, produced by a
deterministic extractor that reads the public palette definitions listed below.

| Source | License | Used for |
| --- | --- | --- |
| [Dracula](https://github.com/dracula/dracula-theme) | MIT | palette values |
| [Catppuccin](https://github.com/catppuccin/catppuccin) | MIT | palette values |
| [tinted-theming/schemes](https://github.com/tinted-theming/schemes) (Base16) | MIT | 500+ base16 schemes |
| [DaisyUI](https://github.com/saadeghi/daisyui) | MIT | theme presets |
| [theme-designer-presets](https://github.com/silentoplayz/theme-designer-pro-presets) | MIT | presets |

Palette names and colour values remain the property of their authors; this project only
re-distributes the derived colour tuples under the same permissive terms.

## Runtime services (optional, user-enabled)

| Service | Purpose | Notes |
| --- | --- | --- |
| [Wallhaven](https://wallhaven.cc) | online wallpaper search | SFW purity only, 1080p+ |
| [Danbooru](https://danbooru.donmai.us) | anime artwork search | `rating:g` plus a local tag deny-list |
| [nekos.best](https://nekos.best) | fallback anime images | SFW endpoints only |

These services are contacted **only** after the user grants the optional host permission.
No API keys, accounts or personal data are sent.
