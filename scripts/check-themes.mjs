#!/usr/bin/env node
// Checks the Onyx theme plugin the way Orca loads it.
//
// Orca paints a theme token only when it is one fixed color and pairs it with readable text;
// a token that fails is dropped and the built-in color shows through instead. This script
// reproduces those rules offline so a broken palette fails here instead of in the app.
//
// Beyond single colors, it checks how the surfaces relate: the page, the editor, cards, sidebars
// and popovers are one ladder of small steps, and the Markdown toolbar is painted from the two
// lowest rungs, so a wide gap there is visible as a band even though every token is valid.
//
// Node 20+, no dependencies. Run from the repository root: `node scripts/check-themes.mjs`.

import { readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// The public app-theme tokens Orca accepts; anything else is rejected at load.
const THEME_TOKENS = new Set([
  '--background', '--editor-surface', '--foreground', '--card', '--card-foreground',
  '--popover', '--popover-foreground', '--primary', '--primary-foreground', '--secondary',
  '--secondary-foreground', '--muted', '--muted-foreground', '--accent', '--accent-foreground',
  '--border', '--floating-border', '--menu-separator', '--input', '--ring',
  '--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5',
  '--sidebar', '--sidebar-foreground', '--sidebar-primary', '--sidebar-primary-foreground',
  '--sidebar-accent', '--sidebar-accent-foreground', '--sidebar-border', '--sidebar-ring',
  '--worktree-sidebar', '--worktree-sidebar-foreground', '--worktree-sidebar-accent',
  '--worktree-sidebar-accent-foreground', '--worktree-sidebar-border',
  '--worktree-sidebar-section-divider', '--worktree-sidebar-ring',
  '--worktree-sidebar-active', '--worktree-sidebar-active-border',
  '--host-badge', '--host-badge-foreground',
  '--tab-bar', '--tab-active', '--tab-active-foreground', '--tab-active-indicator',
  '--tab-inactive', '--tab-inactive-foreground',
  '--split-divider', '--split-divider-hover',
  '--chat-user-message', '--chat-bold-foreground', '--chat-muted-foreground',
  '--chat-inline-code', '--chat-inline-code-foreground', '--chat-inline-code-border',
  '--chat-code-block', '--chat-selection', '--chat-selection-foreground',
  '--text-link', '--theme-accent-foreground', '--editor-selection',
  '--diff-added', '--diff-added-background', '--diff-added-emphasis', '--diff-added-gutter',
  '--diff-removed', '--diff-removed-background', '--diff-removed-emphasis', '--diff-removed-gutter',
  '--git-decoration-added', '--git-decoration-modified', '--git-decoration-deleted',
  '--git-decoration-renamed', '--git-decoration-untracked', '--git-decoration-copied',
  '--git-decoration-ignored',
]);

// Only this token may be `transparent`; the rest must paint a color.
const TRANSPARENT_TOKENS = new Set(['--chat-inline-code-border']);
// Orca scores a few pairs with no backdrop under the surface (--accent, --sidebar-accent,
// --worktree-sidebar-accent and the three accent-foregrounds), so a translucent surface there
// fails and Orca drops both halves of the pair, leaving its own built-in color on screen.
// Accent fills are opaque in this plugin; these tokens stay translucent because they are only
// ever painted as washes that Orca composites over a surface it already knows.
const TRANSLUCENT_ALLOWED = new Set([
  '--border', '--floating-border', '--menu-separator', '--input',
  '--sidebar-border', '--worktree-sidebar-border',
  '--worktree-sidebar-active', '--worktree-sidebar-active-border',
  '--host-badge',
  '--chat-user-message', '--chat-inline-code', '--chat-inline-code-border',
  '--chat-code-block', '--chat-selection',
  '--editor-selection',
  '--diff-added-background', '--diff-added-emphasis', '--diff-added-gutter',
  '--diff-removed-background', '--diff-removed-emphasis', '--diff-removed-gutter',
]);
const REQUIRED_TOKENS = ['--background', '--foreground'];
const TERMINAL_COLOR_KEYS = [
  'foreground', 'background', 'cursor', 'cursorAccent', 'selectionBackground',
  'selectionForeground', 'black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta',
  'brightCyan', 'brightWhite', 'bold',
];
const ANSI_KEYS = TERMINAL_COLOR_KEYS.slice(6, 22);
const TOKEN_COLOR_FONT_STYLE = /^(?:(?:italic|bold|underline|strikethrough)(?: (?:italic|bold|underline|strikethrough))*)?$/;
const MAX_THEME_BYTES = 16 * 1024;
const MIN_TOKEN_COLOR_CONTRAST = 3;
// ANSI colors have to be legible on the terminal background; black is a near-background shade
// by design, so it only has to stay distinguishable. Its floor is 1.05 rather than a rounder
// number because terminal palettes keep ANSI black deliberately close to the background (Dracula
// and One Dark both do) to paint dimmed, near-hidden text; the old 1.2 was a local guess and it
// pushed the palette away from the upstream colors. brightBlack and the other 14 slots keep the
// floors they had.
const ANSI_MIN_CONTRAST = { black: 1.05, brightBlack: 1.5 };

// A version the plugin can actually ship, and the one Orca shows in Settings.
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

// Orca's derived tokens: what it fills in when a theme leaves one out. Kept here so the
// contrast of an omitted token is still checked against the color the app will paint.
const DERIVED_FROM = {
  '--editor-surface': ['--background'],
  '--card': ['--background'],
  '--card-foreground': ['--foreground'],
  '--popover': ['--card', '--background'],
  '--popover-foreground': ['--card-foreground', '--foreground'],
  '--primary': ['--foreground'],
  '--primary-foreground': ['--background'],
  '--muted': ['--secondary'],
  '--secondary': ['--muted'],
  '--secondary-foreground': ['--foreground'],
  '--accent-foreground': ['--foreground'],
  '--floating-border': ['--border'],
  '--menu-separator': ['--border'],
  '--input': ['--border'],
  '--ring': ['--primary'],
  '--sidebar-foreground': ['--foreground'],
  '--sidebar-primary': ['--primary'],
  '--sidebar-primary-foreground': ['--primary-foreground'],
  '--sidebar-accent': ['--accent'],
  '--sidebar-accent-foreground': ['--accent-foreground'],
  '--sidebar-border': ['--border'],
  '--sidebar-ring': ['--ring'],
  '--worktree-sidebar': ['--sidebar'],
  '--worktree-sidebar-foreground': ['--sidebar-foreground'],
  '--worktree-sidebar-accent': ['--sidebar-accent'],
  '--worktree-sidebar-accent-foreground': ['--sidebar-accent-foreground'],
  '--worktree-sidebar-border': ['--sidebar-border'],
  '--worktree-sidebar-ring': ['--sidebar-ring'],
  '--chart-1': ['--primary'],
};
// Chat surfaces Orca mixes from the theme instead of taking from it.
const CHAT_CANVAS_MIX = { dark: 5, light: 0 };
const MIXED_TOKENS = {
  '--chat-canvas': { mix: '--foreground', into: '--background', percent: CHAT_CANVAS_MIX },
  '--chat-foreground': { mix: '--foreground', into: '--chat-canvas', percent: { dark: 88, light: 88 } },
  '--chat-foreground-strong': { mix: '--foreground', into: '--chat-canvas', percent: { dark: 98, light: 98 } },
  '--chat-code-foreground': { mix: '--foreground', into: '--chat-canvas', percent: { dark: 85, light: 85 } },
  '--chat-link': { mix: '--foreground', into: '--text-link', percent: { dark: 30, light: 30 } },
  '--chat-diff-added': { mix: '--foreground', into: '--diff-added', percent: { dark: 30, light: 30 } },
  '--chat-diff-removed': { mix: '--foreground', into: '--diff-removed', percent: { dark: 30, light: 30 } },
};
// Diff washes Orca paints as a transparent tint of the diff color.
const DIFF_TINTS = {
  '--diff-added-background': { color: '--diff-added', percent: { dark: 16, light: 13 } },
  '--diff-added-emphasis': { color: '--diff-added', percent: { dark: 20, light: 15 } },
  '--diff-added-gutter': { color: '--diff-added', percent: { dark: 30, light: 26 } },
  '--diff-removed-background': { color: '--diff-removed', percent: { dark: 18, light: 11 } },
  '--diff-removed-emphasis': { color: '--diff-removed', percent: { dark: 20, light: 15 } },
  '--diff-removed-gutter': { color: '--diff-removed', percent: { dark: 32, light: 22 } },
};

// Every text/backdrop pair Orca scores before painting (its minimum is 4.5:1 for text and
// 3:1 for git decorations). `over` is the surface a transparent color is composited onto.
const CHAT = ['--chat-canvas'];
const TEXT_PAIRS = [
  ['--background', '--foreground'],
  ['--background', '--muted-foreground'],
  ['--editor-surface', '--foreground'],
  ['--editor-surface', '--muted-foreground'],
  ['--card', '--card-foreground'],
  ['--popover', '--popover-foreground'],
  ['--primary', '--primary-foreground'],
  ['--secondary', '--secondary-foreground'],
  ['--muted', '--muted-foreground'],
  ['--accent', '--accent-foreground'],
  ['--sidebar', '--sidebar-foreground'],
  ['--sidebar-primary', '--sidebar-primary-foreground'],
  ['--sidebar-accent', '--sidebar-accent-foreground'],
  ['--worktree-sidebar', '--worktree-sidebar-foreground'],
  ['--worktree-sidebar-accent', '--worktree-sidebar-accent-foreground'],
  ['--worktree-sidebar-active', '--worktree-sidebar-foreground', { over: ['--worktree-sidebar'] }],
  ['--host-badge', '--host-badge-foreground', { over: ['--worktree-sidebar'] }],
  ['--tab-active', '--tab-active-foreground'],
  ['--tab-inactive', '--tab-inactive-foreground'],
  ['--tab-inactive', '--tab-active-foreground'],
  ['--chat-canvas', '--chat-bold-foreground'],
  ['--chat-canvas', '--chat-muted-foreground'],
  ['--chat-user-message', '--chat-foreground-strong', { over: CHAT }],
  ['--chat-user-message', '--chat-bold-foreground', { over: CHAT }],
  ['--chat-user-message', '--chat-link', { over: CHAT }],
  ['--chat-inline-code', '--chat-inline-code-foreground', { over: CHAT }],
  ['--chat-inline-code', '--chat-link', { over: CHAT }],
  ['--chat-code-block', '--chat-code-foreground', { over: CHAT }],
  ['--chat-code-block', '--chat-foreground', { over: CHAT }],
  ['--chat-code-block', '--chat-muted-foreground', { over: CHAT }],
  ['--chat-selection', '--chat-selection-foreground', { over: CHAT }],
  ['--diff-added-background', '--foreground', { over: ['--editor-surface'] }],
  ['--diff-added-emphasis', '--foreground', { over: ['--editor-surface'] }],
  ['--diff-removed-background', '--foreground', { over: ['--editor-surface'] }],
  ['--diff-removed-emphasis', '--foreground', { over: ['--editor-surface'] }],
  ['--diff-added-background', '--chat-diff-added', { over: CHAT }],
  ['--diff-removed-background', '--chat-diff-removed', { over: CHAT }],
  ['--editor-surface', '--text-link'],
  ['--editor-selection', '--foreground', { over: ['--editor-surface'] }],
];
// Rings only need to be visible, not readable.
const WEAK_PAIRS = [
  ['--ring', '--background'],
  ['--sidebar-ring', '--sidebar'],
  ['--worktree-sidebar-ring', '--worktree-sidebar'],
  ['--tab-active-indicator', '--tab-active'],
  ['--tab-active-indicator', '--sidebar'],
];
// Git decorations sit on the sidebar and only have to be told apart.
const GIT_PAIRS = [
  '--git-decoration-added', '--git-decoration-modified', '--git-decoration-deleted',
  '--git-decoration-renamed', '--git-decoration-untracked', '--git-decoration-copied',
  '--git-decoration-ignored',
].map((token) => ['--sidebar', token]);
const SCORED_PAIRS = [
  ...TEXT_PAIRS.map(([surface, text, options = {}]) => ({ surface, text, min: 4.5, ...options })),
  ...WEAK_PAIRS.map(([surface, text]) => ({ surface, text, min: 2 })),
  ...GIT_PAIRS.map(([surface, text]) => ({ surface, text, min: 3 })),
];

let failures = 0;
const results = [];

function record(ok, name, detail) {
  results.push({ ok, name, detail });
  if (!ok) {
    failures += 1;
  }
}

function section(title) {
  results.push({ heading: title });
}

// ---------- colors ----------

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTION_COLOR = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[-+0-9.,%/ a-z]*\s*\)$/i;

