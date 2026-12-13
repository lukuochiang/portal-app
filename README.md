# portal-app

一组互相独立的静态站点，按目录拆分，每个目录对应一个域名并单独部署到 Vercel。仓库根目录不包含应用代码，也没有统一的构建流程。

## 目录一览

| 目录 | 域名 | 内容 | 技术形态 | 需要 npm |
| --- | --- | --- | --- | --- |
| `icp/` | `icp.fs.kg` | 全球云存储订阅价格对比表 | 原生 HTML + CSS + JS，运行时 `fetch` 本地 JSON | 否 |
| `idle/` | `idle.fs.kg` | 失业 / 待业行动指南 | 原生 HTML + CSS + JS，纯静态 | 否 |
| `job/` | `job.fs.kg` | JOBLESS 待业状态站（4 个页面） | 原生 HTML + CSS + JS，纯静态 | 否 |
| `nap/` | `nap.fs.kg` | GAP. 个人状态终端（计时 + 赛博木鱼） | 原生 HTML + CSS + JS，纯静态 | 否 |
| `shr/` | `shr.fs.kg` | 小链接 · 大世界品牌落地页 | Vite 5 + React 18 + TypeScript | **是** |
| `sshterm/` | `mixue.devs.surf` | SSH 工具入口页 | 原生 HTML + CSS + JS，纯静态 | 否 |
| `timer/` | `on.fs.kg` / `off.fs.kg` | 上班 / 下班计时器（PWA） | 原生 HTML + CSS + JS，纯静态 | 否 |

每个子目录都有自己的 `README.md`，包含该站点的功能说明、修改入口、本地预览与部署细节。

## npm 依赖分析

**只有 `shr/` 需要执行 `npm install`。**

- `shr/` 有 `package.json` 与 `package-lock.json`，依赖 `react`、`react-dom`，开发依赖 `vite`、`typescript`、`@vitejs/plugin-react`、`@types/react`、`@types/react-dom`。构建命令为 `npm run build`（先 `tsc --noEmit` 再 `vite build`），产物在 `dist/`。
- 其余目录都没有 `package.json` / `package-lock.json`，页面只引用本地 HTML、CSS、JS 与图片，不加载任何 CDN 或第三方运行时库，无需安装依赖，也不需要构建。
- `icp/tools/refresh.mjs` 是一个 Node 维护脚本（刷新价格与汇率数据），只使用 Node 内置模块，需要 Node 运行环境但**不需要 `npm install`**，且页面运行不依赖它。

| 目录 | `package.json` | 安装依赖 | 构建命令 |
| --- | --- | --- | --- |
| `icp` | 无 | 不需要 | 无 |
| `idle` | 无 | 不需要 | 无 |
| `job` | 无 | 不需要 | 无 |
| `nap` | 无 | 不需要 | 无 |
| `shr` | 有 | `npm install` | `npm run build` |
| `sshterm` | 无 | 不需要 | 无 |
| `timer` | 无 | 不需要 | 无 |

## 本地预览

纯静态目录（除 `shr`）可以用任意静态文件服务器，例如：

```bash
cd icp   # 换成 idle / job / nap / sshterm / timer
python3 -m http.server 8000
# http://localhost:8000
```

- `icp` 用 `fetch` 读取本地 JSON，必须走 HTTP，不能用 `file://` 打开。
- `timer` 的 Service Worker 也要求 HTTP；两个模式可用 `?host=on.fs.kg` 或 `?host=off.fs.kg` 预览。
- `idle`、`job`、`nap` 可直接双击 `index.html`。

`shr` 需要先安装依赖：

```bash
cd shr
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # 产物 dist/
```

## 部署

所有站点都是独立 Vercel 项目，导入本仓库后按目录设置 **Root Directory**：

| 目录 | Framework Preset | Build Command | Output Directory |
| --- | --- | --- | --- |
| `icp` | Other | 留空 | 留空 |
| `idle` | Other | 留空 | 留空 |
| `job` | Other | 留空 | 留空 |
| `nap` | Other | 留空 | 留空 |
| `shr` | Vite | `npm run build` | `dist` |
| `sshterm` | Other | 留空 | 留空 |
| `timer` | Other | 留空 | 留空 |

各站点无需环境变量。`shr` 的 Install Command 为 `npm install`，其余目录不执行安装与构建。自定义域名在每个项目的 **Settings → Domains** 添加，按 Vercel 控制台给出的 DNS 记录配置解析，证书由 Vercel 自动签发与续期。
