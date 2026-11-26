# nap — GAP. 个人状态终端

`nap.fs.kg`：一张「待业状态」 readout。零依赖、零构建，拆为 `index.html`（结构）+ `styles.css`（样式）+ `app.js`（脚本）+ 双 favicon，整目录直接部署即可。

## 页面内容

| 区块 | 内容 |
| --- | --- |
| 标题栏 | 绿色状态灯 + `nap@fs.kg // Personal Status Terminal` + `v1.0` + 三态主题按钮 |
| 01 当前状态 | 大号 `GAP.`（句点为状态绿）→ 当前处于 GAP 阶段。→ 暂时没有工作，但系统运行正常。→ `[● 系统运行正常]` / `[OPEN TO OPPORTUNITIES]` |
| 系统读数 | `STATE: ● ONLINE` / `SIGNAL: 开放中 · 保持联系` / `CONTACT: lukc@v.cd`，落款 `// life goes on, system stays up.` |
| 02 GAP 计时 | `UNEMPLOYMENT TRACKER` → 每人一行：头像 + 姓名 ｜ 大号天数 → 年 / 月 / 天 / 时 / 分 / 秒 / 毫秒七位读数 → `自 YYYY.MM.DD 起`；右上角 `[ 编辑 ]` |
| 03 轻互动 | `敲敲木鱼，功德 +1，继续往前走。` / `// 不保证有效，但保证无害。` + 实体感的木鱼键（按压下沉、`+1` 上浮、功德计数） |
| 页脚 | `nap@fs.kg:~$ echo "NO JOB. NO PANIC. JUST KEEP GOING."` · © 2026 Kuochiang.Lu · lukc@v.cd |

## 文件

```
nap/
├── index.html    # 文档结构（含首屏防闪主题脚本）
├── styles.css    # 全部样式：暖灰 / 深绿两套变量 + 响应式
├── app.js        # 计时器、编辑面板、主题与木鱼计数
├── favicon.svg
├── favicon.ico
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

起始日写在 `app.js` 的 `DEFAULTS` 数组里，一个人一个对象：`name` 是显示名，`since` 是开始待业那天（本地时区，`YYYY-MM-DD`），`avatar` 是头像字符。

```js
var DEFAULTS = [
  { name: '我', since: '2025-01-08', avatar: '🐱' },
  { name: '她', since: '2026-11-02', avatar: '🌙' },
];
```

也可以点 `[ 编辑 ]` 在页面里增删姓名与起始日，数据存在 `localStorage`（键 `nap.tracker.people.v1`）。访问 `?since=2026-10-01` 可临时覆盖第一个人的起始日，不写回存储。

每人显示两层：大号天数（跨天才变）和年 / 月 / 天 / 时 / 分 / 秒 / 毫秒七位读数（按帧刷新，年月日为日历差）。多人共用一个计时循环。起始时刻按本地时区 00:00:00 计算，起始当天记为第 0 天。

## 木鱼键

早期版本是自动循环播放的小和尚 SVG。现在改为一个真正可点的按键：按下时整体下沉 2px、阴影收起、木鱼图标缩一下，同时冒出短暂的 `+1`；功德数存 `localStorage`（键 `nap.merit.v1`），支持移动端的轻微震动反馈。`prefers-reduced-motion: reduce` 下不显示浮动数字。

## 设计与实现

- **风格**：温暖的复古终端。暖灰纸底配极淡的 1px 网格，深墨绿文字；荧光绿只用于状态灯、`GAP.` 句点、`● ONLINE` 和 `+1`。细线、方角、编号分区替代大圆角卡片；没有渐变光晕、玻璃拟态和持续动画。
- **字体**：正文用系统无衬线栈；标题栏、分区编号、标签、时间数字、页脚命令用等宽栈，数字统一 `tabular-nums`。
- **布局**：桌面端为「状态主区 + 系统读数」两栏，读数区以竖线分隔；≤760px 改单列、读数变三格横排；≤560px 计时器的七位读数折成 4 列、木鱼键撑满宽度；≤420px 编辑行拆成两行。
- **动效**：只有入场时一次性的 0.55s 位移淡入，以及点击木鱼的短反馈；无自动播放、闪烁或滚动。
- **主题**：三态「跟随系统 / 日间 / 夜间」，键 `nap.theme`，旧 `auto` 值自动迁移到 `system`；首屏脚本先写入 `data-theme` 与 `data-theme-choice`，避免闪白 / 闪黑。
- 无外部字体 / 图片 / 图标库 / CDN，无统计与追踪脚本；`robots` 为 `noindex, nofollow`，另有 canonical、OG 与 Twitter 卡片元数据。

## 部署到 Vercel

| Framework Preset | Root Directory | Build Command | Output Directory |
| --- | --- | --- | --- |
| Other | `nap` | 留空 | 留空 |

在 Vercel 新建项目指向本仓库，Root Directory 填 `nap`；或在 `nap/` 目录内执行 `npx vercel --prod`。绑定 `nap.fs.kg` 时按 Vercel 页面给出的记录配置 DNS，证书由 Vercel 自动签发与续期。
