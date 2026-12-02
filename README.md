# shr.fs.kg — 短链接服务门户

> 小链接 · 大世界

`shr.fs.kg` 是现有短链接服务的**品牌门户**，负责品牌展示、服务导航与使用说明。
它不是第三套短链接系统：**不生成短码、不存储网址、不做重定向、不做统计**。

| 角色 | 域名 | 说明 |
| --- | --- | --- |
| 门户（本项目） | `https://shr.fs.kg/` | 静态站点，仅展示与导航 |
| 短链接服务 A | `https://shr.fs.kg/slink` | 公开访问，服务自带 API（由其自身站点提供） |
| 短链接服务 B | `https://shr.fs.kg/sr` | 受 Cloudflare Zero Trust Access 保护，需授权访问 |

能力边界（已按现有服务实际情况确认）：

- 门户**不调用**任何短链接生成接口。`shr.fs.kg/slink` 背后的服务确有 `/api/*` 接口（已验证 `/api/config` 返回 JSON
  配置），但该接口为同源接口，跨域可用性未经验证，且创建短链接需要其自身授权。因此首页输入框的作用是：
  **复制长链接 → 跳转到所选服务 → 由该服务生成短链**。
- 门户**不新建**短码算法、数据库、重定向与统计逻辑。
- 门户**不修改**两个服务自身的代码、数据库与部署配置；仅在 `vercel.json` 中配置 `/slink`、`/sr` 路径重写用于转发入口请求。
- 页面上的服务状态均为人工核对结论，**不是实时监控数据**。

---

## 技术栈

- Vite 5 + React 18 + TypeScript（纯静态构建，无 SSR、无 Serverless/Edge Functions、无后端）
- 无 UI 框架依赖，样式为单文件 CSS（`src/styles.css`），使用 CSS 变量支持浅色 / 深色主题
- 品牌主色取自现有服务的品牌色 `#e5392e`

## 目录结构

```
index.html            入口 HTML（SEO / OG / JSON-LD / favicon / 主题预加载）
public/               favicon.svg、robots.txt、sitemap.xml
src/
  App.tsx             页面结构
  data/site.ts        站点与两个服务的可核验信息
  hooks/              主题切换、剪贴板复制
  components/         头部、首页输入框、服务入口、使用说明、FAQ、页脚、图标
  styles.css          全站样式（含响应式与深色模式）
vercel.json           Vercel 部署配置（静态输出 + /slink、/sr 服务入口重写）
```

## 构建命令与输出目录

```bash
npm install
npm run dev        # 本地开发 http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # tsc --noEmit && vite build
npm run preview    # 预览 dist 产物
```

- 构建命令：`npm run build`
- 输出目录：**`dist`**（Vercel `outputDirectory: dist`）
- 安装命令：`npm install`（`.npmrc` 中 `production=false`，确保构建依赖被安装）

页面只有单页，无客户端路由，不需要 SPA 回退；`vercel.json` 中的 rewrite 仅用于将 `/slink`、`/sr` 转发到两个短链接服务。

---

## Vercel 部署

### 方式一：Git 导入（推荐）

1. 本目录已并入 `portal-hub` 仓库（远端 `https://github.com/lukuochiang/portal-hub.git`），
   推送：`git push origin main`（若默认分支不是 `main`，用 `git branch --show-current` 确认后替换）。
2. 打开 Vercel → **Add New → Project → Import Git Repository**，选择 `lukuochiang/portal-hub`。
3. Framework Preset 会自动识别为 **Vite**；如需手动设置：

   | 配置项 | 值 |
   | --- | --- |
   | Framework Preset | Vite |
   | Root Directory | `shr` |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
   | Install Command | `npm install` |

4. 环境变量：**无需任何环境变量**。
5. 点击 **Deploy**。后续每次 `git push` 会自动触发构建部署（Production 部署对应 `main` 分支）。

### 方式二：Vercel CLI

在本目录（`portal-hub/shr`）下执行：

```bash
npm i -g vercel
vercel login
vercel link          # 关联到 Vercel 项目（首次）
vercel --prod        # 构建并部署到生产环境
```

`vercel --prod` 会先在本地执行 `npm run build`，再上传 `dist`。

> 由于本目录是 `portal-hub` 仓库的子目录，请确认 Vercel 项目的 **Root Directory** 为 `shr`，
> 否则会把整个仓库当作项目根目录而找不到 `package.json`。

