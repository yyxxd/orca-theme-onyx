简体中文 · [English](README.md)

<p align="center">
  <img src="./assets/readme/hero-zh.png" width="100%" alt="Onyx — Orca 四套校色主题（深空黑曜、暖炭玄岩、白昼冷晶、暖白画册）及同名终端配色">
</p>

# Onyx

一个纯数据 Orca 主题包：四套配色，两深两浅，每套都配一份同名终端调色板。

配色是非官方移植，数值来自 Obsidian Prism。

## 四套主题

<p align="center">
  <img src="./assets/readme/palette-overview-zh.svg" width="100%" alt="深空黑曜、暖炭玄岩、白昼冷晶、暖白画册四套配色色卡对比">
</p>

### Onyx Obsidian · 深空黑曜

![Onyx Obsidian](assets/screenshots/obsidian-dark.png)

冷调近黑底配钴蓝强调色，对比柔和不刺眼。适合长时间编码、夜间使用或偏好冷色调的界面。

画布 `#14141A` · 侧栏 `#202027` · 强调色 `#669DF6`

### Onyx Ember · 暖炭玄岩

![Onyx Ember](assets/screenshots/ember-dark.png)

暖炭灰底配陶土橙强调色，像台灯下的纸页而不是冷蓝屏幕。适合夜晚开暖灯工作、想要低蓝光暖感的用户。

画布 `#1A1916` · 侧栏 `#262320` · 强调色 `#D97757`

### Onyx Crystal · 白昼冷晶

![Onyx Crystal](assets/screenshots/crystal-light.png)

冷白偏蓝底配饱和蓝强调色，界面干净利落。适合白天强光环境、喜欢高对比清爽感的用户。

画布 `#F7F9FC` · 侧栏 `#E8EEF6` · 强调色 `#2563EB`

### Onyx Alabaster · 暖白画册

![Onyx Alabaster](assets/screenshots/alabaster-light.png)

暖纸白底配赭红强调色，像翻开一本印刷画册。适合长时间白天阅读与写作、觉得纯白太刺眼的用户。

画布 `#F8F6F1` · 侧栏 `#EBE6DC` · 强调色 `#B04A28`

## 安装

**设置 → 插件 → 从 Git URL 安装**，填 `yyxxd/orca-theme-onyx`；也可以克隆仓库后安装这个文件夹。Onyx 是纯数据插件，只有配色数值、没有代码，加载不需要授权。需要 Orca 1.4.246 或更新版本。

## 使用

在**设置 → 外观**里，深色槽位和浅色槽位各选一套主题。打开**匹配终端**，聊天配色也会跟随该主题的终端调色板。编辑器主题可以单独选成同名主题。

## 局限

- 只能改颜色：主题格式不支持壁纸，所以 Onyx 也加不了。
- 圆角、阴影、模糊、动效和字体不在主题格式范围内，保持 Orca 原本的样式。
- 聊天区底色由 Orca 用 `color-mix(前景 5%, 背景)` 计算，主题无法覆盖，因此聊天区会比编辑器略亮约 5%。
- 终端调色板在 Orca 启动时读取；运行中切换需要重启应用，终端才会重绘。
- 终端分屏之间的分隔线由 Orca 的终端设置控制，主题无法上色。
- 代码高亮按深/浅各一套：两套深色主题共用一套，两套浅色主题共用另一套。

## 开发

Onyx 是纯数据插件：`orca-plugin.json`、`themes/*.json` 和 `terminal/*.json`，没有构建步骤。

本地调试运行 `orca plugin dev load .`，改动即时生效；提交前跑 `orca plugin validate .` 和 `node scripts/check-themes.mjs`。

改配色只需编辑 `themes/*.json`；新增配色记得同时加同名 `terminal/*.json`，否则「匹配终端」会不同步。

## 许可与署名

Onyx 以 GPL-3.0-only 发布，详见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。色值来自 RMvdesi 的 Obsidian Prism 1.0.8-beta.5（<https://github.com/RMvdesi/obsidian-prism>，GPL-3.0），只取了配色数值，没有复制该项目代码。Onyx 与 Obsidian Prism 及 Orca 官方均无隶属关系。
