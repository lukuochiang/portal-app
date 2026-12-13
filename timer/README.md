# timer — 上班 / 下班计时器

> 域名：`on.fs.kg`（上班）、`off.fs.kg`（下班）

同一份静态文件按访问域名切换「两种生活」的双域名计时器：按排班和时薪实时算今日已赚、每秒速度、距离下班倒计时、工时进度、本月与本周累计。零依赖、零构建。

## 双域名同页

- `on.fs.kg`：上班计时器，橙蓝强调色
- `off.fs.kg`：下班计时器，绿调强调色；标题、描述、倒计时与打卡文案同步换成放松口吻，标签页图标由钟表变月亮
- 核心计算完全一致，两种生活各自独立的设置与打卡记录（`localStorage` 命名空间按模式隔离）

域名判定在 `index.html` 头部的内联脚本写入 `data-mode`；本地预览可用 `?host=off.fs.kg` / `?host=on.fs.kg` 覆盖，标题 / 描述 / Slogan 一并切换。左上角图标点击可在两域名间直接跳转（本地则走 `?host=` 切换）。

## 文件

- `index.html`：结构、SEO / OG、首屏防闪与双域名判定脚本
- `styles.css`：样式、深浅色自适应、设置抽屉、蚂蚁搬家动效
- `app.js`：全部计算、设置、打卡与主题逻辑
- `sw.js`：Service Worker，静态资源 cache-first；新增静态资源时需同步预缓存清单并 bump `CACHE`
- `manifest.webmanifest`：PWA 清单，图标为 `assets/favicon.svg`

## 修改内容

- **默认值**：`app.js` 顶部的 `DEFAULTS` —— 时薪 `hourly`、计算方式 `payMode` / `payInput`、上下班 `start` / `end`、午休 `breakStart` / `breakEnd`、出勤日 `weekdays`、目标物品 `itemName` / `itemPrice`。
- **文案**：`index.html` 的 `<body>`（两种生活的标题 / 描述由头部脚本按 `data-mode` 切换）。
- **配色**：`styles.css` 的 `:root` 与深色变量；上班 / 下班强调色分别对应橙蓝与绿调。
- **设置持久化**：`localStorage` 键 `timer.settings.v1.work` / `timer.settings.v1.off`；主题键 `timer.theme`（跟随系统 / 日间 / 夜间三态，跟随系统走 `prefers-color-scheme`，切换联动 `theme-color`）。
- **调试**：可用 `?now=YYYY-MM-DDTHH:MM:SS` 冻结时间（如 `?now=2026-11-02T15:05:37`）。

## 核心计算

按排班 + 时薪实时算今日已赚、每秒速度、距离下班倒计时、工时进度、本月累计（已过工作日按满勤补算）；午休不计薪，支持下班打卡 / 撤销与「休息日也上班」，目标物品换算。时薪支持四种计算方式：直接填时薪、月薪（÷21.75÷计薪工时）、日薪（÷计薪工时）、周薪（÷5÷计薪工时），折算结果实时显示并写回 `hourly`。

## 本地预览

```bash
cd timer
python3 -m http.server 8000
# 上班：http://localhost:8000/?host=on.fs.kg
# 下班：http://localhost:8000/?host=off.fs.kg
```

Service Worker 在 `file://` 下不生效，建议用 HTTP 方式预览。

## 部署

Vercel 导入仓库，Root Directory 设为 `timer`，其余留空。把 `on.fs.kg` 与 `off.fs.kg` **都加到同一个项目的 Domains**（哪个设为主域名都行，另一个作为别名指向同一份部署），两个域名共用同一份静态文件，不需要建第二个项目。
