# paseo-kit

简体中文 | [English](README.md)

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

面向 [Paseo](https://paseo.sh) 的汉化插件仓库，包含 [`ccusage-stats`](plugins/ccusage-stats)（Token 用量统计）与 [`macos-ghostty-theme`](plugins/macos-ghostty-theme)（macOS / Ghostty 主题）。

## ccusage-stats 功能

- **终端 / TUI 视觉风格**：全量汉化界面、等宽数字对齐、1px 锐利直角边框与终端提示符标题栏，自动适配 Paseo 明暗主题及移动端紧凑布局。
- **侧边栏底栏**：一行展示今日 Token 总量、对比典型日（近 28 天活跃日中位数）的进度仪表以及估算费用。
- **弹出层**：日 / 周 / 月总量、与上一周期的同比变化、直角堆叠柱状图；日视图另附典型日基准与日均 / 折合月均消耗。
- **完整「Token 用量」页面**（支持命令面板打开）：30 天 / 12 周 / 12 个月历史趋势、每百万 Token 成本、缓存命中率、输入/输出/缓存构成、可展开的按 Agent 与模型明细，以及最近会话记录（含每个会话的平均输出速度 Token/s）。
- **会话用量胶囊与面板**：每个 Agent 输入框上方显示当前会话 Token 总量，点击可查看主对话、子任务 Agent、Paseo 子 Agent 及模型明细表。
- **主流 AI 品牌配色**：
  - Claude Code：`#D97757`（陶土橘）
  - Codex：`#9CA3AF`（暗色中性银灰）/ `#525866`（亮色深石墨）
  - Antigravity：`#4285F4`（科技蓝）
  - Gemini CLI：`#8E75FF`（蓝紫）
- **完全离线统计**：内置 `ccusage`（`20.1.2`）直接读取本机日志并按内置 API 标价估算，不向外发送任何数据。

## macos-ghostty-theme 功能

- **单主题自动跟随系统（`macOS·Ghostty`）**：不向外观页额外堆叠重复卡片，只注册 1 个随系统浅色 / 深色自动切换的主题。
- **浅色模式（macOS）**：纯白画布 `#ffffff`、浅灰卡片 `#f5f5f7`、分组侧边栏 `#f2f2f7`、苹果系统蓝强调色 `#0071e3`。
- **深色模式（Ghostty）**：沿用 Paseo 内置 Ghostty 深蓝灰暗色调 `#282c34`、更深一档的侧边栏 `#21252d`、强调色 `#3570e0`。
- 纯客户端主题，无后台进程，要求 Paseo **0.16.0** 及以上。安装后在 **Settings → Appearance** 中选择 **`macOS·Ghostty`** 即可。

## 环境要求（ccusage-stats）

- Paseo **0.11.1** 及以上（daemon 与 app）。
- daemon 已开启插件（**Settings → Plugins → Enable plugins**）。
- daemon 主机已安装 Node.js 与 npm（用于安装内置 `ccusage` 依赖）。

## 安装

### 从 GitHub 安装（推荐）

```bash
paseo plugin install github:Marsdlc/paseo-kit:plugins/ccusage-stats
paseo plugin install github:Marsdlc/paseo-kit:plugins/macos-ghostty-theme
```

后续更新：

```bash
paseo plugin update ccusage-stats
paseo plugin update macos-ghostty-theme
```

### 从本地克隆安装

```bash
git clone https://github.com/Marsdlc/paseo-kit.git
cd paseo-kit
npm run install:all
paseo plugin install "$PWD/plugins/ccusage-stats"
paseo plugin install "$PWD/plugins/macos-ghostty-theme"
paseo plugin ls
```

## 开发流程

```bash
npm run typecheck
paseo plugin reload ccusage-stats   # 或 macos-ghostty-theme
paseo plugin ls
paseo plugin logs ccusage-stats
```

## 许可证

采用 [Apache License 2.0](LICENSE)，另见 [NOTICE](NOTICE)。
