# Herdr 的 VS Code 布局

一个面向 [Herdr](https://herdr.dev) 桌面应用的布局与 mod，把你的编程 agent 放进 VS Code 风格的工作区：左侧是文件、搜索和 Git，中间是 agent 的终端和代码编辑器，右侧是空间（Spaces）和 agent，底部是状态栏。

它只借鉴了 VS Code 的外观和使用习惯：不会修改 VS Code，也不需要安装 VS Code。

![使用 VS Code 布局的 Herdr：源代码管理、提交图、agent 终端、编辑器和 agent 列表](preview.png)

## 特点

- **终端与编辑器并排。** 看着 agent 工作的同时，在旁边阅读或编辑同一批文件。如果 agent 修改了你正在编辑但尚未保存的文件，保存时不会悄悄覆盖它的改动。
- **给 agent 写备注（Remark）。** 在文件或 diff 里选中若干行，写下备注，`path:lines` 和你的文字会出现在 agent 的输入框里（不会自动发送），可以连续收集多条。
- **带提交图的源代码管理。** 暂存、提交、amend、同步、分支、stash、标签、diff，以及待推送和待拉取的变更。
- **agent 正在做什么。** 状态栏会显示当前终端是在写代码、跑测试、构建、审查还是提交，以及已经持续了多久。
- **谁在等你。** 等待中的 agent 计数，以及一个可以跳到下一个等待 agent 的快捷键，支持跨空间。
- **从文件夹新建空间。** 标题栏右上角的 **+ New Space** 按钮打开系统文件夹选择器，选中目录后直接以该目录创建并进入空间，不用先开终端再手动切换。
- **单词搜索。** 标题栏的 **Go to File**（放大镜图标）打开文件搜索：空输入时只显示标题和搜索框，输入关键词后才展开按相关度排序的结果列表，清空后收起；`>` 进入命令面板，`@` 查找 agent 和标签页。

## 环境要求

- Herdr 桌面应用。基于 0.1.21 版本开发和测试。
- `git`。
- [ripgrep](https://github.com/BurntSushi/ripgrep) 可选：没有它时，搜索会使用 `git grep`。
- [Node.js](https://nodejs.org) 可选：Code Preview 的语法着色在后台由 Node 运行 highlight.js（`mods/vscode/highlight-runner.mjs`）；没有 Node 时 Code Preview 仍可用，只是显示纯文本。

| 系统 | 状态 |
|---|---|
| Linux | 在此开发和日常使用 |
| macOS | 正在使用并测试（已处理窗口按钮遮挡标签页等细节） |
| Windows（含或不含 WSL） | 代码已支持，尚未在真实 Windows 机器上运行验证 |

## 安装

### 让 agent 安装（推荐）

把下面这段发给你的 agent：

```text
Read ~/.config/herdr-app/AGENTS.md, then add this layout: https://github.com/AndDevMK/herdr-layout-vscode/tree/main
```

agent 会先读取本机的 `~/.config/herdr-app/AGENTS.md` 了解 Herdr 的规范，再把 `layouts/vscode.json`、`mods/vscode/` 和布局自带的主题 `themes/jetbrains-darcula.json` 放进 `~/.config/herdr-app`。

### 脚本安装（可选）

仓库自带的安装脚本主要用于本地测试或离线安装，不是 Herdr 官方命令。

**Linux 和 macOS**

```sh
git clone https://github.com/AndDevMK/herdr-layout-vscode.git
cd herdr-layout-vscode
./install.sh
```

**Windows：** 下载仓库后双击 `install.cmd`，或在 PowerShell 中运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

脚本会把 `layouts/vscode.json`、`mods/vscode/` 以及主题 `themes/jetbrains-darcula.json` 复制到 `~/.config/herdr-app`，并把旧版本备份到 `~/.local/share/herdr-vscode-backups/`（Windows 上是 `%LOCALAPPDATA%\herdr-vscode-backups\`）。也可以手动复制这几个文件。

### 切换到该布局

安装后用 **Ctrl+Shift+L** 切换，或者：

```sh
herdr-app do layout.switch --name vscode
```

你原来的布局会保留，再按一次 Ctrl+Shift+L 就能切换回去。

用脚本安装更新时，先 `git pull` 再执行一次安装脚本；用 agent 安装更新时，把上面的提示再发给它一次。执行前先保存 Herdr 编辑器里打开的文件。

### 快捷键

终端获得焦点时也必须生效的快捷键放在 Herdr 的 `~/.config/herdr-app/keys.json` 中，安装脚本不会改动它，需要你自己添加这段：

```json
"layout:vscode": {
  "ctrl-`": "vscode.terminal",
  "ctrl-@": "vscode.terminal",
  "ctrl-shift-s": "vscode.beside",
  "ctrl-shift-a": "vscode.attention",
  "ctrl-shift-m": "vscode.remark"
}
```

`ctrl-@` 等同于 `` Ctrl+` ``（部分键盘布局需要）。一旦你编辑过 `keys.json`，Herdr 就不会再自动更新该文件。

| 快捷键 | 作用 |
|---|---|
| `` Ctrl+` `` | 显示或隐藏编辑器 |
| Ctrl+Shift+S | 终端与编辑器并排显示 |
| Ctrl+Shift+A | 跳到下一个等待你的 agent |
| Ctrl+Shift+M | 给 agent 写备注 |
| Ctrl+Shift+P | 命令面板：`VSCode:` 和 `Git:` 开头的命令 |
| Ctrl+S、Ctrl+W | 保存、关闭编辑器标签页 |
| Alt+Z | 切换自动换行 |
| Ctrl+Shift+V | 预览 Markdown 和 SVG |
| Ctrl+Enter | 在提交信息输入框中提交 |
| 在终端里 Ctrl+点击 `file:line` | 在编辑器中打开对应位置 |

## 界面说明

### 标题栏

显示当前空间的会话标签页。滚轮可以横向滚动标签列表，**▾** 列出放不下的标签页。名字以 ✓ 开头的已完成标签页，在你离开 10 秒后会被收纳到 **Finished** 按钮里；如果它的 agent 需要你，会自动回到标签栏。在 macOS 上标签页会避开左上角的红黄绿窗口按钮。

最右侧是右侧栏的显示/隐藏按钮，它左边是 **+ New Space** 胶囊按钮：点击打开系统文件夹选择器（只选本机文件夹），选中后新建一个以该文件夹为目录的空间，终端直接在该目录启动并切换过去；取消选择则不做任何事。右侧 Spaces 面板自带的 `+` 保持 Herdr 原有行为（在默认目录新建空间）。**+ New Space** 左侧是同样式的 **Go to File**（放大镜图标 + 文字）按钮，打开文件搜索；没有工作区（未打开文件夹）时隐藏。

### 资源管理器（Explorer）

以 Git 状态颜色显示的仓库文件树，文件和文件夹使用 vscode-icons 图标。单击打开一个独立标签页，双击同样打开并激活。右键菜单可以新建、重命名、删除（移到废纸篓）、复制路径、**把路径插入 agent 终端**，以及在某个文件夹里打开终端或搜索。文件可以直接拖进终端。

### 搜索

在整个项目中搜索和替换，支持区分大小写、全词匹配、正则表达式，以及包含/排除过滤器。

### 源代码管理（Source Control）

- Merge、Staged、Changes 三个分组，支持暂存、取消暂存、丢弃和查看 diff。
- Commit、Amend、Commit & Push、Commit & Sync。没有暂存内容时，Commit 会提交全部改动，但会先列出文件并在有 agent 正在该仓库工作时给出提醒；实际提交的就是列出的那份清单。
- 带分支过滤的提交图。点击提交查看涉及的文件，右键可以 checkout、建分支、打标签或 cherry-pick。
- **…** 菜单里是其余操作：rebase 拉取、force push with lease、merge、rebase、stash、标签、撤销上一次提交。

### 编辑器

多标签页（所有打开的文件都保留自己的标签页，可点击切换、滚轮或触控板横向滚动、拖拽调整顺序）、面包屑、语法高亮、代码折叠、Markdown/SVG 预览、图片查看器、diff 和提交视图。没有未保存修改的文件会跟随 agent 在磁盘上的改动；有未保存修改时由你决定保留哪个版本。每个空间各自维护自己打开的文件。

文本类文件（`.md`、`.txt`、`.rst`、`.adoc`、`.log` 等）默认按编辑区宽度自动换行；代码和配置文件默认不换行。

diff 里的图片也能预览：新增/未跟踪显示当前图片，删除显示旧图片（来自暂存区或 HEAD 的 git blob），修改过的图片在面包屑右侧切换 **Previous** / **Current**（各自保留缩放/平移）；状态栏显示当前图片的分辨率和大小。多文件提交视图（commit）里的图片暂不支持，远程机器上的图片仍受图片查看器的本机限制。

代码文件默认以只读的 **Code Preview** 打开（highlight.js 支持的语言：Dart、JS/TS、Python、Go、Rust、Java、Kotlin、Swift、Proto、C/C++、C#、PHP、Ruby、Lua、Scala、JSON、YAML、TOML、HTML/CSS、SQL、Shell、Dockerfile、Makefile 等）。预览先显示纯文本，语法着色在后台由 Node 子进程运行 highlight.js 完成（Herdr 的 mod 脚本单次执行时间很短，放不进同步高亮；没有 Node 时保持纯文本）。预览带行号，支持整行选择、复制所选行、Ctrl/Cmd+A 全选，选中行后 Ctrl+Shift+M 可写备注；点面包屑右侧的 **Code Preview** 可切换为 **Text Editor** 编辑，切回预览会显示最新文本。Markdown 和 SVG 保留各自的预览切换；纯文本、无扩展名以及 highlight.js 没有语法的扩展名仍用原生编辑器打开。

### 状态栏

左侧是分支和同步状态、当前文件的缩进/编码/换行符/语言等详情；右侧显示等待你的 agent、当前终端的阶段、正在工作的 agent 数量，以及 Claude 的额度限制。

## agent 阶段

状态栏会为当前标签页的终端显示下列阶段之一，以及持续的分钟数。悬停提示里会补充正在运行的命令、子 agent 和最近的步骤。

| 显示 | 含义 |
|---|---|
| writing code、writing docs | 正在编辑代码或文档 |
| running tests | vitest、jest、pytest、`go test`、`cargo test`、`npm test` 等 |
| checks | Linter 和类型检查 |
| gates | 项目里的 `gates.py` 脚本（如果存在） |
| building | 构建 |
| testing in the browser | 通过 MCP 做浏览器自动化 |
| reviewing、committing | 子 agent 审查、提交 |
| reading files、searching the web、running a command、thinking | 其他情况 |

无需额外配置。mod 每 3 秒查看一次终端进程；对于 Claude Code，还会读取 `~/.claude` 下的会话记录。对其他 agent 和普通 shell 只显示能观察到的进程：测试、检查、构建和提交。Claude Code 的会话记录格式没有公开文档，升级后依赖它的阶段识别可能失效。没有 WSL 的 Windows 不显示阶段。

## Claude 的额度限制

Claude Code 只会把 5 小时和 7 天的用量限制汇报给它的 [status line](https://code.claude.com/docs/en/statusline) 脚本。想在这里显示，需要让你的脚本把数据保存到 `~/.cache/claude-limits.json`，时间使用 Unix 秒：

```json
{
  "five_hour": { "used_percentage": 38, "resets_at": 1798140000, "at": 1798129000 },
  "seven_day": { "used_percentage": 61, "resets_at": 1798390000, "at": 1798129000 }
}
```

`at` 是数据到达的时间。没有这个文件时不显示额度。

## 运行与读取的内容

- 会运行 `git`、`rg`、`sh` 以及小型系统工具：`ps`、`gio trash`、`xdg-open`、`notify-send`；没有 WSL 的 Windows 上用 PowerShell 替代。
- 会读取你的项目文件，以及用于阶段和额度的 `~/.claude/sessions`、`~/.claude/projects` 和 `~/.cache/claude-limits.json`。
- 自身不发起网络请求；只有它调用的 Git 会在 fetch、pull、push、sync 时联网。
- 不会把任何数据发送到其他地方。

## 限制

- 超过 1 MB 的文本文件和超过 50 MB 的图片无法打开；超过约 700 KB 的文件为只读。
- 在其他机器（SSH）的空间中，编辑器为只读且不显示图片；Git、搜索和资源管理器正常工作。
- 没有缩略图（minimap），也不支持两个文件左右并排显示。
- 系统通知只在 Linux 上有效。
- pull 和 push 在没有终端的情况下执行，因此 Git 无法交互式询问密码，需要配置 ssh-agent 或凭据助手。

## Windows

**使用 WSL**（Settings → Machines → This computer → 选择你的发行版）：终端、Git 和搜索都在 Linux 中运行，所以 `git` 以及需要的 `ripgrep` 应安装在发行版里。安装脚本要在 Windows 侧运行，因为 Herdr 的设置保存在 Windows 上。

**不使用 WSL** 时需要安装 [Git for Windows](https://git-scm.com/download/win)。ripgrep：`winget install BurntSushi.ripgrep.MSVC`。带密码的 SSH key 需要加入 OpenSSH agent，否则 pull 和 push 会在 3 分钟后失败。

如果遇到问题，请带上错误信息到 [issues](https://github.com/AndDevMK/herdr-layout-vscode/issues) 反馈。

## 卸载

先用 Ctrl+Shift+L 切换到其他布局，然后删除 `~/.config/herdr-app/mods/vscode`、`~/.config/herdr-app/layouts/vscode.json` 和 `~/.config/herdr-app/themes/jetbrains-darcula.json`。如果你之前往 `keys.json` 里加过 `layout:vscode` 这一段，也一并删掉。

## 项目结构

| 路径 | 说明 |
|---|---|
| `layouts/vscode.json` | 窗口布局：区域、尺寸、每个区域显示 mod 的哪个部分，以及主题、圆角面板等外观配置 |
| `mods/vscode/` | mod 本体：纯 JavaScript；除随仓库携带的 highlight.js 外无依赖、无构建步骤 |
| `mods/vscode/highlight-runner.mjs` | Code Preview 的 Node 着色脚本：用 highlight.js 把文件切成按行 token，由编辑器通过 `exec` 调用 |
| `mods/vscode/vendor/highlight.min.mjs` | Code Preview 使用的 highlight.js 完整构建（含全部语言，仅此一处第三方运行时文件） |
| `mods/vscode/fileicons/` | 由 vscode-icons 生成的文件/文件夹图标与映射表（`tools/build-file-icons.mjs` 生成） |
| `themes/jetbrains-darcula.json` | 布局自带的 JetBrains Darcula 主题 |

Herdr 会在 mod 文件变化时自动重载。可以用 `herdr-app check mods/vscode` 检查你的改动。

## 许可证

[MIT](LICENSE)。Lucide 图标、vscode-icons 文件图标和 highlight.js 各自保留自己的许可证：[Lucide](licenses/Lucide.txt)、[vscode-icons](licenses/vscode-icons.txt)、[highlight.js](licenses/highlight.js.txt)。

## 致谢

大部分界面图标来自 [Lucide](https://lucide.dev)（[许可证](licenses/Lucide.txt)）。文件和文件夹图标来自 [vscode-icons](https://github.com/vscode-icons/vscode-icons)（[许可证](licenses/vscode-icons.txt)），可用 `npx --yes tsx tools/build-file-icons.mjs /path/to/vscode-icons` 重新生成。代码预览的语法着色使用 [highlight.js](https://highlightjs.org)（[许可证](licenses/highlight.js.txt)）。本项目是独立项目，与 Microsoft 或 Herdr 无关。Visual Studio Code 是 Microsoft 的商标。
