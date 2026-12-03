# Changelog

## 0.1.4 — 2026-12-03

- The manifest description now says what the pack contains and that it is data only, instead of
  one thin line, so the plugin page explains itself before anyone installs.

## 0.1.3 — 2026-12-03

- The plugin page now has an icon, a cover and four screenshots, declared in the manifest so
  Orca can show them wherever Onyx is installed from.

## 0.1.2 — 2026-12-03

Dark surfaces rebuilt as one small-step ladder.

- Obsidian and Ember no longer set their surfaces as unrelated swatches: page, editor, cards,
  sidebars and popovers each lift 3–6 levels above the surface below.
- Inactive tabs share the tab bar's colour in both dark palettes, so the tab strip no longer grows
  a darker block of its own.
- The editor and its terminal palette sit only 3–4 levels above the page, which is close enough
  that the Markdown toolbar — painted as 84% page over the editor — no longer shows a dark band.
- `scripts/check-themes.mjs` now checks those relationships instead of demanding that the editor
  match the chat canvas: editor over page, the card, sidebar and popover steps on dark themes,
  and the sidebar pressed below the page on light ones. It also validates the manifest version as
  semver and against the top entry here, rather than pinning it to one number.

## 0.1.0 — 2026-12-03

First release.

- Four app themes: Onyx Obsidian and Onyx Ember (dark), Onyx Crystal and Onyx Alabaster (light).
- One matching terminal palette per theme, built from the same values.
- Shared syntax colors per mode, 14 rules each.
- `scripts/check-themes.mjs` checks tokens, color syntax, contrast and file size offline; CI runs
  it on every push and pull request.