function parseColor(value) {
  const text = String(value).trim().toLowerCase();
  if (text === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  if (HEX.test(text)) {
    const digits = text.slice(1);
    const full = digits.length <= 4
      ? [...digits].map((digit) => digit + digit).join('')
      : digits;
    const channel = (index) => parseInt(full.slice(index, index + 2), 16);
    return {
      r: channel(0),
      g: channel(2),
      b: channel(4),
      a: full.length === 8 ? channel(6) / 255 : 1,
    };
  }
  const call = /^(rgba?|hsla?)\((.*)\)$/i.exec(text);
  if (!call) {
    return null;
  }
  const parts = call[2].split(/[,/]/).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 3 || parts.some((part) => !/^[-+0-9.]+(%|deg|turn|rad)?$/.test(part))) {
    return null;
  }
  const number = (part, scale) => (part.endsWith('%') ? parseFloat(part) / 100 * scale : parseFloat(part));
  const alpha = parts.length > 3 ? number(parts[3], 1) : 1;
  if (call[1].startsWith('rgb')) {
    return { r: number(parts[0], 255), g: number(parts[1], 255), b: number(parts[2], 255), a: alpha };
  }
  const hue = ((parseFloat(parts[0]) % 360) + 360) % 360;
  const saturation = number(parts[1], 1);
  const lightness = number(parts[2], 1);
  return { ...hslToRgb(hue, saturation, lightness), a: alpha };
}