---

## 绑定自定义域名 shr.fs.kg

1. Vercel 项目页 → **Settings → Domains** → 输入 `shr.fs.kg` → **Add**。
2. Vercel 会针对该域名给出**它实际要求的 DNS 记录**（域名注册商/解析商不同，要求可能不同）。
   **必须以 Vercel 控制台当前显示的记录为准**，常见为以下两种之一：

   - **A 记录**（适用于 `fs.kg` 解析商支持根域名 A 记录时）：
     `shr.fs.kg` → Vercel 给出的 IPv4 地址（控制台会直接显示并支持一键复制）
   - **CNAME 记录**（适用于解析商支持 ALIAS / ANAME / CNAME Flattening 时）：
     `shr.fs.kg` → `cname.vercel-dns.com`（以控制台显示值为准）

3. 建议同时添加 `www.shr.fs.kg` 并在 Vercel 中将其设为重定向到 `shr.fs.kg`（可选）。
4. 添加后在 Vercel 控制台确认该域名状态为 **Valid Configuration**，且 SSL 证书为 **Valid**。
   Vercel 会自动签发并续期证书，无需手动上传。

> 只新增 `shr.fs.kg` 的解析记录；两个服务已通过 `/slink`、`/sr` 路径重写接入，无需再为它们单独配置域名解析。

### DNS 生效验证

```bash
# 查看解析是否已指向 Vercel（以控制台给出的目标值为准）
dig shr.fs.kg A +short
dig shr.fs.kg CNAME +short

# 查看 HTTPS 与响应头
curl -I https://shr.fs.kg/
curl -s https://shr.fs.kg/ | grep -o '<title>.*</title>'
```

判定标准：

1. `dig` 返回的地址与 Vercel 控制台要求的值一致；
2. `curl -I https://shr.fs.kg/` 返回 `HTTP/2 200` 且带 `server: Vercel`；
3. 浏览器访问无证书告警，页面标题为 `shr.fs.kg · 小链接 · 大世界 — 短链接服务门户`。

DNS 全球生效通常需要几分钟到 48 小时；Vercel 控制台的域名状态变为 Valid 即表示校验通过。

---

## 部署后验证清单

| 项目 | 预期结果 |
| --- | --- |
| 页面标题 | `shr.fs.kg · 小链接 · 大世界 — 短链接服务门户` |
| favicon | `/favicon.svg` 返回 200，浏览器标签显示品牌图标 |
| `/robots.txt`、`/sitemap.xml` | 均返回 200 |
| 服务入口 | `访问 shr.fs.kg/slink`、`访问 shr.fs.kg/sr` 两个按钮均为 `target="_blank" rel="noopener noreferrer"` |
| 首页输入框 | 填写长链接后点击，会复制该链接并打开所选服务；不请求任何后端接口 |
| 复制域名 | 点击后提示“已复制域名” |
| 移动端 | 断点 720px / 380px：导航与输入框自适应，服务卡片单列，按钮铺满 |
| 无障碍 | 支持键盘 Tab 导航、跳转链接、“跳到主要内容”、`aria-live` 状态提示、深浅色主题 |
| 网络请求 | 除自身静态资源外，无 XHR / Fetch 请求（可在 DevTools Network 面板确认） |

---

## 回滚方法

1. **推荐（即时）**：Vercel 项目 → **Deployments** → 选中上一个正常部署 → **Promote to Production**。
   无需重新构建，数秒内生效。
2. **代码回滚**：`git revert <commit>` 或 `git reset --hard <commit>` 后 `git push`，
   触发新的生产部署。
3. **摘除域名（极端情况）**：Settings → Domains → Remove `shr.fs.kg`，
   并在解析商处删除对应记录。门户下线不会影响两个短链接服务。

## 对现有两个短链接服务的影响

- **无影响**。门户是独立静态站点，不读取、不写入、不迁移两个服务的任何数据。
- 不调用其接口、不复用其数据库、不接管其重定向与统计。
- 部署与域名操作只涉及 `shr.fs.kg`；`vercel.json` 中的 `/slink`、`/sr` 仅做请求转发，两个服务自身的代码、数据库与生产配置均未改动。
- 门户新增 Serverless / Edge Functions、数据库或短码逻辑均为**明确禁止**的改动方向；
  若未来某服务提供了可供 `shr.fs.kg` 跨域调用且经验证的公开 API，再单独评估是否在门户内直连。
