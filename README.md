# nap — GAP. 个人状态面板

`nap.fs.kg`：一张「待业状态」仪表盘。零依赖、零构建，单个 `index.html` + 双 favicon。

## 页面内容

参考稿的文案全部保留，只是做成了真正的卡片式仪表盘：

| 区块 | 文案 |
| --- | --- |
| 页眉左 / 右 | `GAP.` / `PERSONAL STATUS DASHBOARD` |
| 状态胶囊 | 绿点 + `AVAILABLE FOR NEW OPPORTUNITIES` |
| 主标题 | 当前处于 GAP 状态。 |
| 副标题 | 暂时没有工作，但系统运行正常。 |
| 计时器 | `UNEMPLOYMENT TRACKER` → `--- DAYS` → `GAP 计时器等待配置` |
| 状态卡 | 工作状态 / 待业中；系统状态 / 运行正常 |
| 页脚 | `NO JOB. NO PANIC. JUST KEEP GOING.` |

## 文件

```
nap/
├── index.html    # 全部结构、样式、脚本内联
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

## 计时器（可选）

默认状态与参考稿一致：显示 `---` 和「GAP 计时器等待配置」。

要让它真正开始数天数，二选一：

1. **改代码**：把 `index.html` 底部脚本里的 `var GAP_SINCE = null;` 改成开始待业那天，例如 `var GAP_SINCE = '2026-10-01';`
2. **不改代码**：访问时带参数，例如 `https://nap.fs.kg/?since=2026-10-01`

生效后显示为「自 2026.10.01 起」，天数按本地时区计算，起始当天记为 0。

## 设计与实现

- **配色变量**集中在 `:root`，深浅两套；`prefers-color-scheme: dark` 自动跟随，没有手动开关（保持参考稿的极简观感）
- **字体**：正文用系统无衬线栈，所有拉丁小标签（kicker、胶囊、TRACKER、DAYS、页脚）用等宽栈，营造「仪表盘」的技术感
- **动效**：绿色状态点做 2.6s 的 `ping` 呼吸；卡片入场用 4 级递进的 `rise`；`prefers-reduced-motion: reduce` 下全部关闭
- **响应式**：`≤620px` 时页眉改上下排、两张状态卡改单列
- 无外部字体 / 图片 / 图标库 / CDN，无统计与追踪脚本；`robots` 为 `noindex, nofollow`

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
