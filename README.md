<div align="center">

<br>

<img src="docs/logo.svg" width="64" alt="posefit">

# posefit

**基于 PoseWear 二次开发的视觉参考图库与浏览器 AI 生图/试穿工作台**

[![License: MIT](https://img.shields.io/badge/license-MIT-111111?style=flat)](LICENSE)
[![GitHub](https://img.shields.io/badge/GitHub-tommycyl%2Fposefit-ff2442?style=flat)](https://github.com/tommycyl/posefit)

</div>

---

## 界面预览

<p align="center">
  <img src="docs/studio.jpg" alt="posefit 创作工作台与无限空间画布" width="900">
</p>

<table>
  <tr>
    <td width="33.3%" valign="top">
      <img src="docs/home.jpg" alt="图库浏览与筛选"><br>
      <b>图库浏览与快筛</b><br>
      <sub>12 个参考图库，支持色卡、分类与关键词检索，并附带中英双语提示词。</sub>
    </td>
    <td width="33.3%" valign="top">
      <img src="docs/lightbox.jpg" alt="大图检视与透视对比"><br>
      <b>大图检视与透视对比</b><br>
      <sub>支持 2× 缩放、镜像、构图参考线、三阶明度、剪影与线稿/深度图卷帘对比。</sub>
    </td>
    <td width="33.3%" valign="top">
      <img src="docs/dark.jpg" alt="深色模式与悬浮工作台"><br>
      <b>深色模式与悬浮工作台</b><br>
      <sub>浏览时随手加图入组，在底部悬浮工作台直接调参并提交生图任务。</sub>
    </td>
  </tr>
</table>

---

## 二开变更

- **品牌与界面重构**：更新为 `posefit` 标识与站点视觉设计，调整悬浮/完整工作台与本地上传交互体验：
  1. **精简「我的」下拉菜单**：移除「生成记录」下方冗余的「图片保留 72 小时」提示文本（保留本地 72 小时自动清理机制与生成记录页说明）。
  2. **画布下载图标优化**：将无限空间画布输出节点的下载按钮由纯字符 `↓` 替换为圆角线性 SVG 下载图标，调整为圆形居中按钮并添加悬停微下移反馈。
  3. **工作台姿势上传与「从库中选」高亮**：为工作台「姿势」模块新增本地上传按钮与拖拽上传（最多 6 张，完整支持中英文提示词拼装、画布渲染及生成记录回填），并为各参考模块上传按钮旁的「从库中选」增加品牌红轻量描边高亮。
  4. **卡片防重叠与快捷键角标对齐**：修复场景/光影/道具等多角度卡片中主动作按钮与底部角度条重叠、「最近」页移除按钮与左上角编号角标重叠，以及工作台顶部「快捷操作」`Ctrl K` 角标垂直偏上错位的问题。
- **自定义中转与后台队列**：扩展代理转发与中转预设（如 APIMart、OpenAI Images、xAI Grok、FLUX.2、Qwen-Image、Gemini 等），基于 Web Worker 实现后台并发任务队列与状态轮询（见 [中转配置说明](docs/image-relays.md)）。
- **自定义姿势接入**：支持通过本地 `custom-poses/` 目录扩展自定义姿势条目（如电商穿搭姿势），在本地预览和静态构建中自动合并到姿势库。

---

## 核心特性

- **12 个视觉参考素材库**：覆盖姿势、深度姿势、服装、动画服装、历代服饰、人像、表情、发型、场景、光影、道具与家具；支持 2–4 图同屏参考对比与全屏速写定时练习。
- **无限空间画布与悬浮工作台**：支持自由拖拽缩放参考卡、可注入提示词的导演便签、语义连线、输出预览回钉画布、造型方案保存与复用。
- **多种生图方式**：
  - **云端 API / 自定义中转**：自带 API Key 直连或经 Cloudflare Pages Function（`functions/api/proxy.js`）转发，配置见 [docs/image-relays.md](docs/image-relays.md)。
  - **本机生图引擎**：直连本机 ComfyUI 或 `stable-diffusion.cpp`（`sd-server`），配置与工作流见 [docs/local-engines.md](docs/local-engines.md)。
  - **AI 智能体（MCP）**：内置只读 stdio MCP 服务供 Codex / Claude 等选图与拼装提示词，接入见 [mcp/README.md](mcp/README.md)。
- **零账号纯本地**：收藏、方案、画布布局与 API Key 仅保存在浏览器 `localStorage`，生成记录存储在本地 IndexedDB。

---

## 本地运行与测试

需要 **Node.js 22.12+**（静态构建另需 Python 3 与 Pillow，详见 [AGENTS.md](AGENTS.md)）：

```sh
git clone https://github.com/tommycyl/posefit.git
cd posefit
npm ci
npm start
```

启动后访问 `http://127.0.0.1:8787/`。运行离线回归测试：

```sh
npm run test:offline
```

---

## 上游来源与许可

- 本项目基于上游开源项目 [atuizz/posewear](https://github.com/atuizz/posewear) 进行二次开发，代码与构建脚本沿用 [MIT](LICENSE) 协议；本仓库为独立二开版本，与上游官方站点无隶属关系。
- 图库内参考图片的版权归各自原作者或上游图库所有，详情见应用内页脚「素材来源与许可」。