function hslToRgb(hue, saturation, lightness) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const secondary = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const offset = lightness - chroma / 2;
  const index = Math.floor(hue / 60) % 6;
  const table = [
    [chroma, secondary, 0], [secondary, chroma, 0], [0, chroma, secondary],
    [0, secondary, chroma], [secondary, 0, chroma], [chroma, 0, secondary],
  ][index];
  return { r: (table[0] + offset) * 255, g: (table[1] + offset) * 255, b: (table[2] + offset) * 255 };
}

const clampChannel = (value) => Math.min(255, Math.max(0, value));
const CHANNELS = ['r', 'g', 'b'];

/** Prints a parsed color as uppercase hex, for messages. */
function toHex(color) {
  if (!color) {
    return 'none';
  }
  const pairs = CHANNELS.map((channel) => Math.round(clampChannel(color[channel])).toString(16).padStart(2, '0'));
  return `#${pairs.join('')}`.toUpperCase();
}

/** Two colors are the same when no channel is more than `tolerance` steps apart. */
function sameColor(first, second, tolerance = 0) {
  return Boolean(first) && Boolean(second)
    && CHANNELS.every((channel) => Math.abs(first[channel] - second[channel]) <= tolerance);
}

/**
 * How light a surface is, in 0-255 levels: the mean of its three channels.
 *
 * This is the step size the palette ladder is built on — one "level" is one 8-bit step of ink.
 */
