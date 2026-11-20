# nap — GAP. 个人状态面板

`nap.fs.kg`：一张「待业状态」仪表盘。零依赖、零构建，拆为 `index.html`（结构）+ `styles.css`（样式）+ `app.js`（脚本）+ 双 favicon，整目录直接部署即可。

## 页面内容

参考稿的文案全部保留，只是做成了真正的卡片式仪表盘：

| 区块 | 文案 |
| --- | --- |
| 页眉左 / 右 | `GAP.` / `PERSONAL STATUS DASHBOARD` |
| 状态胶囊 | 绿点 + `AVAILABLE FOR NEW OPPORTUNITIES` |
| 主标题 | 当前处于 GAP 状态。 |
| 副标题 | 暂时没有工作，但系统运行正常。 |
| 右侧佛龛 | 暖色壁龛里的小和尚敲木鱼 SVG 动画，背后一团随呼吸明灭的金光；和尚抬手 → 槌落下 → 木鱼压扁回弹 → `功德 +1` 浮起淡出 |
| 计时器 | `UNEMPLOYMENT TRACKER` → 每人一块：名字 → 大号天数 → 年 / 月 / 天 / 时 / 分 / 秒 / 毫秒 七位实时条 → `自 YYYY.MM.DD 起`；多人时依次纵向排列 |
| 状态卡 | 工作状态 / 待业中；系统状态 / 运行正常 |
| 页脚 | 单行 `NO JOB. NO PANIC. JUST KEEP GOING. · © 2026 Kuochiang.Lu · lukc@v.cd` |

## 文件

```
nap/
├── index.html    # 文档结构（含首屏防闪主题脚本），引用下面两个文件
├── styles.css    # 全部样式：浅 / 深两套配色变量 + 佛龛金光与木鱼动画
├── app.js        # 计时器（多人 + 页面内编辑）与三态主题逻辑
├── favicon.svg   # 深色圆角方块 + 白色 G + 绿色状态点
├── favicon.ico   # 16/32/48/64/128/256 多尺寸
└── README.md
```

## 本地预览

```bash
cd nap
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

直接双击 `index.html` 也可以。

## 计时器（支持多人）

起始日写在 `app.js` 里的 `DEFAULTS` 数组里，一个人一个对象：`name` 是显示名，`since` 是开始待业那天（本地时区，`YYYY-MM-DD`）。

```js
var DEFAULTS = [
  { name: '我', since: '2025-01-08', avatar: '🐱' },
  { name: '她', since: '2026-11-02', avatar: '🌙' },
];
```

加人就是往数组里再加一行；删人就是删掉那一行。想临时改起始日，也可以不改代码，访问时带参数覆盖**第一个人**：

`https://nap.fs.kg/?since=2026-10-01`

每个人显示两层：

- **大号天数**：从起始日到今天的总天数，跨天才变
- **七位实时条**：年 / 月 / 天 / 时 / 分 / 秒 / 毫秒，按 `requestAnimationFrame` 每帧刷新，年、月、天是「日历差」（如 1 年 9 月 23 天），不是简单除法

多人共用一个计时循环，一帧里把所有人的数字一起写完。起始时刻按本地时区的 00:00:00 计算，起始当天记为第 0 天。数组为空、或某人的 `since` 为空，就回落到参考稿的 `---` 与「GAP 计时器等待配置」。
七位数字用 `font-variant-numeric: tabular-nums`，跳动时宽度不会抖。

## 小和尚敲木鱼

标题右侧是一个内联 SVG 的小场景：一个小和尚**侧面**盘腿坐在菩提垫上、脸朝左边的木鱼，近侧手握木槌一上一下地敲，另一只手捻着一串佛珠。纯 CSS 动画循环，没有图片、没有 JS：

