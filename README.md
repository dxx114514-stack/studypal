# dxx's StudyPal

免费、无广告、开源的全学科 AI 学习伴侣。用户自备 API Key 直连模型服务商，所有请求流式返回，所有学习数据留在本机。

[![Release](https://img.shields.io/github/v/release/dxx114514-stack/studypal)](https://github.com/dxx114514-stack/studypal/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-lightgrey)](#下载)
[![Website](https://img.shields.io/badge/website-sp.dxxj.de5.net-2f6fed)](https://sp.dxxj.de5.net)

桌面端基于 Electron，移动端基于 Capacitor，两端共享同一套 Vue 3 渲染层与核心层。没有服务器、没有账号、没有云同步。

## 特性

| 功能 | 说明 |
| --- | --- |
| 拍照答疑 | 上传题目图片或文字，支持「苏格拉底式提示」与「完整解析」两种模式 |
| AI 对话 | 多轮对话、历史会话切换、会话删除、可选图片输入、可选联网搜索 |
| 写作批改 | 中文 / 英文作文评分（百分制）、分类问题、润色范文、CEFR 等级 |
| 思维导图 | 笔记一键转导图，兼容 OneLook 导入格式，支持 SVG / PNG / Markdown 导出 |
| 复习卡片 | AI 生成卡片，`[1,3,7,14,30]` 天间隔复习，四档评分 |
| 错题本 | 手动录入、答疑结果一键存入，按待复习筛选并评分 |
| 背单词 | 导入自定义词库（CSV / TSV / 纯文本），英文选中文、中文选英文、中文输入英文三种题型，成绩本地留存 |
| 学习计划 | 按天安排任务、勾选完成、到点提醒（应用运行时生效） |

其他：5 个学段 × 10 个学科、三种模型协议（OpenAI 兼容 / Anthropic / Gemini）、本地模型（Ollama / LocalAI / vLLM）、`<think>` 思考过程自动折叠、主题切换、数据导入导出备份。

## 下载

前往 [Releases](https://github.com/dxx114514-stack/studypal/releases/latest) 获取最新版本：

| 平台 | 文件 |
| --- | --- |
| Windows | `dxxs-StudyPal-<版本>-win-x64.exe`（安装包） / `.zip`（免安装） |
| macOS | `dxxs-StudyPal-<版本>-mac-arm64.dmg` / `-mac-x64.dmg` |
| Linux | `dxxs-StudyPal-<版本>-linux-x86_64.AppImage` / `-linux-x64.zip` |
| Android | `dxxs-StudyPal-<版本>-android-release.apk`（已签名） |
| iOS | `dxxs-StudyPal-unsigned.ipa`（未签名，需自行签名安装） |

> Android 与 iOS 的签名说明见 [发布文档](https://github.com/dxx114514-stack/studypal/wiki/08-跨端打包发布)。
> macOS 与 iOS 产物未做代码签名与公证，首次打开需要在系统设置中允许。

## 快速开始

环境要求：Node.js ≥ 20、npm ≥ 9。

```bash
git clone https://github.com/dxx114514-stack/studypal.git
cd studypal
npm install
npm run dev
```

生产构建与打包：

```bash
npm run build          # 类型检查 + 构建三端产物到 out/
npx electron .         # 运行构建结果
npm run dist:win       # 生成 Windows 安装包到 release/
npm run dist:mac       # macOS dmg
npm run dist:linux     # Linux zip / AppImage
npm run dist:android   # Android APK（需 JDK 17 + Android SDK）
```

首次使用需要在「设置」中配置模型：填写服务商 Base URL、模型名与你自己的 API Key，点「测试连接」确认可用后保存。详细步骤见 [AI 提供商配置](https://github.com/dxx114514-stack/studypal/wiki/05-AI提供商配置)。

支持的预设：OpenAI、Anthropic、Google Gemini、DeepSeek、通义千问、Ollama、LocalAI / vLLM，也可自建任意 OpenAI 兼容端点。

## 项目结构

```
.
├── core/                 # 平台无关核心层：类型、AI 客户端、Prompt、SRS、导图、词库
│   ├── ai/               # 统一流式客户端与三协议适配器
│   ├── prompts/          # 各功能系统提示词
│   ├── srs/              # 间隔复习调度
│   ├── markdown-tree/    # Markdown 双格式解析、序列化、SVG 布局
│   └── vocab/            # 词库解析与测验生成
├── storage/              # Dexie 驱动、内存兜底驱动、仓储与备份
├── electron/             # Electron 主进程、preload、白名单 IPC
├── mobile/               # Capacitor 桥接（相机 / 文件 / 通知 / 分享）
├── renderer/             # Vue 3 渲染层：页面、组件、Store、服务
├── tests/                # Vitest 单元测试
├── docs/                 # 官网落地页（GitHub Pages）
└── .github/workflows/    # CI、多平台发布、Pages 部署
```

`core/` 不允许引入任何 DOM、Node、Electron、Capacitor API，因此可被 Node 脚本直接运行（见 `npm run example:*`）。

## 技术栈

| 层次 | 选型 |
| --- | --- |
| 桌面壳 | Electron 33 + electron-vite 2 |
| 移动壳 | Capacitor 6 |
| 渲染层 | Vue 3.5 + TypeScript 5.6 + Pinia 2 + vue-router 4 |
| 构建 | Vite 5 + electron-builder 25 |
| 本地存储 | IndexedDB via Dexie 4（内存驱动兜底） |
| Markdown / 公式 | marked + KaTeX |
| 测试 | Vitest |

## 测试

```bash
npm test            # 跑全部单元测试
npm run test:watch  # 监听模式
npm run typecheck   # 类型检查（node + web 两侧）
```

当前覆盖复习调度、Markdown 解析与 OneLook 往返、JSON 容错、SSE 解析、卡片规范化、词库解析与判分、提示词身份约束、搜索适配器等模块。

## 隐私

- 不收集任何数据，不上传学习内容，没有账号体系与中转后端。
- 你的请求从本机直接发往你配置的模型服务商，费用由服务商按用量向你收取。
- API Key 在桌面端优先使用系统安全存储加密，移动端与浏览器环境为本机明文。
- 导出的备份文件包含 Key，请勿公开分享。

## 文档

完整中文文档在 [GitHub Wiki](https://github.com/dxx114514-stack/studypal/wiki)：

| 页面 | 内容 |
| --- | --- |
| [01 项目简介](https://github.com/dxx114514-stack/studypal/wiki/01-项目简介) | 定位、目标用户与设计原则 |
| [02 快速开始](https://github.com/dxx114514-stack/studypal/wiki/02-快速开始) | 安装、开发、构建与排错 |
| [03 架构说明](https://github.com/dxx114514-stack/studypal/wiki/03-架构说明) | 分层、数据表、安全边界与数据流 |
| [04 功能模块](https://github.com/dxx114514-stack/studypal/wiki/04-功能模块) | 各页面行为与 Prompt 说明 |
| [05 AI 提供商配置](https://github.com/dxx114514-stack/studypal/wiki/05-AI提供商配置) | 三种协议、预设、本地模型与代理 |
| [06 思维导图与 OneLook](https://github.com/dxx114514-stack/studypal/wiki/06-思维导图与OneLook) | 双格式解析与导出格式 |
| [07 复习算法](https://github.com/dxx114514-stack/studypal/wiki/07-复习算法) | 间隔与四档评分规则 |
| [08 跨端打包发布](https://github.com/dxx114514-stack/studypal/wiki/08-跨端打包发布) | 打包、签名、CI 与权限 |
| [09 FAQ](https://github.com/dxx114514-stack/studypal/wiki/09-FAQ) | 常见问题与排错 |
| [10 贡献与开源协议](https://github.com/dxx114514-stack/studypal/wiki/10-贡献与开源协议) | 开发约定与第三方许可 |
| [11 使用条款](https://github.com/dxx114514-stack/studypal/wiki/11-使用条款) | EULA：可做与不可做、责任界限 |

## 贡献

欢迎提 Issue 与 PR。提交前请确保 `npm run typecheck` 与 `npm test` 通过，并遵循现有目录划分：`core/` 保持零平台依赖，平台差异只出现在 `electron/` 与 `mobile/`。

## 协议

- 源代码：[MIT License](LICENSE)
- 使用条款：[11 使用条款](https://github.com/dxx114514-stack/studypal/wiki/11-使用条款)

本软件不提供模型服务，API 费用由模型服务商按用量直接向你收取。