function level(color) {
  return CHANNELS.reduce((sum, channel) => sum + clampChannel(color[channel]), 0) / CHANNELS.length;
}

/**
 * Records that `upper` sits `min`-`max` levels above `lower` on the channel-mean ladder, and that
 * it really is above it. A negative gap fails even when `min` would allow it.
 */
function checkStep(label, upper, lower, min, max, resolve) {
  const upperColor = resolve(upper);
  const lowerColor = resolve(lower);
  if (!upperColor || !lowerColor) {
    record(false, `${label}: ${upper} above ${lower}`, 'one of the two surfaces is missing');
    return;
  }
  const gap = level(upperColor) - level(lowerColor);
  record(gap >= min && gap <= max, `${label}: ${upper} above ${lower}`,
    `${toHex(upperColor)} is ${gap.toFixed(1)} levels above ${toHex(lowerColor)} (needs ${min}-${max})`);
}

/** Paints `top` over `bottom`, the way a semi-transparent wash ends up on screen. */
function over(top, bottom) {
  if (top.a >= 1) {
    return top;
  }
  const alpha = top.a + bottom.a * (1 - top.a);
  const blend = (front, back) => (front * top.a + back * bottom.a * (1 - top.a)) / alpha;
  return {
    r: clampChannel(blend(top.r, bottom.r)),
    g: clampChannel(blend(top.g, bottom.g)),
    b: clampChannel(blend(top.b, bottom.b)),
    a: alpha,
  };
}

/** CSS color-mix(in srgb, tint percent%, base): gamma-encoded, like the browser. */
function mix(tint, base, percent) {
  const weight = percent / 100;
  return {
    r: tint.r * weight + base.r * (1 - weight),
    g: tint.g * weight + base.g * (1 - weight),
    b: tint.b * weight + base.b * (1 - weight),
    a: tint.a * weight + base.a * (1 - weight),
  };
}