- `.monk` 是静态的身体（侧面头型 + 鼻尖、单侧弯弯的笑眼、腮红、头顶六颗戒疤、耳廓、V 领僧袍、盘腿端坐），只有木槌和佛珠在动
- `.mallet` 绕和尚的握点（`transform-origin: 148px 92px`）在 `20° → 0°` 之间摆动，构成「抬手—落下—回弹」
- `.fish` 沿用**第一版**木鱼造型（鱼身 + 顶部凸起 + 暗色口缝），整体 `translate(6,52.35) scale(.66)` 缩放到当前尺寸；被敲中的瞬间 `scaleY(.95)` 再回弹到 `1.012`，做出受压的弹性
- `.merit` 的 `功德 +1` 在敲中时淡入、上浮 14px 后淡出
- `.beads` 整串绕手握点（`transform-origin: 157px 136px`）左右轻摆；每颗珠子用 `--i` 错开 `-0.175s` 延迟做缩放，形成「一颗接一颗捻过去」的波
- 敲击相关的三段动画共用 1.3s 周期，靠关键帧百分比对齐撞击时刻（36%）；佛珠走自己的 1.4s / 2.8s 节奏
- `prefers-reduced-motion: reduce` 下全部停止，只留木槌搭在木鱼上、佛珠静止的静态画面

配色走 `--wood` / `--wood-2` / `--wood-3` / `--wood-hi` / `--cushion` / `--robe` 六个变量，深浅色各有一套。

## 设计与实现

- **配色变量**集中在 `:root`（浅）与 `[data-theme="dark"]`（深）两组；主题为三态「跟随系统 / 日间 / 夜间」，首屏脚本解析系统偏好后写入实际 `data-theme`，按钮只用 SVG 显示器 / 太阳 / 月亮图标，键 `nap.theme`，旧 `auto` 值自动迁移到 `system`
- **布局**：桌面端 Hero 为「文案 + 佛龛」两栏，佛龛是带暖色径向渐变与金光呼吸的方形壁龛，把小和尚收进一个安静的角落；窄屏（≤720px）佛龛移到文案上方并居中；计时器每位用「头像 + 姓名 ｜ 大号天数」一行，下方是七位实时条（年 / 月 / 天 / 时 / 分 / 秒 / 毫秒）
- **字体**：正文用系统无衬线栈，所有拉丁小标签（kicker、胶囊、TRACKER、DAYS、页脚）用等宽栈，营造「仪表盘」的技术感
- **动效**：绿色状态点做 2.6s 的 `ping` 呼吸；佛龛金光做 6s 的 `halo` 明灭；卡片入场用 4 级递进的 `rise`（只做位移、不改透明度，动画不执行时内容也可见）；`prefers-reduced-motion: reduce` 下全部关闭（含木鱼、金光、状态点）
- **响应式**：`≤720px` 时 Hero 改单列、佛龛移到文案上方居中；`≤540px` 时页眉改上下排、两张状态卡改单列、七位实时条由 7 列折成 4 列
- 无外部字体 / 图片 / 图标库 / CDN，无统计与追踪脚本；`robots` 为 `noindex, nofollow`，另有 canonical、OG 与 Twitter 卡片元数据

## 本轮升级（2026-11）

- 主题从 `auto / dark / light` 改为 `system / light / dark`，按钮图标从 emoji 换成与仓库其他站点一致的 SVG 显示器 / 太阳 / 月亮
- 主题状态拆为 `data-theme-choice`（用户选择）与 `data-theme`（实际生效），深浅配色变量合并为一组；旧 `auto` 值在首屏脚本和 `app.js` 中都会迁移到 `system`
- 页脚合并为单行 `No job. No panic. Just keep going. · © 2026 Kuochiang.Lu · lukc@v.cd`，移除品牌副署
- favicon 声明改为 ICO `sizes="any"` + SVG `type="image/svg+xml"`，另补 canonical、Twitter 卡片与 `color-scheme` 元数据

## 部署到 Vercel

与仓库内其他零构建站点一致：

| Framework Preset | Root Directory | Build Command | Output Directory |
| --- | --- | --- | --- |
| Other | `nap` | 留空 | 留空 |

方式一（CLI，在 `nap/` 目录内）：

```bash
npx vercel --prod
```

方式二（Git 导入）：在 Vercel 新建项目并指向本仓库，Root Directory 填 `nap`。

绑定 `nap.fs.kg`：项目 **Settings → Domains** 添加域名，然后**按 Vercel 页面实际给出的记录**去 `fs.kg` 的 DNS 处配置（通常 `nap` → `cname.vercel-dns.com`）。证书由 Vercel 自动签发与续期。
