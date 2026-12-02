English · [简体中文](README.zh-CN.md)

<p align="center">
  <img src="./assets/readme/hero.png" width="100%" alt="Onyx — Four calibrated Orca themes (Obsidian, Ember, Crystal, Alabaster) with matching terminal palettes">
</p>

# Onyx

A data-only theme pack for Orca: four palettes, two dark and two light, each paired with a terminal palette of the same name.

The colors are an unofficial port of Obsidian Prism's palette values.

## Themes

<p align="center">
  <img src="./assets/readme/palette-overview.svg" width="100%" alt="Side-by-side color tokens for Obsidian, Ember, Crystal, and Alabaster">
</p>

### Onyx Obsidian

![Onyx Obsidian](assets/screenshots/obsidian-dark.png)

Cool near-black with a cobalt-blue accent, soft on the eyes. Best for long coding sessions, late-night work, or anyone who prefers a cool-toned workspace.

Canvas `#14141A` · Sidebar `#202027` · Accent `#669DF6`

### Onyx Ember

![Onyx Ember](assets/screenshots/ember-dark.png)

Warm charcoal with a terracotta accent — like a lamp-lit page rather than a blue screen. Best for evening work under warm lighting or anyone wanting a low-blue, cozy feel.

Canvas `#1A1916` · Sidebar `#262320` · Accent `#D97757`

### Onyx Crystal

![Onyx Crystal](assets/screenshots/crystal-light.png)

Cool white with a saturated blue accent, crisp and bright. Best for well-lit daytime workspaces or anyone who likes high-contrast clarity.

Canvas `#F7F9FC` · Sidebar `#E8EEF6` · Accent `#2563EB`

### Onyx Alabaster

![Onyx Alabaster](assets/screenshots/alabaster-light.png)

Warm paper white with a burnt sienna accent, like a printed art book. Best for daytime reading and writing when pure white feels too harsh.

Canvas `#F8F6F1` · Sidebar `#EBE6DC` · Accent `#B04A28`

## Install

Open **Settings → Plugins**, choose **Install from Git URL**, and enter `yyxxd/orca-theme-onyx`; or clone the repository and install the folder it contains. Onyx is data only — color values, no code — so loading it needs no approval. It requires Orca 1.4.246 or newer.

## Usage

Pick a theme for the dark slot and one for the light slot in **Settings → Appearance**. Turn on **Match terminal** to let a theme's terminal palette drive the chat colors too. The editor theme can be set separately to the theme of the same name.

## Limits

- Colors only: the theme format has no wallpaper, so Onyx cannot add one.
- Corner radius, shadows, blur, motion and fonts are outside the theme format and stay as Orca draws them.
- Chat background is computed by Orca as `color-mix(foreground 5%, background)` and cannot be overridden by a theme, so the chat area looks about 5% lighter than the editor.
- A terminal palette is read when Orca starts; switching one while it is running needs a restart before terminals repaint.
- The divider between split terminal panes is Orca's own terminal setting, not something a theme can color.
- Syntax highlighting ships as two sets, one per mode: the two dark themes share one and the two light themes share the other.

## Development

Onyx is a data-only plugin: `orca-plugin.json`, `themes/*.json` and `terminal/*.json`, with no build step.

For local debugging, run `orca plugin dev load .` and edits take effect immediately; before committing, run `orca plugin validate .` and `node scripts/check-themes.mjs`.

To change colors, edit `themes/*.json`. A new palette also needs a matching `terminal/*.json`, otherwise **Match terminal** falls out of sync.

## License and credits

Onyx is released under GPL-3.0-only — see [LICENSE](LICENSE) and [NOTICE](NOTICE). The color values come from Obsidian Prism 1.0.8-beta.5 by RMvdesi (<https://github.com/RMvdesi/obsidian-prism>), which is GPL-3.0; only the values were taken and no code from that project is copied. Onyx is not affiliated with Obsidian Prism or with Orca.
