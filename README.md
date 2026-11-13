# job — JOBLESS. 待业状态站

一套「待业」主题的静态页面，主页面复刻自设计稿 `JOBLESS®`，另配三页趣味功能。零依赖、零构建，纯 HTML + CSS + 原生 JS。

## 页面

| 文件 | 页面 | 内容 |
| --- | --- | --- |
| `index.html` | 状态（主页） | `JOBLESS®` 页眉 + 「目前暂停营业」标签、插画、职业状态、状态网格、今日工作安排 |
| `daily.html` | 待业日报 | 按日期生成的睡眠 / 产出 / 精神状态 / 求职进度 / 明日计划，可重新生成；附「摸鱼一下」随机建议 |
| `quotes.html` | 失业语录 | 每天一句、可手动换一句 |
| `card.html` | 招聘卡 | 技能标签、求职状态、可到岗时间、联系方式 |

四页共用 `style.css` 与 `theme.js`（在 `<head>` 同步加载以防首帧主题闪烁），各自的内联脚本已拆成 `status.js` / `daily.js` / `quotes.js`；卡片外有一行很轻的导航把四页互相串联。

## 文件

```
job/
├── index.html    # 主页面（含内联 SVG 插画）
├── daily.html    # 今日待业日报
├── quotes.html   # 失业语录
├── card.html     # 招聘卡（纯静态，无脚本）
├── style.css     # 四个页面共用的样式与配色变量
├── theme.js      # 主题切换：跟随系统 / 夜间 / 日间（须留在 <head> 同步加载）
├── status.js     # 主页：职业状态文案 + 待业天数（原 index.html 内联脚本）
├── daily.js      # 日报：FIELDS / FISH 素材与按日期生成（原 daily.html 内联脚本）
├── quotes.js     # 语录：QUOTES 与换一句（原 quotes.html 内联脚本）
├── favicon.svg   # 深底白 J + 橙色状态点
├── favicon.ico   # 多尺寸 ICO（HTML 声明到 64x64）
└── README.md
```

## 本地预览

```bash
cd job
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

直接双击 `index.html` 也能看，只是跨页跳转会以 `file://` 打开。

## 可以改的地方

| 想改什么 | 改哪里 |
| --- | --- |
| 求职状态文案 | `status.js` 里的 `JOB_STATUS`：`open` / `break` / `casual` |
| 失业天数 | `status.js` 里的 `GAP_SINCE`（默认 `null`，不显示计时器），或用 `?since=YYYY-MM-DD` 覆盖 |
| 招聘卡信息 | `card.html` 里的 `.chips` 与 `.rows`（联系邮箱 `lukc@v.cd`） |
| 语录 | `quotes.js` 里的 `QUOTES` 数组 |
| 日报素材 | `daily.js` 里的 `FIELDS` 与 `FISH` 数组 |
| 配色 | `style.css` 顶部的 `:root` 与 `[data-theme="dark"]` 变量 |
| 默认主题 | `theme.js` 里的 `KEY` 与 `MODES`；用户选择存 `localStorage`（`jobless.theme`） |

计时器默认不显示（保持设计稿原样）；填了起始日之后，状态行会变成
「当前职业状态：自由待业人士 · 已待业 12 天」。

## 设计与实现

- **插画**：坐在椅子上用笔记本的人（橙发胡须、白衬衫、绿球鞋、冒热气的咖啡）全部是 `index.html` 里的内联 SVG，没有任何外部图片，任意缩放都清晰
- **配色**：米白纸面 + 纯白卡片 + 橙色标签 + 绿色 `OPEN TO OPPORTUNITIES`，深浅两套变量
- **字体**：系统无衬线栈，不加载任何外部字体
- **动效**：只做 `translateY` 位移入场（不改透明度，动画失效时内容也不会消失）；`prefers-reduced-motion: reduce` 下关闭
- **响应式**：单列布局，`max-width: 600px`，窄屏自动收窄内边距
- 无统计 / 广告 / Cookie / 追踪脚本；`robots` 为 `noindex, nofollow`
- **本轮升级**：卡片顶部新增橙色渐变强调条（`.accent`，呼应 favicon 与状态标签）；补齐深色模式遗漏的 `--canvas`（此前插画底在夜间仍是浅米色）；导航 `:focus-visible` 改为可见橙色轮廓；动态内容（`#counter` / `#open` / `#rows` / `#fishText` / `#quote`）加 `aria-live="polite"`；入场层级扩充到 `.d4` / `.d5`，仍保持「只位移不改透明度」的约定；`.chip` hover 高亮

## 部署到 Vercel

零构建站点，直接用静态托管：

| Framework Preset | Root Directory | Build Command | Output Directory |
| --- | --- | --- | --- |
| Other | `job` | 留空 | 留空 |

```bash
cd job
npx vercel --prod
```

绑定 `job.fs.kg`：项目 **Settings → Domains** 添加域名，然后按 Vercel 页面实际给出的记录去 `fs.kg` 的 DNS 配置（通常 `CNAME  job  →  cname.vercel-dns.com`）。证书自动签发与续期。