function luminance(color) {
  const channel = (value) => {
    const scaled = clampChannel(value) / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// ---------- theme resolution ----------

function buildResolver(theme) {
  const tokens = theme.tokens;
  const mode = theme.base;
  const cache = new Map();

  function resolve(name) {
    if (cache.has(name)) {
      return cache.get(name);
    }
    cache.set(name, null);
    let color = null;
    if (tokens[name] !== undefined) {
      color = parseColor(tokens[name]);
    } else if (MIXED_TOKENS[name]) {
      const rule = MIXED_TOKENS[name];
      const tint = resolve(rule.mix);
      const base = resolve(rule.into);
      const percent = rule.percent[mode] ?? rule.percent;
      color = tint && base ? mix(tint, base, percent) : null;
    } else if (DIFF_TINTS[name]) {
      const rule = DIFF_TINTS[name];
      const source = resolve(rule.color);
      const percent = rule.percent[mode];
      color = source ? { ...source, a: source.a * percent / 100 } : null;
    } else if (DERIVED_FROM[name]) {
      const source = DERIVED_FROM[name].map(resolve).find(Boolean);
      color = source ?? null;
    }
    cache.set(name, color);
    return color;
  }

  return resolve;
}

function measure(resolve, surface, text, overChain) {
  const surfaceColor = resolve(surface);
  const textColor = resolve(text);
  if (!surfaceColor || !textColor) {
    return null;
  }
  const backdrop = (overChain ?? []).reduceRight((below, name) => {
    const color = resolve(name);
    return below ? over(color, below) : color;
  }, null);
  // A translucent surface is scored where it actually lands: on the surface beneath it, or
  // on the page background when the theme gives it nothing else.
  const base = backdrop ?? resolve('--background');
  const paintedSurface = over(surfaceColor, base);
  const paintedText = over(textColor, paintedSurface);
  return contrast(paintedSurface, paintedText);
}

// ---------- checks ----------

function readJson(path) {
  const text = readFileSync(path, 'utf8');
  return { text, json: JSON.parse(text) };
}

function checkColorSyntax(name, value, label) {
  const text = String(value);
  if (text.length > 64) {
    record(false, `${label}: length`, `${name} is ${text.length} characters, Orca keeps 64 or fewer`);
    return;
  }
  if (!HEX.test(text.trim()) && !FUNCTION_COLOR.test(text.trim())) {
    record(false, `${label}: syntax`, `${name} = ${JSON.stringify(text)} is not one hex, rgb(), hsl() or lab-family color`);
    return;
  }
  if (!parseColor(text)) {
    record(false, `${label}: syntax`, `${name} = ${JSON.stringify(text)} does not parse as a color this checker can score`);
  }
}

function checkThemeFile(path) {
  const label = relative(root, path).replaceAll('\\', '/');
  section(label);

  let file;
  try {
    file = readJson(path);
  } catch (error) {
    record(false, `${label}: parse`, String(error.message));
    return null;
  }
  record(true, `${label}: parse`, 'valid JSON');

  const bytes = statSync(path).size;
  record(bytes <= MAX_THEME_BYTES, `${label}: size`, `${bytes} bytes (limit ${MAX_THEME_BYTES})`);

  const theme = file.json;
  record(theme.schemaVersion === 1, `${label}: schemaVersion`, `schemaVersion is ${theme.schemaVersion}, Orca expects 1`);
  record(theme.base === 'light' || theme.base === 'dark', `${label}: base`, `base is ${JSON.stringify(theme.base)}`);
  record(theme.background === undefined, `${label}: no wallpaper`, 'the theme sets no background image');

  const tokens = theme.tokens && typeof theme.tokens === 'object' && !Array.isArray(theme.tokens)
    ? theme.tokens
    : null;
  if (!tokens) {
    record(false, `${label}: tokens`, 'tokens is missing or not an object');
    return null;
  }

  const names = Object.keys(tokens);
  const unknown = names.filter((name) => !THEME_TOKENS.has(name));
  record(unknown.length === 0, `${label}: token whitelist`, unknown.length === 0
    ? `${names.length} public tokens, no unknown keys`
    : `not a public Orca token: ${unknown.join(', ')}`);

  const missing = REQUIRED_TOKENS.filter((name) => !tokens[name]);
  record(missing.length === 0, `${label}: required tokens`, missing.length === 0
    ? REQUIRED_TOKENS.join(', ')
    : `missing ${missing.join(', ')}`);

  const badValues = [];
  for (const [name, value] of Object.entries(tokens)) {
    if (typeof value !== 'string') {
      badValues.push(`${name} is ${typeof value}`);
      continue;
    }
    const text = value.trim().toLowerCase();
    if (text === 'transparent') {
      if (!TRANSPARENT_TOKENS.has(name)) {
        badValues.push(`${name} may not be transparent`);
      }
      continue;
    }
    const before = failures;
    checkColorSyntax(name, value, label);
    if (failures > before) {
      badValues.push(name);
    }
  }
  record(badValues.length === 0, `${label}: color values`, badValues.length === 0
    ? 'every token is one fixed color'
    : badValues.join('; '));

  // A translucent fill would be dropped together with its text color, so only washes may stay
  // translucent; everything else has to paint an opaque surface.
  const translucent = names
    .filter((name) => !TRANSLUCENT_ALLOWED.has(name) && String(tokens[name]).trim().toLowerCase() !== 'transparent')
    .filter((name) => {
      const color = parseColor(tokens[name]);
      return color !== null && color.a < 1;
    });
  record(translucent.length === 0, `${label}: opaque fills`, translucent.length === 0
    ? 'every token Orca pairs without a backdrop is opaque'
    : `translucent outside the wash list: ${translucent.join(', ')}`);

  // Contrast, including the tokens Orca derives for the chat and diff surfaces.
  const resolve = buildResolver(theme);
  for (const { surface, text, min, over: chain } of SCORED_PAIRS) {
    const ratio = measure(resolve, surface, text, chain);
    if (ratio === null) {
      continue;
    }
    record(ratio >= min, `${label}: contrast ${surface} / ${text}`,
      `${ratio.toFixed(2)}:1 (needs ${min}:1)`);
  }

  // Orca does not paint these surfaces as independent swatches; they are a ladder, and the gap
  // between neighbouring rungs is what the eye reads. The Markdown toolbar fixes the bottom of
  // it: it is painted as color-mix(--background 84%, editor 16%) over the editor, so --editor-surface
  // may only clear --background by 2-6 levels — a wider gap turns that blend into a dark band
  // across the editor's top edge. Everything above the editor moves in 2-8 level steps, a shade
  // the eye reads as "resting on top" without becoming a stripe.
  if (theme.base === 'dark') {
    // One direction only: page < editor < card <= sidebar < popover. Cards and the sidebar are
    // peers and may sit level, but no surface may be darker than the one under it, or panels read
    // as holes punched in the window instead of layers resting on it.
    const page = resolve('--background');
    const editor = resolve('--editor-surface');
    const card = resolve('--card');
    const sidebar = resolve('--sidebar');
    const popover = resolve('--popover');
    const rungs = [
      ['--background', page], ['--editor-surface', editor], ['--card', card],
      ['--sidebar', sidebar], ['--popover', popover],
    ];
    const outOfOrder = [];
    for (let index = 1; index < rungs.length; index += 1) {
      const [name, color] = rungs[index];
      const [belowName, below] = rungs[index - 1];
      if (!color || !below) {
        continue;
      }
      const gap = level(color) - level(below);
      const peers = belowName === '--card' && name === '--sidebar';
      if (gap < 0 || (gap === 0 && !peers)) {
        outOfOrder.push(`${name} ${toHex(color)} is not above ${belowName} ${toHex(below)}`);
      }
    }
    record(outOfOrder.length === 0, `${label}: surface ladder order`, outOfOrder.length === 0
      ? 'background < editor-surface < card <= sidebar < popover'
      : outOfOrder.join('; '));

    // The editor clears the page by 2-6 levels only: enough to separate code from the page, close
    // enough that the toolbar blend above stays within 4 levels of the editor and shows no band.
    checkStep(label, '--editor-surface', '--background', 2, 6, resolve);
    // Neighbours above it step 2-8: cards over the editor, the sidebar over the cards.
    checkStep(label, '--card', '--editor-surface', 2, 8, resolve);
    checkStep(label, '--sidebar', '--card', 2, 8, resolve);
    // A popover floats over the sidebar, one rung above it; only a palette that drops the sidebar
    // back to the card's level takes its step from the card instead.
    const overSidebar = sidebar && card && level(sidebar) >= level(card);
    checkStep(label, '--popover', overSidebar ? '--sidebar' : '--card', 2, 8, resolve);
  } else {
    // A light page cannot afford a second layer of ink, so the editor stays exactly on the page
    // color — the toolbar blend disappears completely — and the sidebar presses one rung *down*
    // instead, below the page. The band is 6-18 levels: under 6 the sidebar loses its edge against
    // panels, over 18 it turns into a gray block beside white content. Warm paper (Alabaster,
    // 16.7) needs the deeper end to separate its off-white page from white cards, while cool white
    // (Crystal, 10.7) separates on hue alone and cannot afford the ink.
    const editorSurface = resolve('--editor-surface');
    const background = resolve('--background');
    const onPage = sameColor(editorSurface, background);
    record(onPage, `${label}: editor surface on the page`,
      `--editor-surface ${toHex(editorSurface)} vs --background ${toHex(background)}`);
    checkStep(label, '--background', '--sidebar', 6, 18, resolve);
  }

  // Inactive tabs are painted on the tab bar, so they share its color — both bases do it. One
  // shade for the whole strip lets the active tab and its indicator do the talking; an inactive
  // tab darker than the bar reads as a second, smaller bar cut out of the first, the same dark
  // block the toolbar blend would show if the page and editor drifted apart.
  const tabBar = resolve('--tab-bar');
  const tabInactive = resolve('--tab-inactive');
  const inactiveOnBar = sameColor(tabInactive, tabBar);
  record(inactiveOnBar, `${label}: inactive tabs on the tab bar`,
    `--tab-inactive ${toHex(tabInactive)} vs --tab-bar ${toHex(tabBar)}`);

  const tokenColors = theme.tokenColors;
  if (tokenColors !== undefined) {
    if (!Array.isArray(tokenColors) || tokenColors.length < 12 || tokenColors.length > 16) {
      record(false, `${label}: tokenColors count`, `${Array.isArray(tokenColors) ? tokenColors.length : 'not an array'} rules, expected 12-16`);
    } else {
      record(true, `${label}: tokenColors count`, `${tokenColors.length} rules`);
    }
    const editor = resolve('--editor-surface') ?? resolve('--background');
    const scopeProblems = [];
    tokenColors.forEach((rule, index) => {
      const where = `${label}: tokenColors[${index}]`;
      const keys = Object.keys(rule).sort();
      if (keys.join(',') !== 'scope,settings') {
        scopeProblems.push(`${where} has keys ${keys.join(', ')}, only scope and settings are allowed`);
        return;
      }
      const scopes = Array.isArray(rule.scope) ? rule.scope : [rule.scope];
      if (scopes.length === 0 || scopes.some((scope) => typeof scope !== 'string' || !scope)) {
        scopeProblems.push(`${where} needs at least one TextMate scope`);
      }
      const settings = rule.settings;
      if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
        scopeProblems.push(`${where} has no settings object`);
        return;
      }
      const settingKeys = Object.keys(settings).sort();
      if (settingKeys.some((key) => key !== 'foreground' && key !== 'fontStyle')) {
        scopeProblems.push(`${where} settings has ${settingKeys.join(', ')}, only foreground and fontStyle are allowed`);
      }
      if (settings.foreground !== undefined) {
        if (!/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(settings.foreground)) {
          scopeProblems.push(`${where} foreground ${JSON.stringify(settings.foreground)} is not a hex color`);
        } else if (editor) {
          const ratio = contrast(parseColor(settings.foreground), editor);
          if (ratio < MIN_TOKEN_COLOR_CONTRAST) {
            scopeProblems.push(`${where} ${settings.foreground} is ${ratio.toFixed(2)}:1 against the editor, Orca drops it below ${MIN_TOKEN_COLOR_CONTRAST}:1`);
          }
        }
      }
      if (settings.fontStyle !== undefined && !TOKEN_COLOR_FONT_STYLE.test(settings.fontStyle)) {
        scopeProblems.push(`${where} fontStyle ${JSON.stringify(settings.fontStyle)} is not italic, bold, underline or strikethrough`);
      }
    });
    record(scopeProblems.length === 0, `${label}: tokenColors shape`, scopeProblems.length === 0
      ? 'scopes, colors and contrast all accepted'
      : scopeProblems.join('; '));
  } else {
    record(false, `${label}: tokenColors`, 'a theme needs code colors');
  }

  return { label, theme, resolve, tokens };
}

function checkTerminalFile(path, expected) {
  const label = relative(root, path).replaceAll('\\', '/');
  section(label);

  let file;
  try {
    file = readJson(path);
  } catch (error) {
    record(false, `${label}: parse`, String(error.message));
    return null;
  }
  record(true, `${label}: parse`, 'valid JSON');

  const terminal = file.json.terminal ?? {};
  record(file.json.schemaVersion === 1, `${label}: schemaVersion`, `schemaVersion is ${file.json.schemaVersion}, Orca expects 1`);
  record(['dark', 'light'].includes(file.json.mode), `${label}: mode`, `mode is ${JSON.stringify(file.json.mode)}`);

  const keys = Object.keys(terminal);
  const unknown = keys.filter((key) => !TERMINAL_COLOR_KEYS.includes(key));
  record(unknown.length === 0, `${label}: keys`, unknown.length === 0
    ? `${keys.length} palette keys, all known`
    : `unknown keys: ${unknown.join(', ')}`);
  const missingAnsi = ANSI_KEYS.filter((key) => terminal[key] === undefined);
  record(missingAnsi.length === 0, `${label}: ANSI colors`, missingAnsi.length === 0
    ? 'all 16 ANSI colors'
    : `missing ${missingAnsi.join(', ')}`);
  for (const key of ['background', 'foreground', 'cursor']) {
    record(terminal[key] !== undefined, `${label}: ${key}`, terminal[key] ?? 'missing');
  }

  const notHex = keys.filter((key) => !HEX.test(String(terminal[key]).trim()));
  record(notHex.length === 0, `${label}: hex values`, notHex.length === 0
    ? 'every color is hex, as Orca stores terminal palettes'
    : `not hex: ${notHex.join(', ')}`);

  if (expected) {
    const { theme, resolve } = expected;
    // The terminal is painted inside the editor, so its background must be the very same shade
    // as --editor-surface; one step darker brings back the half-pure-black look.
    const editorSurface = resolve('--editor-surface');
    const foreground = theme.tokens['--foreground'];
    const primary = theme.tokens['--primary'];
    const backgroundOnSurface = sameColor(parseColor(String(terminal.background ?? '').trim()), editorSurface);
    record(backgroundOnSurface, `${label}: matches theme`, `background ${terminal.background} vs --editor-surface ${toHex(editorSurface)}`);
    record(terminal.foreground === foreground, `${label}: matches theme`, `foreground ${terminal.foreground} vs --foreground ${foreground}`);
    record(terminal.cursor === primary, `${label}: matches theme`, `cursor ${terminal.cursor} vs --primary ${primary}`);
    record(file.json.mode === theme.base, `${label}: matches theme`, `mode ${file.json.mode} vs base ${theme.base}`);
  }

  const background = parseColor(terminal.background ?? '#000');
  // Black and brightBlack are meant to sit near the background; the other 14 must read.
  const unreadable = ANSI_KEYS
    .filter((key) => terminal[key])
    .map((key) => [key, contrast(parseColor(terminal[key]), background), ANSI_MIN_CONTRAST[key] ?? 3])
    .filter(([, ratio, min]) => ratio < min);
  record(unreadable.length === 0, `${label}: readable on background`, unreadable.length === 0
    ? 'every ANSI color meets its contrast floor on the background'
    : unreadable.map(([key, ratio, min]) => `${key} ${ratio.toFixed(2)}:1 under ${min}:1`).join(', '));

  return { label, json: file.json };
}

function checkManifest() {
  section('orca-plugin.json');
  const path = join(root, 'orca-plugin.json');
  let manifest;
  try {
    manifest = readJson(path).json;
  } catch (error) {
    record(false, 'manifest: parse', String(error.message));
    return;
  }
  record(true, 'manifest: parse', 'valid JSON');

  const expectedFields = {
    manifestVersion: 2,
    id: 'onyx',
    name: 'Onyx',
    execution: 'data',
    license: 'GPL-3.0-only',
    repository: 'https://github.com/yyxxd/orca-theme-onyx',
  };
  for (const [field, value] of Object.entries(expectedFields)) {
    record(manifest[field] === value, `manifest: ${field}`, `${JSON.stringify(manifest[field])}${manifest[field] === value ? '' : ` (expected ${JSON.stringify(value)})`}`);
  }
  record(SEMVER.test(String(manifest.version)), 'manifest: version', `${JSON.stringify(manifest.version)}${SEMVER.test(String(manifest.version)) ? '' : ' is not a semver version'}`);

  // The version Orca shows has to be the version the changelog calls current, otherwise a release
  // ships with notes filed under a number nobody can find.
  let changelogVersion = null;
  try {
    const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
    changelogVersion = /^##\s+(\S+)/m.exec(changelog)?.[1] ?? null;
  } catch (error) {
    record(false, 'manifest: version matches changelog', `CHANGELOG.md: ${error.message}`);
  }
  if (changelogVersion !== null) {
    record(manifest.version === changelogVersion, 'manifest: version matches changelog',
      `${JSON.stringify(manifest.version)} vs ${JSON.stringify(changelogVersion)} at the top of CHANGELOG.md`);
  }

  record(manifest.publisher === undefined, 'manifest: publisher', manifest.publisher === undefined
    ? 'omitted, so Orca names the publisher after the repository owner'
    : 'deprecated since Orca 1.4.246; leave it out');
  record(manifest.engines?.orca === '>=1.4.246', 'manifest: engines.orca', `${JSON.stringify(manifest.engines?.orca)}`);

  const themes = manifest.contributes?.themes ?? [];
  const terminalThemes = manifest.contributes?.terminalThemes ?? [];
  record(themes.length === 4, 'manifest: themes', `${themes.length} contributions`);
  record(terminalThemes.length === 4, 'manifest: terminalThemes', `${terminalThemes.length} contributions`);

  const themeIds = themes.map((entry) => entry.id).sort();
  const terminalIds = terminalThemes.map((entry) => entry.id).sort();
  record(themeIds.join() === terminalIds.join(), 'manifest: paired ids',
    themeIds.join() === terminalIds.join() ? themeIds.join(', ') : `themes ${themeIds.join(', ')} vs terminals ${terminalIds.join(', ')}`);

  for (const [point, entries] of [['themes', themes], ['terminalThemes', terminalThemes]]) {
    for (const entry of entries) {
      const target = join(root, entry.path);
      let exists = true;
      try {
        statSync(target);
      } catch {
        exists = false;
      }
      record(exists, `manifest: ${point} ${entry.id}`, exists ? entry.path : `${entry.path} not found`);
    }
  }
  return { themes, terminalThemes };
}

// ---------- run ----------

const manifest = checkManifest();
const themes = new Map();

for (const entry of manifest?.themes ?? []) {
  const result = checkThemeFile(join(root, entry.path));
  if (result) {
    themes.set(entry.id, result);
  }
}

const byBase = { dark: 0, light: 0 };
for (const [, result] of themes) {
  byBase[result.theme.base] += 1;
}
section('palette slots');
record(themes.size === 4, 'palettes: count', `${themes.size} themes`);
record(byBase.dark === 2 && byBase.light === 2, 'palettes: two dark and two light',
  `${byBase.dark} dark, ${byBase.light} light`);

const terminalThemes = new Map();
for (const entry of manifest?.terminalThemes ?? []) {
  const result = checkTerminalFile(join(root, entry.path), themes.get(entry.id) ?? null);
  if (result) {
    terminalThemes.set(entry.id, result);
  }
}

// ---------- report ----------

for (const item of results) {
  if (item.heading) {
    console.log(`\n${item.heading}`);
    continue;
  }
  console.log(`  ${item.ok ? 'PASS' : 'FAIL'}  ${item.name} — ${item.detail}`);
}

const total = results.filter((item) => !item.heading && item.ok).length;
console.log(`\n${failures === 0 ? 'All checks passed' : `${failures} check(s) failed`}: ${total} passed, ${failures} failed.`);
process.exit(failures === 0 ? 0 : 1);
