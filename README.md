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

1. **异步后台队列与任务轮询**：基于 Web Worker 实现后台生图线程，完整工作台、无限画布与悬浮工作台共用先进先出队列（每批最多 2 张并发，生成中可继续编辑素材并「加入队列」）；支持异步 `task_id` 自动轮询（如 APIMart 定时查询任务状态）、取消控制与任务状态追踪。
2. **自定义中转站与多协议适配**：内置 APIMart、OpenAI Images、xAI Grok、FLUX.2、Qwen-Image、Gemini、本机网关等中转预设，兼容 `multipart`（`/images/edits`）、JSON 多图（`/images/generations`）、多模态 `Chat`（`/chat/completions`）及 Gemini / xAI 协议与自定义字段、鉴权与尺寸模式，并扩展代理（`functions/api/proxy.js`）转发（详见 [中转配置说明](docs/image-relays.md)）。
3. **UI 与交互改版**：迁移为 `posefit` 品牌与深色新图标，全面优化工作台与图库细节——新增姿势本地上传与拖拽、「从库中选」品牌红高亮按钮、画布圆形 SVG 下载图标，修复多角度卡片按钮重叠及顶部 `Ctrl K` 快捷键角标错位；支持通过本地 `custom-poses/` 目录扩展自定义姿势素材。
4. **本地生成记录保存与管理**：生成的成品与上传参考图自动存入浏览器 IndexedDB，支持任务编号展示、复制与搜索、一键回填参数复现，以及 72 小时自动过期归档（保留提示词与任务元数据，同时精简「我的」下拉菜单冗余提示）。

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
