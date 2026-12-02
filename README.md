# Onyx

Onyx is an unofficial port of the Obsidian Prism color values to Orca's app theme format: four
palettes, two dark and two light, each with a matching terminal palette.

| | |
|---|---|
| Plugin id | `onyx` |
| Themes | Onyx Obsidian, Onyx Ember (dark) · Onyx Crystal, Onyx Alabaster (light) |
| Requires | Orca 1.4.246 or newer |
| License | GPL-3.0-only |

## Screenshots

![Onyx Obsidian](assets/screenshots/obsidian-dark.png)
![Onyx Ember](assets/screenshots/ember-dark.png)
![Onyx Crystal](assets/screenshots/crystal-light.png)
![Onyx Alabaster](assets/screenshots/alabaster-light.png)

## Install

From the Git URL: open **Settings → Plugins**, choose **Install from Git URL**, and enter
`yyxxd/orca-theme-onyx`. Or clone the repository and install the folder it contains.

Then pick a theme in **Settings → Appearance** and its terminal palette in the terminal
settings. Loading a theme needs no approval: Onyx is data only, with no code.

## Match the terminal

Orca's **Match terminal** mode takes the chat and editor colors from the terminal palette. Turn
it on to get each Onyx theme's terminal palette driving the whole window; leave it off to use the
theme tokens directly. Both stay in sync because every terminal palette here is built from the
same numbers as its theme.

## Palettes

Onyx Obsidian — near-black blue-gray, Google's blue and red/green for diffs.

| Token | Value |
|---|---|
| Background | `#0B0B0E` |
| Editor surface | `#0E0E11` |
| Foreground | `#F2F2F5` |
| Card | `#141418` |
| Popover | `#17181E` |
| Primary | `#669DF6` |
| Text link | `#8AB4F8` |
| Added / Removed | `#34A853` / `#EA4335` |

Onyx Ember — warm charcoal with a terracotta accent.

| Token | Value |
|---|---|
| Background | `#141413` |
| Editor surface | `#141413` |
| Foreground | `#F2EFE9` |
| Card | `#1B1A18` |
| Popover | `#191816` |
| Primary | `#D97757` |
| Text link | `#E59377` |
| Added / Removed | `#56A87E` / `#E5534B` |

Onyx Crystal — cool white with a saturated blue accent.

| Token | Value |
|---|---|
| Background | `#F4F7FB` |
| Editor surface | `#F4F7FB` |
| Foreground | `#0F172A` |
| Card | `#FFFFFF` |
| Sidebar | `#E8EEF6` |
| Primary | `#2563EB` |
| Text link | `#1D4ED8` |
| Added / Removed | `#059669` / `#DC2626` |

Onyx Alabaster — paper white with a burnt sienna accent.

| Token | Value |
|---|---|
| Background | `#F6F4EE` |
| Editor surface | `#F6F4EE` |
| Foreground | `#1C1814` |
| Card | `#FFFFFF` |
| Sidebar | `#EBE6DC` |
| Primary | `#B04A28` |
| Text link | `#B54D28` |
| Added / Removed | `#15803D` / `#DC2626` |

## Limits

- No wallpaper: Orca's theme format has no background image, and Onyx does not ask for one.
- Colors only: corner radius, shadows, motion and fonts are not part of the theme format, so Onyx
  cannot change them.
- Code colors come in two sets, one per mode, shared by the two dark and the two light themes.

## Development

```sh
node scripts/check-themes.mjs   # offline checks: tokens, values, contrast, sizes
orca plugin validate .          # what Orca checks before it loads the folder
orca plugin dev load .          # load this folder as a development plugin
```

`node scripts/check-themes.mjs` also runs in CI on every push and pull request.

## Unofficial

Onyx is not affiliated with, endorsed by or sponsored by Obsidian Prism, its author, or Orca.
"Obsidian Prism" and "Prism" are the names of someone else's project and are used here only to
credit the source of the colors.

The colors come from Obsidian Prism 1.0.8-beta.5 by RMvdesi
(<https://github.com/RMvdesi/obsidian-prism>), used under GPL-3.0-only. Only the color values
were taken; no CSS or JavaScript from that project is copied or redistributed here. Because Onyx
derives from a GPL-3.0 work, Onyx is released under GPL-3.0-only as well — see [LICENSE](LICENSE)
and [NOTICE](NOTICE).

---

## 中文说明

Onyx 是把 Obsidian Prism 的配色数值移植到 Orca 主题格式的非官方插件，共四套配色：两套深色
（Obsidian、Ember）、两套浅色（Crystal、Alabaster），每套都配一份对应的终端调色板。

### 安装

**设置 → 插件 → 从 Git URL 安装**，填 `yyxxd/orca-theme-onyx`；或把仓库文件夹直接安装。之后在
**设置 → 外观** 选主题，在终端设置里选同名的终端配色。主题是纯数据，加载不需要授权。

### 匹配终端

Orca 的「匹配终端」模式会让聊天和编辑器配色跟随终端调色板。四份终端配色与主题取自同一套色值，
所以开启或关闭都能保持配色一致。

### 局限

主题格式只能改颜色：不能加壁纸、不能改圆角、阴影、动效和字体；代码高亮按深/浅两套各一份，
同模式的两套主题共用。

### 声明

本项目与 Obsidian Prism 作者及 Orca 官方均无隶属或背书关系，「Obsidian Prism / Prism」仅用于
标明色值来源。色值取自 RMvdesi 的 Obsidian Prism 1.0.8-beta.5（GPL-3.0-only），只使用配色数值，
未复制其 CSS 或 JS 代码。因上游为 GPL-3.0，本项目同样以 GPL-3.0-only 发布，详见
[LICENSE](LICENSE) 与 [NOTICE](NOTICE)。
