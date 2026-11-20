# IDLE. — 失业指南

> 域名：`idle.fs.kg`

停下来，不等于停下。把裁员、待业、找方向这段日子拆成能一步步做完的事：先稳住现金流，再处理手续，然后重新出发。

这是一个**通用行动清单**，不是法律、财税或政策结论。所有待遇、补偿与规则都以当地官方渠道为准；涉及争议请咨询专业人士。

零依赖、零构建的单页静态站，可直接双击 `index.html` 打开，也可部署到 Vercel。不卖课、不承诺结果、不收集任何信息。

## 内容与结构

- **先做这 7 件事**：可勾选的行动清单，每条含「怎么做」与「完成标准」；勾选进度保存在浏览器 `localStorage`，可重置
- **3 分钟分流**：五种常见处境（刚被谈话 / 已经离开 / 快没钱了 / 想换方向 / 想自己干），选中即给出眼前三步
- **按时间读**：失业前、前 7 天、1–3 个月、3–6 个月、半年以上，各阶段任务不同
- **算一笔账**：现金流缓冲月数与 13 周净余额，纯本机计算，不上传
- **六套情景**：裁员谈话、手续、资金紧张、无面试、自己赚钱、家庭与城市决策
- **常见问题**：五条高频问题

## 与参考项目的关系

内容与结构受开源项目 [AIPMAndy/how-to-survive-unemployment](https://github.com/AIPMAndy/how-to-survive-unemployment) 启发（内容 CC BY 4.0）。本站为**独立重写与整理**，未复制其原文、政策条目或数据文件；页面内已标注出处。若引用其具体内容或政策数据，请自行核对原文并保留署名。

本站不含任何具体城市的政策条文、核验日期或补偿法律结论——这类信息变化快且属地差异大，请直接查官方渠道。

## 文件

- `index.html`：页面结构、SEO / OG、首屏防闪主题脚本
- `styles.css`：全部样式（静绿「喘息指南」，浅 / 深主题）
- `app.js`：清单、分流、计算器、主题切换、移动菜单
- `data.js`：站点信息、7 件事、分流路线、阶段、情景、FAQ
- `favicon.svg` / `favicon.ico`：矢量 + 多尺寸位图图标
- `robots.txt` / `sitemap.xml` / `vercel.json`：SEO 与部署配置

## 修改内容

- **文案**：`index.html` 的 `<body>`（hero、提醒、区块标题、关于）。
- **清单 / 分流 / 阶段 / 情景 / FAQ**：全部在 `data.js`（`IDLE_FIRST7` / `IDLE_ROUTES` / `IDLE_PHASES` / `IDLE_SOPS` / `IDLE_FAQS`）。新增条目复制一条对象改字段即可，无需改 HTML。
- **站点信息 / 邮箱**：`data.js` 的 `window.IDLE_SITE`（`email` 用于页脚 mailto）。
- **配色**：`styles.css` 顶部 `:root` 与 `[data-theme="dark"]`（强调色 `--accent` 为静绿）。
- **勾选存储键**：`idle.checks.v1`；主题键 `idle.theme`（三态 `system` / `light` / `dark`）。

## 隐私

无后端、无数据库、无第三方脚本或字体 CDN。勾选记录只存在浏览器本地；现金流数字只在当前页面计算，不发送到任何地方。

## 本地预览

```bash
cd idle
python3 -m http.server 8000
# http://localhost:8000
```

## 部署

Vercel 导入仓库，Root Directory 设为 `idle`，其余留空（已内置 `vercel.json`）。域名 `idle.fs.kg` 在项目 Settings → Domains 添加，按 Vercel 给出的 DNS 记录配置解析。
